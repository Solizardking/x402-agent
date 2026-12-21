#!/usr/bin/env node
/**
 * OSS hygiene gate — ensures private env files are ignored and
 * tracked / npm-shipped trees do not contain live-looking secrets.
 *
 * Exit 0 only when checks pass. Designed to ship in-repo and run via npm test.
 */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync, spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
process.chdir(ROOT);

let failed = 0;
function ok(msg) {
  console.log(`✓ ${msg}`);
}
function fail(msg) {
  failed++;
  console.error(`✗ ${msg}`);
}

// High-risk shapes that look like live credentials (not mere env var names)
const SECRET_RES = [
  { name: 'openai-sk', re: /\bsk-[a-zA-Z0-9]{20,}\b/ },
  { name: 'google-aiza', re: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
  { name: 'helius-uuid-query', re: /api-key=[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}/ },
  { name: 'begin-private', re: /BEGIN (RSA |OPENSSH |EC |PRIVATE )/ },
  { name: 'xai-key', re: /\bxai-[a-zA-Z0-9]{32,}\b/ }
];

const PLACEHOLDER_HINT =
  /YOUR_|your_|xxx|\.\.\.|example|placeholder|changeme|TODO|INSERT|0xYOUR|sk-your/i;

function isGitRepo() {
  try {
    execSync('git rev-parse --is-inside-work-tree', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function checkIgnore() {
  if (!isGitRepo()) {
    ok('skip git check-ignore (not a git work tree)');
    return;
  }
  for (const f of ['.env', '.env.local']) {
    const r = spawnSync('git', ['check-ignore', '-v', f], { encoding: 'utf8' });
    if (r.status === 0 && (r.stdout || '').trim()) {
      ok(`git ignores ${f}: ${(r.stdout || '').trim()}`);
    } else {
      fail(`${f} is not ignored by git`);
    }
  }
  const tracked = spawnSync('git', ['ls-files'], { encoding: 'utf8' }).stdout || '';
  const bad = tracked
    .split('\n')
    .filter((l) => l && /(^|\/)\.env($|\.|\/)/.test(l) && !l.endsWith('.env.example'));
  if (bad.length) {
    fail(`tracked env secrets: ${bad.join(', ')}`);
  } else {
    ok('no .env secrets in git ls-files');
  }
}

function listScanTargets() {
  const targets = new Set();
  if (isGitRepo()) {
    const tracked = execSync('git ls-files', { encoding: 'utf8' })
      .split('\n')
      .filter(Boolean);
    for (const f of tracked) {
      // Skip bulk skillhub skill trees (scanned separately for hub root only)
      if (f.startsWith('skillhub/skills/')) continue;
      if (f.startsWith('skillhub/public/api/skills/')) continue;
      if (f.startsWith('skillhub/node_modules/')) continue;
      targets.add(f);
    }
  }
  // Always include npm ship surface from package.json files
  let pkg;
  try {
    pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
  } catch {
    pkg = {};
  }
  const files = pkg.files || ['lib/', 'bin/', 'src/', 'README.md', 'LICENSE'];
  function walk(rel) {
    const abs = path.join(ROOT, rel);
    if (!fs.existsSync(abs)) return;
    const st = fs.statSync(abs);
    if (st.isFile()) {
      targets.add(rel.replace(/\\/g, '/'));
      return;
    }
    if (st.isDirectory()) {
      for (const name of fs.readdirSync(abs)) {
        if (name === 'node_modules' || name === '.git') continue;
        walk(path.join(rel, name));
      }
    }
  }
  for (const entry of files) {
    walk(entry.replace(/\/$/, ''));
  }
  // OSS template + skillhub root manifests (not full skill bodies)
  if (fs.existsSync('.env.example')) targets.add('.env.example');
  for (const hubFile of [
    'skillhub/package.json',
    'skillhub/catalog.json',
    'skillhub/README.md',
    'skillhub/bin/skills.mjs'
  ]) {
    if (fs.existsSync(hubFile)) targets.add(hubFile);
  }
  return [...targets];
}

function scanFile(rel) {
  // skip binary-ish
  if (/\.(png|jpg|jpeg|gif|webp|woff2?|ttf|eot|ico|pdf|tgz|zip)$/i.test(rel)) return [];
  let text;
  try {
    text = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  } catch {
    return [];
  }
  if (text.includes('\u0000')) return [];
  const hits = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    for (const { name, re } of SECRET_RES) {
      if (!re.test(line)) continue;
      if (PLACEHOLDER_HINT.test(line)) continue;
      // allow documented redacted forms like api-key=xxx
      if (/api-key=(xxx|YOUR_|your_|\.\.\.)/i.test(line)) continue;
      hits.push({ file: rel, line: i + 1, rule: name, sample: line.trim().slice(0, 120) });
    }
  }
  return hits;
}

function checkSecrets() {
  const targets = listScanTargets();
  const hits = [];
  for (const f of targets) hits.push(...scanFile(f));
  if (hits.length) {
    for (const h of hits) {
      fail(`${h.file}:${h.line} [${h.rule}] ${h.sample}`);
    }
  } else {
    ok(`secret scan clean across ${targets.length} files`);
  }
}

function checkEnvExample() {
  if (!fs.existsSync('.env.example')) {
    fail('.env.example missing');
    return;
  }
  const text = fs.readFileSync('.env.example', 'utf8');
  if (!/BIRDEYE_API_KEY|OPENAI_API_KEY|HELIUS_RPC_URL/.test(text)) {
    fail('.env.example missing core keys');
  } else {
    ok('.env.example documents core keys');
  }
  const hits = scanFile('.env.example');
  if (hits.length) {
    for (const h of hits) fail(`.env.example:${h.line} ${h.rule}`);
  } else {
    ok('.env.example has no live-looking secrets');
  }
  if (!/YOUR_|your_/.test(text)) {
    fail('.env.example should use YOUR_* placeholders');
  } else {
    ok('.env.example uses placeholders');
  }
}

function checkReadme() {
  if (!fs.existsSync('README.md')) {
    fail('README.md missing');
    return;
  }
  const readme = fs.readFileSync('README.md', 'utf8');
  if (!/x402\.wtf/i.test(readme)) {
    fail('README must link/mention x402.wtf');
  } else {
    ok('README connects to x402.wtf');
  }
  if (!/\.svg|animate|keyframes/i.test(readme)) {
    fail('README must reference animation asset (.svg / animate)');
  } else {
    ok('README references animation asset');
  }
  // Ensure hero SVG exists and is animated
  const svgPath = 'docs/assets/x402-hero.svg';
  if (!fs.existsSync(svgPath)) {
    fail(`${svgPath} missing`);
  } else {
    const svg = fs.readFileSync(svgPath, 'utf8');
    if (!/<animate|<animateTransform|@keyframes/.test(svg)) {
      fail('hero SVG lacks animation elements');
    } else {
      ok('hero SVG contains SMIL animation');
    }
  }
  if (!/npm install|Install|quick start/i.test(readme)) {
    fail('README missing install/quickstart guidance');
  } else {
    ok('README has install/quickstart');
  }
  if (!/skillhub|skills\.x402agent\.io|skills\.x402\.wtf|Skill Hub/i.test(readme)) {
    fail('README must document skill hub injection');
  } else {
    ok('README documents skill hub');
  }
  if (!/x402agent\.io/i.test(readme)) {
    fail('README must mention x402agent.io product surface');
  } else {
    ok('README connects to x402agent.io');
  }
  if (!/constitution|six-laws|Clawd Constitution|three-laws/i.test(readme)) {
    fail('README must document Clawd constitution bundle');
  } else {
    ok('README documents Clawd constitution');
  }
}

function checkSkillhub() {
  const localPresent =
    fs.existsSync('skillhub/catalog.json') && fs.existsSync('skillhub/bin/skills.mjs');
  if (!localPresent) {
    ok('local skillhub/ catalog absent — live URLs remain documented');
  } else {
    try {
      const catalog = JSON.parse(fs.readFileSync('skillhub/catalog.json', 'utf8'));
      if (!Array.isArray(catalog) || catalog.length < 100) {
        fail(`skillhub catalog too small: ${catalog?.length}`);
      } else {
        ok(`skillhub catalog has ${catalog.length} skills`);
      }
    } catch (e) {
      fail(`skillhub catalog unreadable: ${e.message}`);
    }
  }
  try {
    const hub = require(path.join(ROOT, 'src/services/skillhub'));
    const m = hub.getManifest();
    if (!m.hub || !String(m.hub).includes('skills.x402agent.io')) {
      fail('skillhub service missing live catalog URL');
    } else if (localPresent && m.skillCount < 100) {
      fail('skillhub service skillCount low');
    } else {
      ok(`skillhub service OK (${m.skillCount} skills → ${m.hub})`);
    }
  } catch (e) {
    fail(`skillhub service: ${e.message}`);
  }
}

function checkConstitution() {
  const required = [
    'constitution/three-laws.md',
    'constitution/six-laws.md',
    'constitution/CONSTITUTION.md',
    'constitution/CLAWD.md',
    'constitution/IDENTITY.md',
    'constitution/SOUL.md',
    'constitution/program.md',
    'constitution/strategy.md'
  ];
  const missing = required.filter((f) => !fs.existsSync(f));
  if (missing.length) {
    fail(`constitution bundle missing: ${missing.join(', ')}`);
    return;
  }
  ok(`constitution bundle has ${required.length} core docs`);
  try {
    const c = require(path.join(ROOT, 'src/services/constitution'));
    const m = c.getManifest();
    if (m.present < 8) fail(`constitution present=${m.present}`);
    else ok(`constitution service OK (${m.present} docs, laws I–VI)`);
    const attest = c.attestOnChainLaws();
    if (!attest.sha256 || attest.sha256.length !== 64) fail('three-laws attestation hash invalid');
    else ok(`three-laws sha256 ${attest.sha256.slice(0, 12)}…`);
  } catch (e) {
    fail(`constitution service: ${e.message}`);
  }
}

function main() {
  console.log('X402Agent OSS hygiene\n' + '='.repeat(40));
  checkIgnore();
  checkEnvExample();
  checkSecrets();
  checkReadme();
  checkSkillhub();
  checkConstitution();
  console.log('='.repeat(40));
  if (failed) {
    console.error(`FAILED (${failed})`);
    process.exit(1);
  }
  console.log('ALL HYGIENE CHECKS PASSED');
  process.exit(0);
}

main();
