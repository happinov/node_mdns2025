var test = require('node:test')
  , assert = require('assert')
  , mdns_test = require('../utils/lib/mdns_test')
  , mdns      = mdns_test.require('mdns')
  ;

test('protocol helpers', function() {
  assert.strictEqual( mdns.udp('osc').toString(), '_osc._udp',
      'comparing simple udp service type');

  assert.strictEqual( mdns.tcp('http', 'blogapi').toString(), '_http._tcp,_blogapi',
      'comparing tcp service type with subtype');
  assert.strictEqual( mdns.tcp('http', 'blogapi', 'newblogapi').toString(),
      '_http._tcp,_blogapi,_newblogapi',
      'comparing tcp service types with two subtypes');
});

function compareServiceType() {
  var args = Array.prototype.slice.call(arguments)
    , msg = args.pop()
    , str = args.pop()
    , type = mdns.makeServiceType.apply(this, args)
    ;
  assert.strictEqual(type.toString(), str, msg);
}

var http_type = '_http._tcp,_foo,_bar';

test('makeServiceType()', function() {

  compareServiceType(http_type, http_type,
      'construct from string form');
  compareServiceType('http', 'tcp', 'foo', 'bar', http_type,
      'construct from tokens');
  compareServiceType('_http', '_tcp', '_foo', '_bar', http_type,
      'construct from tokens with underscores');
  compareServiceType(['http', 'tcp', 'foo', 'bar'], http_type,
      'construct from array');
  compareServiceType(mdns.tcp('http', 'foo', 'bar'), http_type,
      'construct with protocol helper');
  compareServiceType(
    { name: 'http'
    , protocol: 'tcp'
    , subtypes: ['foo', 'bar']
    }
    , http_type,
    'construct from object (json)');
});


test('array arguments are not modified', function() {
  var array = ['http', 'tcp', 'foo'];
  mdns.makeServiceType(array);
  assert.deepEqual(array, ['http', 'tcp', 'foo'],
      'makeServiceType() must not modify its argument');
});

test('json round-trip', function() {
  compareServiceType(mdns.makeServiceType(
        JSON.parse(JSON.stringify(mdns.makeServiceType(http_type))))
      , http_type,
      'construct from result of JSON.parse(JSON.stringify(...))');
});

test('ServiceType() constructor', function() {
  compareServiceType(new mdns.ServiceType('http', 'tcp', 'foo', 'bar'),  http_type,
      'construct from tokens');
  compareServiceType(new mdns.ServiceType(['http', 'tcp', 'foo', 'bar']), http_type,
      'construct from array');
  compareServiceType(new mdns.ServiceType({name: 'http', protocol: 'tcp', subtypes: ['foo', 'bar']}), http_type,
      'construct from object');
});

test('illegal arguments', function() {
  assert.throws(function() { mdns.tcp('abcdefghijklmnopq') },
      'service type to long');
  assert.throws(function() { mdns.tcp('abc%') },
      'illegal characters in primary type');
  assert.throws(function() { mdns.tcp('abc', 'abcdefghijklmnopq') },
      'subtype to long');
  assert.throws(function() { mdns.tcp('abc', '%$@') },
      'illegal characters in subtype');
  assert.throws(function() { mdns.tcp('abc', 'def', 'foo_bar') },
      'illegal chars in subtype');

  assert.throws(function() { mdns.tcp('abc', 'tcp', 'foo') },
      'type token already present');

  assert.throws(function() { mdns.makeServiceType('_a b._tcp') },
      'space in string form');
  assert.throws(function() { mdns.makeServiceType('_a$b._tcp') },
      'illegal characters in string form');
  assert.throws(function() { mdns.makeServiceType('a_b._tcp') },
      'missing leading underscore in string form');
  assert.throws(function() { mdns.makeServiceType('_http._tcp,_a b') },
      'illegal characters in subtype in string form');
  assert.doesNotThrow(function() { mdns.makeServiceType('_foo_bar._tcp') },
      'underscores are tolerated in string form');

  assert.throws(function() { mdns.makeServiceType({}) },
      'missing properties');
  assert.throws(function() { mdns.makeServiceType({name: 'foo', protocol: 'bar'}) },
      'illegal protocol');
  assert.throws(function() { mdns.makeServiceType(5) },
      'attempt to construct from number');
  assert.throws(function() { mdns.tcp('') },
      'aatempt to construct with an empty string');
});

// vim: filetype=javascript:
