const dns_sd = require('./dns_sd');

// Avahi's dns_sd compatibility layer doesn't support the "local only" interface
// index, so try to register a service with it to find out what we're running on.
function supportsInterfaceIndexLocalOnly() {
  const serviceRef = new dns_sd.DNSServiceRef();
  try {
    dns_sd.DNSServiceRegister(
      serviceRef,
      0,            // flags
      dns_sd.kDNSServiceInterfaceIndexLocalOnly,
      null,         // name
      '_http._tcp', // type
      null,         // domain
      null,         // host
      4321,         // port
      null,         // txtRecord
      null,         // callback
      null          // context
    );
  } catch (error) {
    if (error.errorCode === dns_sd.kDNSServiceErr_Unsupported) {
      return false;
    }
    console.warn('Unexpected result while probing for avahi:', error);
  } finally {
    if (serviceRef.initialized) {
      dns_sd.DNSServiceRefDeallocate(serviceRef);
    }
  }
  return true;
}

module.exports = !supportsInterfaceIndexLocalOnly();
