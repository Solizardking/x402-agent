'use strict';

const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { HTTP402Gateway, toAtomicAmount } = require('../src/services/http-402-gateway');
const { SpentSignatureStore, PaymentReplayError } = require('../src/services/spent-signature-store');

const MINT = 'Mint111111111111111111111111111111111111111';
const PAY_TO = 'PayTo11111111111111111111111111111111111111';
const TOKEN_ACCOUNT = 'TokenAcc1111111111111111111111111111111111';
const SENDER = 'Sender1111111111111111111111111111111111111';

function parsedTransferTx({ mint = MINT, amountAtomic = '10000', destination = TOKEN_ACCOUNT } = {}) { // pragma: allowlist secret
  return {
    meta: { err: null, innerInstructions: [] },
    transaction: {
      message: {
        instructions: [
          {
            program: 'spl-token',
            parsed: {
              type: 'transferChecked',
              info: {
                mint,
                destination,
                source: SENDER,
                tokenAmount: { amount: String(amountAtomic), decimals: 6, uiAmount: Number(amountAtomic) / 1e6 }
              }
            }
          }
        ]
      }
    }
  };
}

function makeGateway(overrides = {}) {
  const persistPath =
    overrides.persistPath ||
    path.join(os.tmpdir(), `x402-spent-${process.pid}-${Math.random().toString(16).slice(2)}.json`);
  const gateway = new HTTP402Gateway({
    mint: MINT,
    payTo: PAY_TO,
    persistPath,
    fetchTransaction: overrides.fetchTransaction || (async () => parsedTransferTx()),
    resolveTokenAccountOwner: async (address) => {
      if (address === TOKEN_ACCOUNT) return { owner: PAY_TO, mint: MINT };
      return null;
    },
    connection: {},
    ...overrides
  });
  return { gateway, persistPath };
}

describe('spent signature store', () => {
  it('rejects a second claim of the same signature', async () => {
    const store = new SpentSignatureStore({ persistPath: null });
    await store.claim('sig-1', { amount: 1 });
    await assert.rejects(() => store.claim('sig-1', { amount: 1 }), PaymentReplayError);
  });

  it('survives restart via the JSON file store', async () => {
    const persistPath = path.join(os.tmpdir(), `x402-store-${Date.now()}.json`);
    const first = new SpentSignatureStore({ persistPath });
    await first.claim('persist-sig', { mint: MINT });
    const second = new SpentSignatureStore({ persistPath });
    assert.equal(second.has('persist-sig'), true);
    await assert.rejects(() => second.claim('persist-sig'), /Replay rejected/);
    fs.unlinkSync(persistPath);
  });
});

describe('HTTP 402 gateway replay protection', () => {
  let persistPath;

  after(() => {
    if (persistPath && fs.existsSync(persistPath)) fs.unlinkSync(persistPath);
  });

  it('accepts the first use of a signature and rejects the second', async () => {
    const created = makeGateway();
    persistPath = created.persistPath;
    const { gateway } = created;

    const first = await gateway.verifyPayment('tx-sig-abc', 0.01, {
      mint: MINT,
      payTo: PAY_TO
    });
    assert.equal(first.valid, true);
    assert.equal(first.mint, MINT);
    assert.equal(first.payTo, PAY_TO);

    const second = await gateway.verifyPayment('tx-sig-abc', 0.01, {
      mint: MINT,
      payTo: PAY_TO
    });
    assert.equal(second.valid, false);
    assert.equal(second.code, 'PAYMENT_REPLAY');
    assert.match(second.reason, /Replay rejected/);
  });

  it('rejects the wrong mint', async () => {
    const { gateway, persistPath: p } = makeGateway({
      fetchTransaction: async () => parsedTransferTx({ mint: 'OtherMint11111111111111111111111111111111' })
    });
    const result = await gateway.verifyPayment('tx-wrong-mint', 0.01, { mint: MINT, payTo: PAY_TO });
    assert.equal(result.valid, false);
    assert.equal(result.code, 'MINT_MISMATCH');
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  it('rejects the wrong recipient', async () => {
    const { gateway, persistPath: p } = makeGateway({
      resolveTokenAccountOwner: async () => ({ owner: 'SomeoneElse111111111111111111111111111111', mint: MINT })
    });
    const result = await gateway.verifyPayment('tx-wrong-payto', 0.01, { mint: MINT, payTo: PAY_TO });
    assert.equal(result.valid, false);
    assert.equal(result.code, 'PAYTO_MISMATCH');
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  it('rejects the wrong amount', async () => {
    const { gateway, persistPath: p } = makeGateway({
      fetchTransaction: async () => parsedTransferTx({ amountAtomic: '999' })
    });
    const result = await gateway.verifyPayment('tx-wrong-amount', 0.01, { mint: MINT, payTo: PAY_TO });
    assert.equal(result.valid, false);
    assert.equal(result.code, 'AMOUNT_MISMATCH');
    if (fs.existsSync(p)) fs.unlinkSync(p);
  });

  it('converts UI amounts to atomic units', () => {
    assert.equal(toAtomicAmount(0.01, 6).toString(), '10000'); // pragma: allowlist secret
  });
});
