const dns_sd = require('./dns_sd');
const nif = require('./network_interface');
const { Advertisement } = require('./advertisement');
const { Browser, browseThemAll, resolve } = require('./browser');
const { MDNSService } = require('./mdns_service');
const { ServiceType, makeServiceType, protocolHelper } = require('./service_type');

exports.dns_sd = dns_sd;

// The create functions are regular functions, not references to the static
// create() methods, because some callers invoke them using 'new'.
exports.Advertisement = Advertisement;
exports.createAdvertisement = function createAdvertisement(serviceType, port, options, callback) {
  return new Advertisement(serviceType, port, options, callback);
};

exports.Browser = Browser;
exports.createBrowser = function createBrowser(serviceType, options) {
  return new Browser(serviceType, options);
};
exports.browseThemAll = browseThemAll;
exports.resolve = resolve;

exports.MDNSService = MDNSService;

exports.ServiceType = ServiceType;
exports.makeServiceType = makeServiceType;
exports.tcp = protocolHelper('tcp');
exports.udp = protocolHelper('udp');

exports.loopbackInterface = nif.loopbackInterface;

dns_sd.exportConstants(exports);

exports.rst = require('./resolver_sequence_tasks');

exports.isAvahi = require('./avahi');
