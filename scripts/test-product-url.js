#!/usr/bin/env node
/**
 * Asserts shipped product identity resolves to https://x402agent.io
 * Drives the real config module (no reimplemented constants).
 */
'use strict';

const path = require('path');
const assert = require('assert');

// Isolate from ambient product domain env so defaults are tested
const envKeys = [
  'PRODUCT_URL',
  'X402_PRODUCT_URL',
  'SKILLS_URL',
  'SKILLHUB_SITE_URL',
  'X402_SKILLS_URL',
  'HUB_URL',
  'X402_HUB_URL'
];
const saved = Object.fromEntries(envKeys.map((k) => [k, process.env[k]]));
for (const k of envKeys) delete process.env[k];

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
assert.strictEqual(
  config.product.skillsUrl,
  'https://skills.x402agent.io',
  `skillsUrl must be https://skills.x402agent.io, got ${config.product.skillsUrl}`
);
assert.strictEqual(
  config.product.hubUrl,
  'https://hub.x402agent.io',
  `hubUrl must be https://hub.x402agent.io, got ${config.product.hubUrl}`
);
assert.strictEqual(config.product.domains.skills, 'https://skills.x402agent.io');
assert.strictEqual(config.product.domains.hub, 'https://hub.x402agent.io');
assert.ok(
  Array.isArray(config.cors.origins) &&
    config.cors.origins.includes('https://x402agent.io') &&
    config.cors.origins.includes('https://skills.x402agent.io') &&
    config.cors.origins.includes('https://hub.x402agent.io'),
  'cors.origins must include product, skills, and hub hosts'
);

// Skill hub manifest must advertise new domains
const skillhubPath = path.join(__dirname, '../src/services/skillhub.js');
delete require.cache[require.resolve(skillhubPath)];
const skillhub = require(skillhubPath);
const manifest = skillhub.getManifest();
assert.strictEqual(manifest.hub, 'https://skills.x402agent.io');
assert.strictEqual(manifest.portal, 'https://hub.x402agent.io');
if (manifest.local) {
  assert.ok(manifest.skillCount >= 100, 'skillCount must be real catalog size');
} else {
  assert.strictEqual(manifest.skillCount, 0);
  assert.ok(String(manifest.endpoints.catalogApi).includes('skills.x402agent.io'));
}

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
for (const k of envKeys) {
  if (saved[k] === undefined) delete process.env[k];
  else process.env[k] = saved[k];
}
delete require.cache[require.resolve(configPath)];
delete require.cache[require.resolve(skillhubPath)];

console.log('✓ product URL config —', config.product.url, '· name', config.product.name);
console.log('✓ skills URL —', config.product.skillsUrl);
console.log('✓ hub URL —', config.product.hubUrl);
console.log('✓ skillhub manifest hub/portal —', manifest.hub, manifest.portal, '· skills', manifest.skillCount);
console.log('✓ cors origins include product/skills/hub hosts (', config.cors.origins.length, 'entries)');
console.log('✓ PRODUCT_URL override strips trailing slash');
