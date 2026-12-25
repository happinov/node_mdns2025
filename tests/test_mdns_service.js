const test = require('node:test');
const describe = test.describe;
const assert = require('assert');
const dns_sd = require('../lib/dns_sd');
const proxyquire = require('proxyquire');

//=== MDNSService ===========================================================

describe("MDNSService", function() {
	test("DNS errors should propagate", function(t, done) {
		const message = "Panic!";
		const mock_dns_sd = {
			DNSServiceProcessResult: function() {
				throw new Error(message);
			}
		};

		const MDNSService = proxyquire("../lib/mdns_service.js", { "./dns_sd": mock_dns_sd }).MDNSService;

		const service = new MDNSService();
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
