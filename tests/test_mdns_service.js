var test = require('node:test')
  , describe = test.describe
  , assert = require('assert')
  , dns_sd = require('../lib/dns_sd')
  , proxyquire =  require('proxyquire')
  ;

//=== MDNSService ===========================================================

describe("MDNSService", function() {
  test("DNS errors should propagate", function(t, done) {
    var message = "Panic!"
    var mock_dns_sd = {
      DNSServiceProcessResult: function() {
        throw new Error(message);
      }
    };

    var MDNSService = proxyquire("../lib/mdns_service.js", { "./dns_sd": mock_dns_sd }).MDNSService;

    var service = new MDNSService();
    service.on("error", function(error) {
      assert.equal(message, error.message);

      done();
    });
    service.watcher.start = function() {
      process.nextTick(this.callback.bind(null));
    }
    service.start();
  });
});
