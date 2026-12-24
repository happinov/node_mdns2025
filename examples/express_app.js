#!/usr/bin/env node
const express = require('express');
const mdns = require('../lib/mdns');

const app = express();

app.get('/', (req, res) => {
  res.send('Hello World');
});

const listener = app.listen(4321, () => {
  const { port } = listener.address();
  mdns.createAdvertisement(mdns.tcp('http'), port).start();
  console.log('Listening on port', port);
});
