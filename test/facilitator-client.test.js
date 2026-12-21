'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const http = require('http');
const { X402FacilitatorClient } = require('../src/services/x402-facilitator');

function startMockFacilitator() {
  const calls = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (c) => chunks.push(c));
    req.on('end', () => {
      const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : null;
      calls.push({ method: req.method, url: req.url, body });
      res.setHeader('content-type', 'application/json');

      if (req.method === 'GET' && req.url === '/.well-known/x402-facilitator') {
        res.end(JSON.stringify({
          id: 'x402wtf',
          x402Version: 2,
          endpoints: {
            supported: '/supported',
            verify: '/verify',
            settle: '/settle',
            vouchers: '/api/z402/vouchers/verify'
          }
        }));
        return;
      }
      if (req.method === 'GET' && req.url === '/supported') {
        res.end(JSON.stringify({
          kinds: [{ x402Version: 1, scheme: 'exact', network: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp' }]
        }));
        return;
      }
      if (req.method === 'POST' && req.url === '/verify') {
        const ok = Boolean(body && body.paymentPayload && body.paymentRequirements);
        res.end(JSON.stringify({ isValid: ok, payer: 'payer-1', invalidReason: ok ? undefined : 'missing' }));
        return;
      }
      if (req.method === 'POST' && req.url === '/settle') {
        res.end(JSON.stringify({
          success: true,
          transaction: 'settle-tx-1',
          network: body.paymentRequirements.network,
          payer: 'payer-1'
        }));
        return;
      }
      if (req.method === 'GET' && req.url === '/api/z402/policy') {
        res.end(JSON.stringify({ scheme: 'prepaid-voucher', network: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp' }));
        return;
      }
      if (req.method === 'POST' && req.url === '/api/z402/vouchers/verify') {
        res.end(JSON.stringify({ ok: true, voucher: body.voucher }));
        return;
      }
      res.statusCode = 404;
      res.end(JSON.stringify({ error: 'not found' }));
    });
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, calls, baseUrl: `http://127.0.0.1:${port}` });
    });
  });
}

describe('x402.wtf facilitator client', () => {
  it('discovers, lists supported kinds, verifies, settles, and checks vouchers', async () => {
    const mock = await startMockFacilitator();
    try {
      const client = new X402FacilitatorClient({ baseUrl: mock.baseUrl });
      const discovery = await client.discover();
      assert.equal(discovery.id, 'x402wtf');

      const supported = await client.supported();
      assert.equal(supported.kinds[0].scheme, 'exact');

      const paymentPayload = {
        x402Version: 1,
        scheme: 'exact',
        network: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
        payload: { signature: 'pay-sig-1' }
      };
      const paymentRequirements = {
        scheme: 'exact',
        network: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp',
        asset: 'mint',
        payTo: 'payto',
        maxAmountRequired: '10000' // pragma: allowlist secret
      };

      const verified = await client.verify({ paymentPayload, paymentRequirements });
      assert.equal(verified.isValid, true);

      const settled = await client.settle({ paymentPayload, paymentRequirements });
      assert.equal(settled.success, true);
      assert.equal(settled.transaction, 'settle-tx-1');

      const policy = await client.voucherPolicy();
      assert.equal(policy.scheme, 'prepaid-voucher');

      const voucher = await client.verifyVoucher({ sequence: 1, cumulative: '100' });
      assert.equal(voucher.ok, true);

      const urls = mock.calls.map((c) => `${c.method} ${c.url}`);
      assert.ok(urls.includes('GET /.well-known/x402-facilitator'));
      assert.ok(urls.includes('GET /supported'));
      assert.ok(urls.includes('POST /verify'));
      assert.ok(urls.includes('POST /settle'));
      assert.ok(urls.includes('GET /api/z402/policy'));
      assert.ok(urls.includes('POST /api/z402/vouchers/verify'));
    } finally {
      mock.server.close();
    }
  });

  it('defaults the facilitator URL to https://x402.wtf', () => {
    const client = new X402FacilitatorClient({
      fetchImpl: async () => ({ ok: true, status: 200, text: async () => '{}', headers: {} })
    });
    assert.equal(client.baseUrl, process.env.X402_FACILITATOR_URL || 'https://x402.wtf');
  });
});
