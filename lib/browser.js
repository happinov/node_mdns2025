const dns_sd = require('./dns_sd');
const nif = require('./network_interface');
const rst = require('./resolver_sequence_tasks');
const { MDNSService } = require('./mdns_service');
const { ServiceType, makeServiceType } = require('./service_type');

class Browser extends MDNSService {
  constructor(serviceType, options) {
    super();

    options = options || {};
    const requestedType = makeServiceType(serviceType);
    const interfaceNames = new Map(); // last known names by interface index

    const lookupInterfaceName = (interfaceIndex) => {
      if (interfaceIndex === dns_sd.kDNSServiceInterfaceIndexLocalOnly) {
        return nif.loopbackName();
      }
      if (dns_sd.if_indextoname === undefined || !(interfaceIndex > 0)) {
        return undefined;
      }

      try {
        interfaceNames.set(interfaceIndex, dns_sd.if_indextoname(interfaceIndex));
      } catch (error) {
        // The interface may be gone already. Fall back to its last known name.
        if (!interfaceNames.has(interfaceIndex)) {
          this.emit('error', error);
        }
      }
      return interfaceNames.get(interfaceIndex);
    };

    const onServiceChanged = (sdRef, flags, interfaceIndex, errorCode, name, type, replyDomain, context) => {
      if (errorCode !== dns_sd.kDNSServiceErr_NoError) {
        this.emit('error', dns_sd.buildException(errorCode));
        return;
      }

      if (requestedType.isWildcard()) {
        // Wildcard browsing yields service types, split across name and type.
        type = name + '.' + type.split('.')[0];
        name = null;
      }

      try {
        type = makeServiceType(type);
      } catch (error) {
        this.emit('error', error);
        return;
      }

      const service = { interfaceIndex, type, replyDomain, flags };
      if (name) {
        service.name = name;
      }

      if (options.lookupInterfaceNames !== false) {
        const networkInterface = lookupInterfaceName(interfaceIndex);
        if (networkInterface !== undefined) {
          service.networkInterface = networkInterface;
        }
      }

      const isServiceUp = flags & dns_sd.kDNSServiceFlagsAdd;
      if (!isServiceUp) {
        this.emit('serviceChanged', service, context);
        this.emit('serviceDown', service, context);
        return;
      }

      const sequence = options.resolverSequence || Browser.defaultResolverSequence;
      resolve(service, sequence, (error) => {
        if (error) {
          this.emit('error', error, service);
          return;
        }
        this.emit('serviceChanged', service, context);
        this.emit('serviceUp', service, context);
      });
    };

    dns_sd.DNSServiceBrowse(
      this.serviceRef,
      options.flags || 0,
      nif.interfaceIndex(options),
      String(requestedType),
      options.domain || null,
      onServiceChanged,
      options.context || null
    );
  }

  static create(serviceType, options) {
    return new Browser(serviceType, options);
  }
}

Browser.defaultResolverSequence = [
  rst.DNSServiceResolve(),
  'DNSServiceGetAddrInfo' in dns_sd ? rst.DNSServiceGetAddrInfo() : rst.getaddrinfo(),
  rst.makeAddressesUnique(),
];

// Runs the tasks of a resolver sequence one after the other, stopping at the
// first error. The sequence is optional.
function resolve(service, sequence, callback) {
  if (!callback) {
    callback = sequence;
    sequence = Browser.defaultResolverSequence;
  }

  let step = 0;

  function next(error) {
    if (error) {
      callback(error, service);
      return;
    }
    if (step === sequence.length) {
      callback(undefined, service);
      return;
    }
    const task = sequence[step++];
    task(service, next);
  }

  next();
}

function browseThemAll(options) {
  options = options || {};
  options.resolverSequence = options.resolverSequence || [];
  return Browser.create(ServiceType.wildcard, options);
}

exports.Browser = Browser;
exports.resolve = resolve;
exports.browseThemAll = browseThemAll;
