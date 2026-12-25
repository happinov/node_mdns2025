const test = require('node:test');
const assert = require('assert');
const mdns_test = require('../utils/lib/mdns_test');
const mdns = mdns_test.require('mdns');

//=== DNSServiceRef ===========================================================

test('DNSServiceEnumerateDomains', function(t, done) {
	const enumerator = new mdns.MDNSService();
	const guard = mdns_test.guard(done);
	const timeout = setTimeout(function() {
		t.skip('probably running on avahi');
		guard.done();
	}, 10000);
	t.after(function() {
		clearTimeout(timeout);
		enumerator.stop();
	});
	function on_enum(sref, flags, iface, error, domain, context) {
		assert.strictEqual(error, mdns.kDNSServiceErr_NoError, "error must be NoError");
		assert.strictEqual(typeof flags, 'number', "'flags' must be of type number");
		assert.strictEqual(typeof iface, 'number', "'iface' must be of type number");

		guard.done();
	}
	mdns.dns_sd.DNSServiceEnumerateDomains(enumerator.serviceRef,
			mdns.kDNSServiceFlagsBrowseDomains, 0, guard(on_enum), {some: 'context'});
	enumerator.start();
});
