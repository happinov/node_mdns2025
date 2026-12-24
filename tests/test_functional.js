var test = require('node:test')
  , assert = require('assert')
  , mdns_test = require('../utils/lib/mdns_test')
  , mdns      = mdns_test.require('mdns')
  , nif       = require('../lib/network_interface.js')
  , os        = require('os')
  ;

test('simple browsing', {timeout: 10000}, function(t, done) {
  var guard = mdns_test.guard(done)
    , port = 4321
    , service_type = mdns_test.suffixedServiceType('node-mdns', 'tcp')
    ;

  var browser = mdns.createBrowser(service_type, {context: {some: 'context'}});

  function stopBrowserIfDone() {
    if (upCount > 0 &&
        downCount > 0 && 
        upCount == downCount && 
        changedCount == upCount + downCount)
    {
      guard.done();
    }
  }

  var changedCount = 0;
  browser.on('serviceChanged', guard(function(service, ctx) {
    //console.log("changed:", service);
    assert.strictEqual(typeof service.flags, 'number',
        "'flags' must be a number");
    if (changedCount === 0) {
      assert.ok(service.flags & mdns.kDNSServiceFlagsAdd,
          "'flags' must have kDNSServiceFlagsAdd set");
      assert.strictEqual(typeof service.fullname, 'string',
          "'fullname' must be a string");
      assert.strictEqual(typeof service.host, 'string',
          "'host' must be a string");
      assert.strictEqual(typeof service.port, 'number',
          "'port' must be a number");
      assert.strictEqual(service.port, port,
          "'port' must match the advertisement");

      assert.ok('addresses' in service, 
          "'service' must have a address property");
      assert.ok(Array.isArray(service.addresses),
          "'addresses' must be an array");
      assert.ok(service.addresses.length > 0,
          "addresses must not be empty");
    }
    assert.strictEqual(typeof service.interfaceIndex, 'number',
        "'interfaceIndex' must be a number");
    assert.strictEqual(typeof service.name, 'string',
        "'name' must be a string");
    assert.ok(service.type instanceof mdns.ServiceType,
        "'type' must be a service type object");
    assert.strictEqual('' + service.type, service_type + '.',
        "type must match the target type");
    assert.strictEqual(typeof service.replyDomain, 'string',
        "'replyDomain' must be a string");
    assert.strictEqual(service.replyDomain, 'local.',
        "'replyDomain' must match 'local.'");

    assert.strictEqual(typeof service.networkInterface, 'string',
        'must have a networkInterface');

    assert.ok(ctx, 'must have context');
    assert.strictEqual(ctx.some, 'context', 'property must match input');

    changedCount += 1;
    stopBrowserIfDone();
  }));

  var upCount = 0;
  browser.on('serviceUp', guard(function(service, ctx) {
    //console.log("up:", service);
    assert.strictEqual(typeof service.flags, 'number',
        "'flags' must be a number");
    assert.strictEqual(typeof service.interfaceIndex, 'number',
        "'interfaceIndex' must be a number");
    assert.strictEqual(typeof service.name, 'string',
        "'name' must be a string");
    assert.ok(service.type instanceof mdns.ServiceType,
        "'type' must be ServiceType object");
    assert.strictEqual('' + service.type, service_type + '.',
        "'type' must match target type");
    assert.strictEqual(typeof service.replyDomain, 'string',
        "'replyDomain' must be a string");
    assert.strictEqual(service.replyDomain, 'local.',
        "'replyDomain' must match 'local.'");

    assert.strictEqual(typeof service.fullname, 'string',
        "'fullname' must be a string");
    assert.strictEqual(typeof service.host, 'string',
        "'host' must be a string");
    assert.strictEqual(typeof service.port, 'number',
        "'port' must be a number");
    assert.strictEqual(service.port, port,
        "'port' must match");

    assert.ok('addresses' in service,
        "'service' must have a addresses property");
    assert.ok(Array.isArray(service.addresses),
        "'addresses' must be a string");
    assert.ok(service.addresses.length > 0,
        "'addresses' must not be empty");

    assert.ok('rawTxtRecord' in service,
        "'service' must have a rawTxtRecord property");
    assert.ok(service.rawTxtRecord,
        "'rawTxtRecord' must be truthy");
    assert.ok(service.txtRecord,
        "'txtRecord' must be truthy");

    assert.strictEqual(typeof service.networkInterface, 'string',
        'must have a networkInterface');

    var p;
    for (p in txt_record) {
      assert.strictEqual('' + txt_record[p], service.txtRecord[p],
          "property " + p + " in txtRecord must match");
    }
    
    assert.ok(ctx, 'must have context');
    assert.strictEqual(ctx.some, 'context', 'property must match input');

    upCount += 1;
    stopBrowserIfDone();
  }));

  var downCount = 0;
  browser.on('serviceDown', guard(function(service, ctx) {
    assert.strictEqual(typeof service.flags, 'number',
        "'flags' must be a number");
    assert.strictEqual(typeof service.interfaceIndex, 'number',
        "'interfaceIndex' must be a number");
    assert.strictEqual(typeof service.name, 'string',
        "'name' must be a string");
    assert.ok(service.type instanceof mdns.ServiceType,
        "'type' must be a ServiceType object");
    assert.strictEqual('' + service.type, service_type + '.',
        "'type' must match target aervice type");
    assert.strictEqual(typeof service.replyDomain, 'string',
        "'replyDomain' must be a string");
    assert.strictEqual(service.replyDomain, 'local.',
        "'replyDomain' must match 'local.'");

    assert.strictEqual(typeof service.networkInterface, 'string',
        'must have a networkInterface');

    assert.ok(ctx, 'must have context');
    assert.strictEqual(ctx.some, 'context', 'property must match input');

    downCount += 1;
    stopBrowserIfDone();
  }));

  browser.start();

  var txt_record = {type: 'bacon', chunky: true, strips: 5, buffer: Buffer.from('raw')}
    , ad = mdns.createAdvertisement(service_type, port,
        {txtRecord: txt_record}, function(err, service, flags) {
          if (err) return guard.done(err);
          setTimeout(function() { ad.stop() }, 500);
        });

  t.after(function() { browser.stop(); ad.stop() });
  ad.start();
});

test('create ads', {timeout: 10000}, function(t, done) {
  var guard = mdns_test.guard(done)
    , timeout = 500 // ms
    , counter = 0
    ;

  function stopIfDone() {
    if (++counter === 4) {
      guard.done();
    }
  }
  var ad1 = mdns.createAdvertisement(['mdns-test1', 'tcp'], 4321);
  ad1.start();
  setTimeout(function() { ad1.stop(); stopIfDone(); }, timeout);

  var ad2 = mdns.createAdvertisement(['mdns-test2', 'tcp'], 4322, {});
  ad2.start();
  setTimeout(function() { ad2.stop(); stopIfDone(); }, timeout);

  function checkAd(service, name, proto) {
    assert.ok('flags' in service,
        "service must have a flags property");
    assert.strictEqual(typeof service.flags, 'number',
        "'flags' must be a number");
    assert.ok(service.type instanceof mdns.ServiceType,
        "'type' must be a ServiceType object");
    assert.strictEqual(service.type.toString(), '_' + name + '._' + proto + '.',
        "'type' must be as advertised");
  }

  var ad3 = mdns.createAdvertisement(['mdns-test3', 'tcp'], 4323, {name: 'foobar'}, guard(function(error, service) {
    assert.ifError(error);

    checkAd(service, 'mdns-test3', 'tcp');

    var ad = this;
    setTimeout(function(){ ad.stop(); stopIfDone(); }, timeout);
  }));
  ad3.start();

  var ad4 = mdns.createAdvertisement(['mdns-test4', 'udp'], 4324, {}, guard(function(error, service) {
    assert.ifError(error);

    checkAd(service, 'mdns-test4', 'udp');

    var ad = this;
    setTimeout(function(){ ad.stop(); stopIfDone(); }, timeout);
  }));
  ad4.start();

  t.after(function() {
    [ad1, ad2, ad3, ad4].forEach(function(ad) { ad.stop() });
  });
});

test('update ad record', {timeout: 20000}, function(t, done) {
  // Checks that a first browser sees the initial TXT record, and that a
  // browser started after updateTXTRecord() sees the new one.
  //
  // The update is propagated asynchronously: right after it, a browser may
  // still resolve the old value, on any network interface (seen for more than
  // 4s on macOS, even on the loopback interface). So:
  // - events of the first browser that arrive after the update (its
  //   resolutions keep running after stop()) are ignored,
  // - new browsers are started periodically until one sees the new value. A
  //   single browser isn't enough: it doesn't report TXT record changes.
  var guard = mdns_test.guard(done)
    , retryInterval = 1000
    , port = 4321
    , service_type = mdns_test.suffixedServiceType('test-adu', 'tcp')
    , registered = false
    , initialSeen = false
    , updated = false
    , finished = false
    , browser2
    , retryTimeoutId
    ;

  var browser = mdns.createBrowser(service_type, {context: {some: 'context'}});

  t.after(function() {
    finished = true;
    clearTimeout(retryTimeoutId);
    browser.stop();
    if (browser2) browser2.stop();
    ad.stop();
  });

  function checkTxtRecord(service) {
    assert.ok('rawTxtRecord' in service,
        "'service' must have a rawTxtRecord property");
    assert.ok(service.rawTxtRecord,
        "'rawTxtRecord' must be truthy");
    assert.ok(service.txtRecord,
        "'txtRecord' must be truthy");
    return service.txtRecord ? service.txtRecord['value'] : undefined;
  }

  // Update the record once it is registered and the first browser saw it.
  function updateIfReady() {
    if ( ! registered || ! initialSeen || updated) return;
    ad.updateTXTRecord({value: '2'});
    updated = true;
    retryTimeoutId = setTimeout(lookForUpdate, retryInterval);
  }

  browser.on('serviceChanged', guard(function(service) {
    if (finished || updated) return;
    assert.strictEqual(checkTxtRecord(service), '1',
        "'txtRecord' doesn't match the initial value");
    if ( ! initialSeen) {
      initialSeen = true;
      browser.stop();
      updateIfReady();
    }
  }));

  function lookForUpdate() {
    if (browser2) browser2.stop();
    browser2 = mdns.createBrowser(service_type, {context: {some: 'context'}});
    browser2.on('serviceChanged', guard(function(service) {
      if (finished) return;
      var value = checkTxtRecord(service);
      assert.ok(value === '1' || value === '2',
          "'txtRecord' must have the initial or the updated value");
      if (value === '2') {
        guard.done();
      }
    }));
    browser2.start();
    retryTimeoutId = setTimeout(lookForUpdate, retryInterval);
  }

  browser.start();

  var ad = mdns.createAdvertisement(service_type, port, {name: 'foobar', txtRecord: {value: '1'}}, guard(function(error, service) {
    assert.ifError(error);
    if (registered === false) {
      registered = true;
      updateIfReady();
    }
  }));
  ad.start();
});

test('browseThemAll()', {skip: 'write a better test'}, function(t, done) {
  var browser = new mdns.browseThemAll()
    , up = 0
    , down = 0
    , changed = 0
    , type = mdns_test.suffixedServiceType('node-mdns', 'udp')
    ;

  browser.on('serviceUp', function(service) {
    if (type.matches(service.type)) {
      ++up;
    }
  });
  browser.on('serviceDown', function(service) {
    if (type.matches(service.type)) {
      ++down;
    }
  });
  browser.on('serviceChanged', function(service) {
    if (type.matches(service.type)) {
      ++changed;
    }
  });

  // it takes forever until the service type disappears
  var cooltime = 15000;
  var ad = mdns_test.runTestAd(type, 1337, 2000, cooltime, function() {
    //assert.strictEqual(down, up, 'up count must match down count');
    //assert.strictEqual(down + up, changed, 'up plus down must equal changed count');
    browser.stop();
    done();
  });

  browser.start();
});

test('resolver sequence', {timeout: 10000}, function(t, done) {
  var guard = mdns_test.guard(done)
    , type = mdns_test.suffixedServiceType('node-mdns', 'tcp')
    , browser = new mdns.createBrowser(type, {resolverSequence: []})
    , rst = mdns.rst
    ;

  browser.on('serviceUp', guard(function(service) {
    assert.ok( ! ('host' in service),
        "service must not have a 'host' property");
    assert.ok( ! ('port' in service),
        "service must not have a 'port' property");
    assert.ok( ! ('fullname' in service),
        "service must not have a 'fullname' property");
    assert.ok( ! ('addresses' in service),
        "service must not have an 'addresses' property");

    var result_count = 0;
    function resolved() {
      if (++result_count === 3) {
        guard.done();
      }
    }
    var s1 = clone(service);
    mdns.resolve(s1, guard(function(error, service) {
      //console.log('default resolve:', error, service);
      if (error) throw error;
      assert.ok('host' in service,
        "service must have a 'host' property");
      assert.ok('port' in service,
        "service must have a 'port' property");
      assert.ok('fullname' in service,
        "service must have a 'fullname' property");
      assert.ok('addresses' in service,
        "service must have an 'addresses' property");
      resolved();
    }));

    var s2 = clone(service);
    var seq2 = [rst.DNSServiceResolve(), rst.getaddrinfo()];
    mdns.resolve(s2, seq2, guard(function(error, service) {
      //console.log('getaddrinfo resolve:', error, service);
      if (error) throw error;
      assert.ok('host' in service,
        "service must have a 'host' property");
      assert.ok('port' in service,
        "service must have a 'port' property");
      assert.ok('fullname' in service,
        "service must have a 'fullname' property");
      assert.ok('addresses' in service,
        "service must have an 'addresses' property");
      resolved();
    }));

    var s3 = clone(service);
    var seq3 = [rst.DNSServiceResolve()];
    mdns.resolve(s3, seq3, guard(function(error, service) {
      //console.log('resolve (no addresses):', error, service);
      if (error) throw error;
      assert.ok('host' in service,
        "service must have a 'host' property");
      assert.ok('port' in service,
        "service must have a 'port' property");
      assert.ok('fullname' in service,
        "service must have a 'fullname' property");
      assert.ok( ! ('addresses' in service),
        "service must not have an 'addresses' property");
      resolved();
    }));

    browser.stop();
  }));

  var ad = mdns_test.runTestAd(type, 1337, 1000, function() {});
  t.after(function() { browser.stop(); ad.stop() });

  browser.start();

  function clone(o) {
    var clone = {}, p;
    for (p in o) {
      clone[p] = o[p];
    }
    return clone;
  }
});

test('local advertisement invisible on external interfaces', {timeout: 10000}, function(t, done) {
  var guard = mdns_test.guard(done)
    , st = mdns.tcp('local-ad')
    , exif = someExternalInterface()
    , avahi = require('../lib/avahi')
    ;
  if (avahi) {
    t.skip('avahi does not support local only operation');
    done();
    return;
  }
  if ( ! exif) {
    t.skip('failed to find an external network interface');
    done();
    return;
  }
  var ad = mdns.createAdvertisement(st, 4321, 
      {networkInterface: mdns.loopbackInterface()})
    , externalBrowser = mdns.createBrowser(st, {networkInterface: exif})
    , externalBrowserEvents = 0
    ;
  externalBrowser.on('serviceUp', function(service) {
    externalBrowserEvents++;
  });
  externalBrowser.on('serviceDown', function(service) {
    externalBrowserEvents++;
  });
  var loopbackBrowser = mdns.createBrowser(st,
      {networkInterface: mdns.loopbackInterface()});
  loopbackBrowser.on('serviceUp', guard(function(service) {
    assert.strictEqual(service.interfaceIndex, mdns.loopbackInterface(),
        'service must have the loopback interface index');
    assert.strictEqual(service.networkInterface, nif.loopbackName(),
        'service must have the loopback interface name');
    setTimeout(function() { ad.stop() }, 1000);
  }));
  loopbackBrowser.on('serviceDown', guard(function(service) {
    assert.strictEqual(service.interfaceIndex, mdns.loopbackInterface(),
        'service must have the loopback interface index');
    assert.strictEqual(service.networkInterface, nif.loopbackName(),
        'service must have the loopback interface name');
    setTimeout(guard(function() {
      assert.strictEqual(externalBrowserEvents, 0, 
        'browser on external interface must not receive events');
      guard.done();
    }), 1000);
  }));
  t.after(function() {
    externalBrowser.stop();
    loopbackBrowser.stop();
    ad.stop();
  });
  externalBrowser.start();
  loopbackBrowser.start();
  ad.start();
});

function someExternalInterface() {
  var ifaces = os.networkInterfaces()
    , loopback = nif.loopbackName()
    ;
  for (var name in ifaces) {
    if (name !== loopback) {
      return name;
    }
  }
  throw new Error('failed to find an external network interface');
}

// vim: filetype=javascript :
