// Each function exported here creates a task for a resolver sequence. Tasks are
// functions taking a service to update, and a next(error) callback.

const dns = require('dns');
const dns_sd = require('./dns_sd');
const { MDNSService } = require('./mdns_service');

// Sets the fullname, host, port and TXT record of the service.
exports.DNSServiceResolve = function DNSServiceResolve(options) {
  options = options || {};
  const flags = options.flags || 0;
  const unwrapTxtRecord = 'unwrapTxtRecord' in options ? options.unwrapTxtRecord : true;

  return function DNSServiceResolve(service, next) {
    const resolver = new MDNSService();

    function finish(error) {
      resolver.stop();
      next(error);
    }

    function updateService(fullname, host, port, txtRecord) {
      if (fullname) service.fullname = fullname;
      if (host) service.host = host;
      if (port) service.port = port;

      // all services have a TXT record. ignore the empty ones.
      if (txtRecord.length > 1) {
        service.rawTxtRecord = txtRecord;
        if (unwrapTxtRecord) {
          service.txtRecord = dns_sd.txtRecordBufferToObject(txtRecord);
        }
      }
    }

    function onResolved(sdRef, flags, interfaceIndex, errorCode, fullname, host, port, txtRecord) {
      try {
        const error = dns_sd.buildException(errorCode);
        if (!error && interfaceIndex === service.interfaceIndex) {
          updateService(fullname, host, port, txtRecord);
        }
        finish(error);
      } catch (error) {
        finish(error);
      }
    }

    try {
      dns_sd.DNSServiceResolve(
        resolver.serviceRef,
        flags,
        service.interfaceIndex,
        service.name,
        String(service.type),
        service.replyDomain,
        onResolved,
        null
      );
      resolver.start();
    } catch (error) {
      finish(error);
    }
  };
};

// Sets the addresses of the service, using dns_sd.
exports.DNSServiceGetAddrInfo = function DNSServiceGetAddrInfo(options) {
  const families = (options && options.families) || [];
  let familyFlags = 0;
  if (families.includes(4)) familyFlags |= dns_sd.kDNSServiceProtocol_IPv4;
  if (families.includes(6)) familyFlags |= dns_sd.kDNSServiceProtocol_IPv6;

  return function DNSServiceGetAddrInfo(service, next) {
    const addressGetter = new MDNSService();
    const addresses = [];

    function finish(error) {
      addressGetter.stop();
      next(error);
    }

    function onAddress(sdRef, flags, interfaceIndex, errorCode, hostname, address) {
      try {
        const error = dns_sd.buildException(errorCode);
        if (error) {
          finish(error);
          return;
        }

        if (interfaceIndex === service.interfaceIndex) {
          addresses.push(address);
        }

        const isLastAddress = !(flags & dns_sd.kDNSServiceFlagsMoreComing);
        if (isLastAddress) {
          service.addresses = addresses;
          finish();
        }
      } catch (error) {
        finish(error);
      }
    }

    try {
      dns_sd.DNSServiceGetAddrInfo(
        addressGetter.serviceRef,
        0,
        service.interfaceIndex,
        familyFlags,
        service.host,
        onAddress,
        null
      );
      addressGetter.start();
    } catch (error) {
      finish(error);
    }
  };
};

// Adds to the addresses of the service, using the resolver of the system.
exports.getaddrinfo = function getaddrinfo(options) {
  const families = (options && options.families) || [4, 6];

  return function getaddrinfo(service, next) {
    let lastError;
    let pendingLookups = families.length;

    // XXX in older versions of node a zero family value is not supported
    families.forEach((family) => {
      lookupAddresses(service.host, family, (error, addresses) => {
        if (error) {
          lastError = error;
        } else {
          service.addresses = (service.addresses || []).concat(addresses);
        }

        pendingLookups -= 1;
        if (pendingLookups === 0) {
          next(lastError);
        }
      });
    });
  };
};

// Use the public dns.lookup() API: the internal process.binding('cares_wrap')
// getaddrinfo() signature changes between node versions (e.g. node 26).
function lookupAddresses(host, family, callback) {
  dns.lookup(host, { family, all: true }, (error, results) => {
    if (!error) {
      callback(undefined, results.map((result) => result.address));
    } else if (error.code === 'ENOTFOUND' || error.code === 'ENODATA') {
      callback(undefined, []);
    } else {
      callback(error);
    }
  });
}

exports.makeAddressesUnique = function makeAddressesUnique() {
  return function makeAddressesUnique(service, next) {
    service.addresses = service.addresses.filter((address, index, addresses) => {
      return addresses.indexOf(address) === index;
    });
    next();
  };
};

exports.filterAddresses = function filterAddresses(filterFunction) {
  return function filterAddresses(service, next) {
    service.addresses = (service.addresses || []).filter(filterFunction);
    next();
  };
};

exports.logService = function logService() {
  return function logService(service, next) {
    console.log(service);
    next();
  };
};
