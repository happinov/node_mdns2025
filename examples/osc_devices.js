#!/usr/bin/env node
const mdns = require('../lib/mdns');

// Devices by name, e.g. { addresses: ['192.168.0.24', 'fe80::0:18'], port: 10001 }
const devices = {};

function logDevice(name, device) {
  const count = Object.keys(devices).length;
  console.log(`osc device "${name} up at ${device.addresses[0]}:${device.port}, now ${count} devices on the net`);
}

const browser = mdns.createBrowser(mdns.udp('osc'));

browser.on('serviceUp', ({ name, addresses, port }) => {
  if (devices[name]) return; // ignore duplicate ups

  devices[name] = { addresses, port };
  logDevice(name, devices[name]);
});

browser.on('serviceDown', ({ name }) => {
  const device = devices[name];
  if (!device) return; // ignore duplicate downs

  delete devices[name];
  logDevice(name, device);
});

console.log('listening for osc-compatible devices on the net');
browser.start();
