#!/usr/bin/env node
/**
 * Asserts shipped product identity resolves to https://x402agent.io
 * Drives the real config module (no reimplemented constants).
 */
'use strict';

const path = require('path');
const assert = require('assert');

// Isolate from ambient PRODUCT_URL so default path is tested
const saved = {
  PRODUCT_URL: process.env.PRODUCT_URL,
  X402_PRODUCT_URL: process.env.X402_PRODUCT_URL
};
delete process.env.PRODUCT_URL;
delete process.env.X402_PRODUCT_URL;

// Fresh require of real config after env clear
const configPath = path.join(__dirname, '../src/config/index.js');
delete require.cache[require.resolve(configPath)];
const config = require(configPath);

assert.ok(config.product, 'config.product must exist');
assert.strictEqual(
  config.product.url,
  'https://x402agent.io',
  `product.url must be https://x402agent.io, got ${config.product.url}`
);
assert.strictEqual(config.product.name, 'x402agent.io');
assert.ok(
  Array.isArray(config.cors.origins) &&
    config.cors.origins.includes('https://x402agent.io'),
  'cors.origins must include https://x402agent.io'
);

// Override path: env wins
process.env.PRODUCT_URL = 'https://staging.example.com/';
delete require.cache[require.resolve(configPath)];
const overridden = require(configPath);
assert.strictEqual(
  overridden.product.url,
  'https://staging.example.com',
  'trailing slash must be stripped on override'
);

// Restore env + cache so later tests see normal config
if (saved.PRODUCT_URL === undefined) delete process.env.PRODUCT_URL;
else process.env.PRODUCT_URL = saved.PRODUCT_URL;
if (saved.X402_PRODUCT_URL === undefined) delete process.env.X402_PRODUCT_URL;
else process.env.X402_PRODUCT_URL = saved.X402_PRODUCT_URL;
delete require.cache[require.resolve(configPath)];

console.log('✓ product URL config —', config.product.url, '· name', config.product.name);
console.log('✓ cors origins include product host (', config.cors.origins.length, 'entries)');
console.log('✓ PRODUCT_URL override strips trailing slash');
