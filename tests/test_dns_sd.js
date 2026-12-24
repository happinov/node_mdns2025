var test = require('node:test')
  , assert = require('assert')
  , mdns_test    = require('../utils/lib/mdns_test')
  , dns_sd       = mdns_test.require('dns_sd')
  , service_type = "_mdns_test._tcp"
  , test_port    = 4321
  ;

//=== DNSServiceRef ===========================================================

test('DNSServiceRef', function() {
  
  var sr = new dns_sd.DNSServiceRef();

  assert.ok(sr,
      'DNSServiceRef must be truthy');
  assert.strictEqual(sr.fd, -1,
      'File descriptor must be -1');
  assert.strictEqual(sr.initialized, false,
      'DNSServiceRef must not be initialized');
});

//=== DNSServiceRegister ======================================================

test('DNSServiceRegister()', function(t) {
  var serviceRef = new dns_sd.DNSServiceRef();

  assert.doesNotThrow(function() {
    var /* uses paren scope serviceRef */
        flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister( serviceRef, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  'Call with minimal argumentss must succeed.');

  assert.notStrictEqual(serviceRef.fd, -1,
      'File descriptor must not be -1 after initialization');

  assert.strictEqual(serviceRef.initialized, true,
      'DNSServiceRef must be initialized');

  assert.throws(function() {
    var /* uses parent scope serviceRef */
        flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister( serviceRef, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  'Duplicate initialization of DNSServiceRef must throw');

  // Avahi's Bonjour compatibility layer (libdns_sd on Linux) only implements
  // multicast DNS in the default '.local' domain: registering in another
  // domain fails with kDNSServiceErr_Unknown ("dns service error: unknown").
  // This is a limitation of Avahi, not of this module, so under Avahi the
  // call is still checked with all the other arguments, but with the default
  // domain (null) instead of 'somedomain'.
  var avahi = require('../lib/avahi');
  if (avahi) {
    t.diagnostic("avahi doesn't support registration in a custom domain");
  }
  assert.doesNotThrow(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = 'My sh4red stuff'
      , type   = service_type
      , domain = avahi ? null : 'somedomain'
      , host   = null /* avahi throws 'bad param'*/
      , port   = test_port
      , txtRec = Buffer.from('\0')
      , cb     = function() {}
      , ctx    = {anything: true}
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  'Call with all arguments on must succed.');

  assert.throws(function() { dns_sd.DNSServiceRegister(); },
      'Call with zero arguments must throw.');

  assert.throws(function() {
    var a1, a2, a3, a4, a5, a6, a7, a8;
    dns_sd.DNSServiceRegister(a1, a2, a3, a4, a5, a6, a7, a7);
  },  'Call with eight arguments must throw.');

  assert.throws(function() {
    var ref    = { not_a_service_ref: true } /* broken */
      , flags  = 0 
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'flags' must be a number, not a string.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = '=== KAPUTT ===' /* broken */
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'flags' must be a number, not a string.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = '=== KAPUTT ===' /* broken */
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'interfaceIndex' must be a number, not a string.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = 1111111111 /* broken */
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'name' must be a string, not a number.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = null /* broken */
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'regtype' must be a string, not null.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = 1111111111 /* broken */
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'regtype' has to be a string, not a number.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = 1111111111 /* broken */
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'domain' must not be a string, not a number.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = 1111111111 /* broken */
      , port   = test_port
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'host' must be a string, not a number.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = '=== KAPUTT ===' /* broken */
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'port' must be a number, not a string.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = 1111111111 /* broken */
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'txtRecord' must be a TXTRecordRef or buffer, not a number.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = test_port
      , txtRec = null
      , cb     = '=== KAPUTT ===' /* broken */
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  "'callback' must be a function, not a string.");

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = 1 << 16 /* broken */
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  'port number must be <= ' + ((1 << 16) - 1) + '.');

  assert.throws(function() {
    var ref    = new dns_sd.DNSServiceRef()
      , flags  = 0
      , iface  = 0
      , name   = null
      , type   = service_type
      , domain = null
      , host   = null
      , port   = -1    /* broken */
      , txtRec = null
      , cb     = null
      , ctx    = null
      ;
    dns_sd.DNSServiceRegister(ref, flags, iface, name, type, domain,
      host, port, txtRec, cb, ctx);
  },  'port number must >= 0.');
});

//=== DNSServiceProcessResult =================================================

test('DNSServiceProcessResult()', {timeout: 3000}, function(t, done) {
  var serviceRef = new dns_sd.DNSServiceRef()
    , IOWatcher  = require('../lib/io_watcher').IOWatcher
    , watcher    = new IOWatcher()
    , guard      = mdns_test.guard(done)
    ;
  t.after(function() { watcher.stop() });

  assert.throws(function() {
    dns_sd.DNSServiceProcessResult();
  });

  assert.throws(function() {
    dns_sd.DNSServiceProcessResult('flip', 'flap', 'flop');
  });

  assert.throws(function() {
    dns_sd.DNSServiceProcessResult(new dns_sd.DNSServiceRef());
  });

  assert.throws(function() {
    dns_sd.DNSServiceProcessResult(5);
  });

  watcher.callback = function() {
    dns_sd.DNSServiceProcessResult(serviceRef);
  }

  function result_callback(sdRef, flags, errorCode, name, serviceType, domain,
      context)
  {
    assert.strictEqual(sdRef, serviceRef,
        'serviceRef must be identical');
    assert.strictEqual(typeof flags, "number",
        "'flags' must be of type number");
    assert.strictEqual(typeof errorCode, "number",
        "'errorCode' must be of type number");
    assert.strictEqual(errorCode, dns_sd.kDNSServiceErr_NoError,
        "'errorCode' must be kDNSServiceErr_NoError");
    assert.strictEqual(typeof name, "string",
        "'name' must be of type string");
    assert.strictEqual(typeof serviceType, "string",
        "'serviceType' must be of type string");
    assert.strictEqual(typeof domain, "string",
        "'domain' must be of type string");
    assert.strictEqual(typeof context, "string",
        "'context' must be of type string (in this test)");
    assert.strictEqual(context, "foobar",
      "expected 'foobar' but got '" + context + "'");

    watcher.stop();
    watcher.callback = null;
    guard.done();
  }

  dns_sd.DNSServiceRegister(serviceRef, 0, 0, null, service_type,
      null, null, test_port, null, guard(result_callback), "foobar");

  watcher.set(serviceRef.fd, true, false);
  watcher.start();
});

//=== DNSServiceRefSockFD =====================================================

test('DNSServiceRefSockFD()', function() {
  var serviceRef = new dns_sd.DNSServiceRef();

  assert.throws(function() {dns_sd.DNSServiceRefSockFD(serviceRef)},
      'call with uninitialized serviceRef must throw');

  dns_sd.DNSServiceRegister(serviceRef, 0, 0, null, service_type,
      null, null, test_port, null, null, null);

  var fd;
  assert.doesNotThrow(function() {fd = dns_sd.DNSServiceRefSockFD(serviceRef)},
    "DNSServiceRefSockFD() must not throw");

  assert.notEqual(fd, -1, 'file descriptor must not be -1');

  assert.strictEqual(serviceRef.fd, fd,
      'result of DNSServiceRefSockFD() and fd getter must be the same');

  assert.throws(function() { dns_sd.DNSServiceRefSockFD("narf"); },
      'argument must be a DNSServiceRef');

  assert.throws(function() { dns_sd.DNSServiceRefSockFD(); },
      'must throw when called with not enough arguments');
});

//=== DNSServiceBrowse ========================================================

test('DNSServiceBrowse()', function() {
  var serviceRef = new dns_sd.DNSServiceRef();

  assert.doesNotThrow(function() {
    dns_sd.DNSServiceBrowse(serviceRef, 0, 0, service_type, null,
      function() {}, null);
  }, "DNSServiceBrowse() must not throw");

  assert.throws(function() {
    dns_sd.DNSServiceBrowse(serviceRef, 0, 0, service_type, null,
      function() {}, null);
  },  'serviceRef already initialized');

  assert.throws(function() {
    dns_sd.DNSServiceBrowse();
  }, 'not enough arguments');

  assert.throws(function() {
    dns_sd.DNSServiceBrowse("", 0, 0, service_type, null,
      function() {}, null);
  }, "'serviceRef' must not be a string");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, "", 0, service_type, null,
      function() {}, null);
  }, "'flags' must be a number, not a string");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, "", service_type, null,
      function() {}, null);
  }, "'interfaceIndex' must be a number, not a string");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, null, null, function() {}, null);
  }, "'regtype' must be a string, not null");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, 0, null, function() {}, null);
  }, "'regtype' must be a string, not a number");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, service_type, 0,
      function() {}, null);
  }, "'domain' must be a string, not a number");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, service_type, null, 0, null);
  }, "'callback' must be a function, not a number");

  // coverage: take domain branch
  assert.doesNotThrow(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, service_type, 'somedomain',
      function() {}, null);
  }, "DNSServiceBrowse() must not throw");

  // coverage: take domain undefined branch
  assert.doesNotThrow(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, service_type, undefined,
      function() {}, null);
  }, "DNSServiceBrowse() must not throw");

  // coverage: take domain undefined branch
  assert.doesNotThrow(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceBrowse(ref, 0, 0, service_type, undefined,
      function() {}, undefined);
  }, "DNSServiceBrowse() must not throw");
});

//=== DNSServiceRefDeallocate =================================================

test('DNSServiceRefDeallocate()', function() {
  var serviceRef = new dns_sd.DNSServiceRef();

  dns_sd.DNSServiceRegister(serviceRef, 0, 0, null, "_node-mdns-test._tcp",
      null, null, test_port, null, null, null);

  assert.strictEqual(serviceRef.initialized, true,
      "'initialized' must be true after inititalization");

  dns_sd.DNSServiceRefDeallocate(serviceRef);

  assert.strictEqual(serviceRef.initialized, false,
      "'initialized' must be false after deallocation");

  assert.strictEqual(serviceRef.fd, -1,
      "'fd' must be -1 after deallocation");

  assert.throws(function() { dns_sd.DNSServiceRefDeallocate(serviceRef); },
      "serviceRef is already deallocated");

  assert.throws(function() { dns_sd.DNSServiceRefDeallocate(); },
      "not enough arguments");

  assert.throws(function() { dns_sd.DNSServiceRefDeallocate(undefined); },
      "argument must be DNSServiceRef, not undefined");

  assert.throws(function() { dns_sd.DNSServiceRefDeallocate(serviceRef, serviceRef); },
      "to many arguments");

  assert.throws(function() { dns_sd.DNSServiceRefDeallocate({foo: 'bar'}); },
      "call with non serviceRef object must throw");
});

//=== DNSServiceResolve =======================================================

test('DNSServiceResolve()', function() {
  var serviceRef = new dns_sd.DNSServiceRef();

  assert.doesNotThrow(function() {
    dns_sd.DNSServiceResolve(serviceRef, 0, 0, 'hostname',
      service_type, 'local.', function() {}, null);
  }, 'DNSServiceResolve() must not throw');

  assert.strictEqual(serviceRef.initialized, true,
      "'initialized' must be true after inititalization");

  assert.throws(function() {
    dns_sd.DNSServiceResolve(serviceRef, 0, 0, undefined,
      service_type, 'local.', function() {}, null);
  }, 'duplicate initialization must throw');

  assert.throws(function() {
    dns_sd.DNSServiceResolve();
  }, "not enough arguments");

  assert.throws(function() {
    dns_sd.DNSServiceResolve({not_a_service_re: true}, 0, 0, 'hostname',
      service_type, 'local.', function() {}, null);
  }, 'serviceRef must be DNSServiceRef object');

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceResolve(ref, "", 0, 'hostname',
      service_type, 'local.', function() {}, null);
  }, "'flags' must be a number, not a string");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceResolve(ref, 0, null, 'hostname',
      service_type, 'local.', function() {}, null);
  }, "'interfaceIndex' must be a number, not null");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceResolve(ref, 0, 0, null,
      service_type, 'local.', function() {}, null);
  }, "'name' must be a string, not null");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceResolve(ref, 0, 0, 'hostname', null,
      'local.', function() {}, null);
  }, "'regtype' must be a string, not null");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceResolve(ref, 0, 0, 'hostname',
      service_type, null, function() {}, null);
  }, "'domain' must be a string, not null");

  assert.throws(function() {
    var ref = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceResolve(ref, 0, 0, 'hostname',
      service_type, 'local.', null, null);
  }, "'callback' must be a function, not null");
});

//=== DNSServiceEnumerateDomains ==============================================

test('DNSServiceEnumerateDomains()', function() {
  var serviceRef = new dns_sd.DNSServiceRef();

  assert.doesNotThrow( function() {
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 0, function() {}, null);
  }, 'DNSServiceEnumerateDomains() must not throw');

  assert.notEqual(serviceRef.fd, -1,
      "'fd' must not be -1 after inititalization");
  assert.strictEqual(serviceRef.initialized, true,
      "'initialized' must be true after inititalization");

  assert.doesNotThrow( function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 0, function() {}, undefined);
  }, 'DNSServiceEnumerateDomains() must not throw');

  assert.doesNotThrow( function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 0, function() {}, {some: 'context'});
  }, 'DNSServiceEnumerateDomains() must not throw');

  assert.throws(function() {
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 0, function() {}, null);
  }, 'dupliate inititalization of serviceRef must throw');

  assert.throws(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      'flags', 0, function() {}, null);
  }, "'flags' must be a number, not a string");

  assert.throws(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      0, 0, function() {}, null);
  }, "'flags' must be kDNSServiceFlagsBrowseDomains or " +
     "kDNSServiceFlagsRegistrationDomains");

  assert.throws(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 'interfaceIndex', function() {}, null);
  }, "'interfaceIndex' must be number, not a string");

  assert.throws(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 0, 'function', null);
  }, "'callback' must be function, not a string");

  assert.throws(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains(serviceRef,
      dns_sd.kDNSServiceFlagsBrowseDomains, 0, null, null);
  }, "'callback' must be function, not null");

  assert.throws(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceEnumerateDomains();
  }, "not enough arguments");

  assert.throws(function() {
    dns_sd.DNSServiceEnumerateDomains('not a serviceRef',
      0, 0, function() {}, null);
  }, "serviceRef must be a DNSServiceRef object");
});

//=== DNSServiceGetAddrInfo ===================================================

function findInterfaceIndex() {
  var serviceRef, i;
  for (var i = 0; i < 100; ++i) {
    try {
      serviceRef = new dns_sd.DNSServiceRef();
      dns_sd.DNSServiceGetAddrInfo(serviceRef, 0, i, 0, 'somehost.local.',
          function() {}, null);
      return i;

    } catch (ex) {}
  }
}

test('DNSServiceGetAddrInfo', function(t) {

  if ( ! dns_sd.DNSServiceGetAddrInfo) {
    t.skip('DNSServiceGetAddrInfo() not available');
    return;
  }

  var iface = findInterfaceIndex();

  assert.doesNotThrow(function() {
    var serviceRef = new dns_sd.DNSServiceRef();
    dns_sd.DNSServiceGetAddrInfo(serviceRef, 0, iface, 0, 'somehost.local.',
      function() {}, null);
  }, 'DNSServiceGetAddrInfo() must not throw');

  // TODO add more tests
});

//=== TXTRecordRef ============================================================

test('TXTRecordRef', function(t) {
  var txtRecord = new dns_sd.TXTRecordRef()
    , uninitialized_txt_record = new dns_sd.TXTRecordRef()
    ;
  dns_sd.TXTRecordCreate(txtRecord, null);

  var txtRecord = new dns_sd.TXTRecordRef();
  var buffer = Buffer.alloc(256);
  dns_sd.TXTRecordCreate(txtRecord, buffer);
  txtRecord.buffer = buffer;

  dns_sd.TXTRecordSetValue(txtRecord, 'foo', 'bar');
  assert.strictEqual(dns_sd.TXTRecordGetLength(txtRecord), 8,
      "length must be 8 bytes after adding 'foo=bar'");

  dns_sd.TXTRecordSetValue(txtRecord, 'foobar', 'foobar');
  assert.strictEqual(dns_sd.TXTRecordGetLength(txtRecord), 22,
      "length must be 22 bytes after adding 'foobar=foobar'");

  dns_sd.TXTRecordSetValue(txtRecord, 'buffer', Buffer.from('raw'));
  assert.strictEqual(dns_sd.TXTRecordGetLength(txtRecord), 33,
      "length must be 33 bytes after adding 'buffer=raw'");

  assert.throws(function() { dns_sd.TXTRecordCreate() },
      'TXTRecordCreate() must throw when called without arguments');
  assert.throws(function() { dns_sd.TXTRecordCreate('narf') },
      'TXTRecordCreate() must throw when called with a string');
  assert.throws(function() { dns_sd.TXTRecordCreate(txtRecord) },
      'duplicate call to TXTRecordCreate() must throw');
  assert.throws(function() {
    var b = Buffer.alloc(256);
    dns_sd.TXTRecordCreate({not_a_txt_record: true}, b);
  }, 'txtRecord must be a TXTRecordRef object');
  assert.throws(function() {
    var b = Buffer.alloc(256);
    dns_sd.TXTRecordCreate(5, b);
  }, 'txtRecord must be a TXTRecordRef object');
  assert.doesNotThrow(function() {
    var tref = new dns_sd.TXTRecordRef();
    dns_sd.TXTRecordCreate(tref, undefined);
  },'TXTRecordCreate() with undefined buffer must succeed');
  assert.throws(function() {
    var tref = new dns_sd.TXTRecordRef();
    dns_sd.TXTRecordCreate(tref, {not_a_buffer: true});
  }, 'illegal buffer argument must throw');
  assert.throws(function() {
    var tref = new dns_sd.TXTRecordRef();
    dns_sd.TXTRecordCreate(tref, 5);
  }, 'illegal buffer argument must throw');


  assert.throws(function() { 
    dns_sd.TXTRecordDeallocate({not_a_txt_record_ref: true})
  }, 'illegal argument must throw');

  assert.throws(function() { 
    dns_sd.TXTRecordDeallocate(5)
  }, 'illegal argument must throw');

  assert.throws(function() { dns_sd.TXTRecordSetValue()},
    'TXTRecordSetValue() must throw when called without arguments');
  assert.throws(function() { dns_sd.TXTRecordSetValue(5, null, null)},
    'TXTRecordSetValue() must throw when called with non TXTRecordRef object');
  assert.throws(function() { dns_sd.TXTRecordSetValue({not_a_txt_record: true}, null, null)},
    'TXTRecordSetValue() must throw when called with non TXTRecordRef object');
  assert.throws(function() {
      dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), {not_a_string: true}, null)
  }, 'TXTRecordSetValue() must throw when called with non TXTRecordRef object');

  // XXX avahi doesn't like these. replace with real tests when txt records are
  //     implemented in javascript
  try {
    dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'foo', null);
    assert.doesNotThrow(function() {
        dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'foo', null)
    }, 'TXTRecordSetValue() must not throw when called with null value');
  } catch (ex) {
    t.diagnostic("avahi doesn't support null values");
  }
  try {
    dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'foo', undefined);
    assert.doesNotThrow(function() {
        dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'foo', undefined)
    }, 'TXTRecordSetValue() must not throw when called with undefined value');
  } catch (ex) {
    t.diagnostic("avahi doesn't support undefined values");
  }
  assert.throws(function() {
      dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 5, undefined)
  }, 'TXTRecordSetValue() must throw when called with non string key');
  assert.throws(function() {
      dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'foo', 5)
  }, 'TXTRecordSetValue() must throw when called with strange value');
  assert.throws(function() {
      dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'illeagal=key', 'bar')
  }, 'TXTRecordSetValue() must throw when called with strange value');

  [255, 256, 300].forEach(function(length) {
    assert.throws(function() {
        dns_sd.TXTRecordSetValue(new dns_sd.TXTRecordRef(), 'foo', Buffer.alloc(length, 'x'))
    }, 'TXTRecordSetValue() must throw when called with a ' + length + ' bytes value');
  });

  assert.throws(function() { dns_sd.TXTRecordGetLength() },
      'not enough arguments must throw');
  assert.throws(function() { dns_sd.TXTRecordGetLength(5) },
      'illegal arguments must throw');
  assert.throws(function() { dns_sd.TXTRecordGetLength({not_a_buffer: true}) },
      'illegal arguments must throw');

  assert.doesNotThrow(function() { dns_sd.TXTRecordDeallocate( txtRecord ); },
      'deallocating a txtRecord must not throw');
  assert.throws(function() { dns_sd.TXTRecordDeallocate(); },
      'TXTRecordDeallocate() must throw when called without arguments');
  assert.throws(function() { dns_sd.TXTRecordDeallocate(null, null); },
      'TXTRecordDeallocate() must throw when called with more than one argument');

  assert.throws(function() { dns_sd.txtRecordBufferToObject(); },
      'txtRecordBufferToObject() must throw when called with no arguments');

  assert.throws(function() { dns_sd.txtRecordBufferToObject(5); },
      'txtRecordBufferToObject() must throw when called with a non-object');

  assert.throws(function() { dns_sd.txtRecordBufferToObject({not_a_txt_record_ref: true}); },
      'txtRecordBufferToObject() must throw when called with strange objects');
});

//=== buildException ==========================================================

test('buildException()', function() {
  assert.strictEqual(dns_sd.buildException(dns_sd.kDNSServiceErr_NoError), undefined,
      'buildException(kDNSServiceErr_NoError) must return undefined');

  var ex = dns_sd.buildException(dns_sd.kDNSServiceErr_Unknown);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_Unknwon) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_Unknown);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NoSuchName);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NoSuchName) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NoSuchName);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NoMemory);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NoMemory) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NoMemory);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_BadParam);
  assert.ok(ex instanceof Error,
      'buildException() must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_BadParam);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_BadReference);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_BadReference) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_BadReference);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_BadState);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_BadState) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_BadState);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_BadFlags);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_BadFlags) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_BadFlags);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_Unsupported);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_Unsupported) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_Unsupported);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NotInitialized);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NotInitialized) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NotInitialized);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_AlreadyRegistered);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_AlreadyRegistered) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_AlreadyRegistered);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NameConflict);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NameConflict) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NameConflict);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_Invalid);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_Invalid) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_Invalid);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_Firewall);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_Firewall) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_Firewall);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_Incompatible);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_Incompatible) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_Incompatible);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_BadInterfaceIndex);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_BadInterfaceIndex) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_BadInterfaceIndex);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_Refused);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_Refused) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_Refused);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NoSuchRecord);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NoSuchRecord) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NoSuchRecord);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NoAuth);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NoAuth) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NoAuth);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NoSuchKey);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NoSuchKey) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NoSuchKey);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_NATTraversal);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_NATTraversal) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_NATTraversal);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_DoubleNAT);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_DoubleNAT) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_DoubleNAT);

  ex = dns_sd.buildException(dns_sd.kDNSServiceErr_BadTime);
  assert.ok(ex instanceof Error,
      'buildException(kDNSServiceErr_BadTime) must return an Error object');
  assert.strictEqual( ex.errorCode, dns_sd.kDNSServiceErr_BadTime);

  assert.throws(function() { dns_sd.buildException() },
    'not enough arguments');
  assert.throws(function() { dns_sd.buildException('foobar') },
    'argument must be a string');
});

test('exportConstants()', function() {
  var o = {}
  dns_sd.exportConstants(o);
  assert.ok(o.kDNSServiceErr_BadParam);

  assert.throws(function() { dns_sd.exportConstants() });
  assert.throws(function() { dns_sd.exportConstants(5) });
});

// vim: filetype=javascript:
