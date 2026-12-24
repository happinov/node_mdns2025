
// Run with --expose-gc to exercise the finalizers of the native objects.
if (global.gc) require('node:test').afterEach(function() { global.gc() });

exports.require = function _require(what) {
  return require('../../lib/' + what)
}

var mdns  = exports.require('mdns');

var legal_chars = "abcefghijklmnopqrstuvwxyz0123456789"

exports.suffixedServiceType = function suffixedServiceType(serviceName, protocol) {
  serviceName += '-';
  while (serviceName.length < 14) {
    serviceName += legal_chars[Math.floor(Math.random() * legal_chars.length)];
  }
  return mdns.makeServiceType.apply(this, arguments)
}

// Wraps the callbacks of an asynchronous test. node's test runner can't tell
// which test an exception thrown from a dns_sd callback belongs to: it only
// prints a warning, and the test may even pass. So, report it using done().
//
//   var guard = mdns_test.guard(done);
//   browser.on('serviceUp', guard(function(service) { assert.ok(...) }));
//   guard.done(); // finish the test, may be called several times
exports.guard = function guard(done) {
  var finished = false;
  function finish(error) {
    if (finished) return;
    finished = true;
    done(error);
  }
  function wrap(f) {
    return function() {
      try {
        return f.apply(this, arguments);
      } catch (error) {
        finish(error);
      }
    }
  }
  wrap.done = finish;
  return wrap;
}

exports.runTestAd = function runTestAd(type, port, uptime, cooltime, cb) {
  if ( ! cb ) {
    cb = cooltime;
    cooltime = uptime;
  }
  if ( ! cb) {
    cb = cooltime;
    uptime = cooltime = 2000;
  }
  var ad = new mdns.createAdvertisement(type, port, function(error, service) {
        if (error) throw error;
        setTimeout(function() { ad.stop(); setTimeout(cb, cooltime); }, uptime);
      });
  ad.start();
  return ad;
}

if (0) {
exports.lifeExpectancy = 5000;

var lifeTimer;

process.nextTick(function() {
  lifeTimer = setTimeout(function() {
    throw new Error("test did not finish within " + (exports.lifeExpectancy / 1000) + " seconds.");
    process.exit(-1);
  }, exports.lifeExpectancy);
});

exports.done = function done() { clearTimeout( lifeTimer ); }
}
