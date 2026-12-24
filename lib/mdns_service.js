const { EventEmitter } = require('events');
const dns_sd = require('./dns_sd');
const { IOWatcher } = require('./io_watcher');

class MDNSService extends EventEmitter {
  constructor() {
    super();

    this._watcherStarted = false;
    this.serviceRef = new dns_sd.DNSServiceRef();
    this.watcher = new IOWatcher();
    this.watcher.host = this; // TODO: Find out what this is for ...
    this.watcher.callback = () => {
      if (!this._watcherStarted) {
        return;
      }
      try {
        dns_sd.DNSServiceProcessResult.call(this, this.serviceRef);
      } catch (error) {
        this.emit('error', error);
      }
    };
  }

  start() {
    if (this._watcherStarted) {
      throw new Error('mdns service already started');
    }
    this.watcher.set(this.serviceRef.fd, true, false);
    this.watcher.start();
    this._watcherStarted = true;
  }

  stop() {
    if (!this._watcherStarted) {
      return;
    }
    this.watcher.stop();
    dns_sd.DNSServiceRefDeallocate(this.serviceRef);
    this.serviceRef = null;
    this._watcherStarted = false;
  }
}

exports.MDNSService = MDNSService;
