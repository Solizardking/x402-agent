#!/usr/bin/env node
/**
 * Mall smoke test — “hit x402 and just go”
 *
 * Boots against a running server (default http://127.0.0.1:3000) and verifies:
 *   · product discovery (/health)
 *   · dashboard shell (/, css, js)
 *   · skill hub API + static site
 *   · constitution
 *   · public x402 / market / payment entrypoints
 *
 * Usage:
 *   node scripts/smoke-mall.js
 *   BASE_URL=http://127.0.0.1:3000 node scripts/smoke-mall.js
 *   node scripts/smoke-mall.js --start   # spawn server if not up
 */

'use strict';

const http = require('http');
const https = require('https');
const { spawn } = require('child_process');
const path = require('path');
const { URL } = require('url');

const ROOT = path.resolve(__dirname, '..');
const BASE = (process.env.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
const WANT_START = process.argv.includes('--start');
const CHECK_LIVE = process.argv.includes('--live');
const SOL = 'So11111111111111111111111111111111111111112';

let failed = 0;
let passed = 0;
let child = null;

function ok(msg, extra) {
  passed++;
  console.log(`✓ ${msg}${extra ? ' — ' + extra : ''}`);
}
function bad(msg, extra) {
  failed++;
  console.error(`✗ ${msg}${extra ? ' — ' + extra : ''}`);
}

function fetchUrl(url, { method = 'GET', body, headers = {}, timeoutMs = 12000 } = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url);
    const lib = u.protocol === 'https:' ? https : http;
    const req = lib.request(
      {
        protocol: u.protocol,
        hostname: u.hostname,
        port: u.port || (u.protocol === 'https:' ? 443 : 80),
        path: u.pathname + u.search,
        method,
        headers: {
          accept: '*/*',
          'user-agent': 'x402-mall-smoke/1.0',
          ...headers
        },
        timeout: timeoutMs
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: buf,
            text: buf.toString('utf8')
          });
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy(new Error('timeout'));
    });
    if (body) req.write(body);
    req.end();
  });
}

async function waitHealthy(ms = 20000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    try {
      const r = await fetchUrl(`${BASE}/health`, { timeoutMs: 3000 });
      if (r.status === 200) {
        const j = JSON.parse(r.text);
        if (j.status === 'healthy') return j;
      }
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`server not healthy at ${BASE}/health within ${ms}ms`);
}

async function ensureServer() {
  try {
    return await waitHealthy(2500);
  } catch {
    if (!WANT_START) {
      throw new Error(
        `No server at ${BASE}. Start with: npm run server\n` +
          `Or re-run: node scripts/smoke-mall.js --start`
      );
    }
    console.log(`Starting mall server for smoke…`);
    child = spawn(process.execPath, ['bin/x402.js', '--server', '--no-animation', '--port=3000'], {
      cwd: ROOT,
      env: { ...process.env, PORT: '3000' },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    child.stdout.on('data', () => {});
    child.stderr.on('data', () => {});
    return waitHealthy(25000);
  }
}

async function expectStatus(path, codes, label) {
  const want = Array.isArray(codes) ? codes : [codes];
  try {
    const r = await fetchUrl(`${BASE}${path}`);
    if (want.includes(r.status)) {
      ok(label || path, `${r.status} ${r.body.length}b`);
      return r;
    }
    bad(label || path, `status ${r.status} want ${want.join('|')} body=${r.text.slice(0, 120)}`);
    return r;
  } catch (e) {
    bad(label || path, e.message);
    return null;
  }
}

async function expectJson(path, assertFn, label) {
  try {
    const r = await fetchUrl(`${BASE}${path}`);
    if (r.status !== 200) {
      bad(label || path, `HTTP ${r.status} ${r.text.slice(0, 120)}`);
      return null;
    }
    let j;
    try {
      j = JSON.parse(r.text);
    } catch {
      bad(label || path, 'not JSON');
      return null;
    }
    const note = assertFn ? assertFn(j) : '';
    if (note === false) {
      bad(label || path, 'assertion failed');
      return null;
    }
    ok(label || path, typeof note === 'string' ? note : undefined);
    return j;
  } catch (e) {
    bad(label || path, e.message);
    return null;
  }
}

async function main() {
  console.log(`X402 Mall smoke → ${BASE}`);
  console.log('========================================');

  const health = await ensureServer();
  ok(
    'GET /health',
    `v${health.version} · skills ${health.skillhub?.skillCount} · ${health.productUrl}`
  );
  if (health.status !== 'healthy') bad('health.status', health.status);
  if (!health.skillhub || health.skillhub.skillCount < 100) {
    bad('health.skillhub', JSON.stringify(health.skillhub));
  }
  if (!health.constitution || health.constitution.present < 8) {
    bad('health.constitution', JSON.stringify(health.constitution));
  }
  if (!String(health.productUrl || '').includes('x402agent.io')) {
    bad('health.productUrl', health.productUrl);
  }

  // Dashboard shell
  await expectStatus('/', 200, 'GET / dashboard');
  await expectStatus('/css/dashboard.css', 200, 'GET /css/dashboard.css');
  await expectStatus('/js/dashboard.js', 200, 'GET /js/dashboard.js');

  // Skill hub mall
  await expectJson(
    '/skills-hub',
    (j) => {
      if (j.skillCount < 100) return false;
      if (!String(j.hub || '').includes('skills.x402agent.io')) return false;
      return `${j.skillCount} skills · hub ${j.hub} · portal ${j.portal}`;
    },
    'GET /skills-hub'
  );
  await expectJson(
    '/skills-hub/catalog?q=solana&limit=6',
    (j) => {
      if (!Array.isArray(j) || j.length < 1) return false;
      return `${j.length} hits · first ${j[0].slug || j[0].name}`;
    },
    'GET /skills-hub/catalog?q=solana'
  );
  await expectJson(
    '/skills-hub/skill/solana-dev',
    (j) => j.slug || j.name || false,
    'GET /skills-hub/skill/solana-dev'
  );
  {
    const r = await fetchUrl(`${BASE}/skills-hub/skill/solana-dev?full=1`);
    if (r.status === 200 && r.body.length > 200) {
      ok('GET skill full markdown', `${r.body.length}b`);
    } else {
      bad('GET skill full markdown', `status ${r?.status} size ${r?.body?.length}`);
    }
  }
  await expectStatus('/skillhub/', 200, 'GET /skillhub/ static UI');

  // Constitution
  await expectJson(
    '/constitution',
    (j) => (j.present >= 8 ? `${j.present} docs` : false),
    'GET /constitution'
  );
  await expectJson(
    '/constitution/laws',
    (j) => (j.markdown && j.markdown.length > 50 ? `${j.id} ${String(j.sha256 || '').slice(0, 12)}` : false),
    'GET /constitution/laws'
  );

  // Mall map + payment front door (must work offline)
  await expectJson(
    '/mall',
    (j) => {
      if (!j.go || !j.go.pay || !j.go.skills) return false;
      return `go keys: ${Object.keys(j.go).length}`;
    },
    'GET /mall'
  );
  await expectJson(
    '/api/payment',
    (j) => {
      if (!j.endpoints || !j.endpoints.pricing) return false;
      return `currency ${j.currency} · ${Object.keys(j.prices || {}).length} prices`;
    },
    'GET /api/payment'
  );
  await expectJson(
    '/api/payment/pricing',
    (j) => (j.prices ? `${Object.keys(j.prices).length} prices` : false),
    'GET /api/payment/pricing'
  );
  await expectStatus('/api/payment/stats', [200, 500], 'GET /api/payment/stats');

  // Public x402 mall surfaces (no auth)
  // Birdeye upstream may 401/500 if API key is suspended — mall still serves JSON errors
  await expectStatus('/x402/info', [200, 500, 502, 503], 'GET /x402/info (public)');
  await expectStatus('/x402/market', [200, 500, 502, 503], 'GET /x402/market (public)');
  await expectStatus('/x402/knowledge', [200, 500, 502, 503], 'GET /x402/knowledge');
  await expectStatus('/x402/context', [200, 500, 502, 503], 'GET /x402/context');
  await expectStatus('/x402/spl/metadata', [200, 500, 502, 503], 'GET /x402/spl/metadata');
  await expectStatus('/x402/spl/supply', [200, 500, 502, 503], 'GET /x402/spl/supply');
  await expectStatus('/x402/spl/holders', [200, 500, 502, 503], 'GET /x402/spl/holders');
  await expectStatus('/pumpfun/trending', [200, 500, 502, 503], 'GET /pumpfun/trending');
  await expectStatus(`/birdeye/price/${SOL}`, [200, 400, 401, 403, 429, 500, 502, 503], 'GET /birdeye/price/SOL');
  await expectStatus('/api/a2a/agents', [200, 500], 'GET /api/a2a/agents');
  await expectStatus('/api/governance/stats', [200, 500], 'GET /api/governance/stats');
  await expectStatus('/api/council/performance', [200, 500], 'GET /api/council/performance');
  await expectStatus('/ai/cloudflare/models', [200, 500], 'GET /ai/cloudflare/models');

  // Auth-gated should refuse without session (not 5xx crash)
  await expectStatus('/agent/status', 401, 'GET /agent/status (401 without session)');
  await expectStatus('/portfolio', 401, 'GET /portfolio (401 without session)');

  // Live product DNS only when --live (domains may be undeployed)
  if (CHECK_LIVE) {
    console.log('----------------------------------------');
    console.log('Live product surfaces (--live):');
    for (const url of [
      'https://x402agent.io',
      'https://x402agent.io/health',
      'https://skills.x402agent.io',
      'https://hub.x402agent.io',
      'https://x402.wtf'
    ]) {
      try {
        const r = await fetchUrl(url, { timeoutMs: 10000 });
        ok(`live ${url}`, `HTTP ${r.status} ${r.body.length}b`);
      } catch (e) {
        bad(`live ${url}`, e.message);
      }
    }
  } else {
    console.log('----------------------------------------');
    console.log('(skip live DNS — pass --live to probe x402agent.io / skills / hub)');
  }

  console.log('========================================');
  console.log(`${passed} passed · ${failed} failed`);

  if (child) {
    try {
      child.kill('SIGTERM');
    } catch {
      /* ignore */
    }
  }

  if (failed > 0) process.exit(1);
  console.log('MALL SMOKE OK — users can hit x402 and go (local).');
}

main().catch((e) => {
  console.error('FATAL', e);
  if (child) {
    try {
      child.kill('SIGTERM');
    } catch {
      /* ignore */
    }
  }
  process.exit(1);
});
