const net = require('net');
const os = require('os');
const dns_sd = require('./dns_sd');

const canConvertNameToIndex = dns_sd.if_nametoindex !== undefined;

let deprecationWarningPrinted = false;

// Returns the index of the interface selected by options.networkInterface, which
// may be an IP address, an interface name or an index. Defaults to 0, meaning all
// interfaces.
function interfaceIndex(options) {
  let networkInterface = options.networkInterface;

  if (options.interfaceIndex !== undefined) {
    printDeprecationWarning();
    networkInterface = options.interfaceIndex;
  }

  if (networkInterface === undefined) {
    return 0;
  }

  if (net.isIP(networkInterface)) {
    if (!canConvertNameToIndex) {
      throw new Error('IP address to interface index conversion is not supported on this platform');
    }
    return dns_sd.if_nametoindex(addressToName(networkInterface));
  }

  if (isString(networkInterface)) {
    if (!canConvertNameToIndex) {
      throw new Error('interface name to index conversion is not supported on this platform');
    }
    return dns_sd.if_nametoindex(networkInterface);
  }

  return networkInterface; // already an index
}

function printDeprecationWarning() {
  if (deprecationWarningPrinted) {
    return;
  }
  console.warn("WARNING: 'interfaceIndex' is deprecated and will be " +
    "removed. Please use 'networkInterface' instead and see the " +
    "documentation on why it's cool.");
  deprecationWarningPrinted = true;
}

function loopbackInterface() {
  if (dns_sd.kDNSServiceInterfaceIndexLocalOnly !== undefined) {
    return dns_sd.kDNSServiceInterfaceIndexLocalOnly;
  }
  return loopbackName();
}

function loopbackName() {
  const name = findInterfaceName('127.0.0.1');
  if (name === undefined) {
    throw new Error('failed to find loopback interface');
  }
  return name;
}

function addressToName(address) {
  const name = findInterfaceName(address);
  if (name === undefined) {
    throw new Error('interface with address ' + address + ' does not exist');
  }
  return name;
}

function findInterfaceName(address) {
  const interfaces = os.networkInterfaces();
  return Object.keys(interfaces).find((name) => {
    return interfaces[name].some((entry) => entry.address === address);
  });
}

function isString(value) {
  return typeof value === 'string' || value instanceof String;
}

exports.interfaceIndex = interfaceIndex;
exports.loopbackInterface = loopbackInterface;
exports.loopbackName = loopbackName;
