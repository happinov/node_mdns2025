const dns_sd = require('./dns_sd');
const nif = require('./network_interface');
const { MDNSService } = require('./mdns_service');
const { makeServiceType } = require('./service_type');

class Advertisement extends MDNSService {
  constructor(serviceType, port, options, callback) {
    super();

    if (!callback && typeof options === 'function') {
      callback = options;
      options = {};
    }
    options = options || {};

    const onServiceRegistered = (serviceRef, flags, errorCode, name, type, domain, context) => {
      const error = dns_sd.buildException(errorCode);
      if (callback) {
        const service = { name, type: makeServiceType(type), domain, flags };
        callback.call(this, error, service, context);
      }
      if (error) {
        this.emit('error', error);
      }
    };

    dns_sd.DNSServiceRegister(
      this.serviceRef,
      options.flags || 0,
      nif.interfaceIndex(options),
      options.name || null,
      String(makeServiceType(serviceType)),
      options.domain || null,
      options.host || null,
      port,
      toTXTRecord(options.txtRecord || null),
      onServiceRegistered,
      options.context || null
    );
  }

  static create(serviceType, port, options, callback) {
    return new Advertisement(serviceType, port, options, callback);
  }

  updateTXTRecord(txtRecord) {
    dns_sd.DNSServiceUpdateRecord(this.serviceRef, null, 0, toTXTRecord(txtRecord), 0);
  }
}

// Converts plain objects to a TXTRecordRef. Anything else is returned as is.
function toTXTRecord(txtRecord) {
  const isPlainObject = txtRecord
    && typeof txtRecord === 'object'
    && !(txtRecord instanceof dns_sd.TXTRecordRef)
    && !Buffer.isBuffer(txtRecord);

  return isPlainObject ? objectToTXTRecord(txtRecord) : txtRecord;
}

function objectToTXTRecord(object) {
  const record = new dns_sd.TXTRecordRef();
  record.buffer = Buffer.alloc(256);
  dns_sd.TXTRecordCreate(record, record.buffer);

  for (const key in object) {
    checkTXTRecordKey(key);

    let value = object[key];
    if (value !== undefined && value !== null && !Buffer.isBuffer(value)) {
      value = '' + value;
    }
    dns_sd.TXTRecordSetValue(record, key, value);
  }
  return record;
}

function checkTXTRecordKey(key) {
  const isPrintableAscii = /^[\x20-\x7e]*$/.test(key);
  if (!isPrintableAscii || key.includes('=')) {
    throw new Error("key must be all printable ascii characters exluding '='");
  }
}

exports.Advertisement = Advertisement;
