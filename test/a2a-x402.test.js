'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { A2AProtocol, PaymentStatus } = require('../src/agents/google-a2a/a2a-protocol');

function mockFacilitator({ valid = true, settleOk = true } = {}) {
  return {
    async verify() {
      return { isValid: valid, payer: 'payer-1', invalidReason: valid ? undefined : 'INVALID_SIGNATURE' };
    },
    async settle() {
      return settleOk
        ? { success: true, transaction: 'real-settle-tx', network: 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp', payer: 'payer-1' }
        : { success: false, errorReason: 'SETTLEMENT_FAILED' };
    }
  };
}

function registerPair(protocol) {
  protocol.registerAgent({
    agentId: 'client',
    agentName: 'Client',
    publicKey: '11111111111111111111111111111111',
    endpoint: 'http://client.local',
    capabilities: ['pay'],
    pricingModel: {}
  });
  protocol.registerAgent({
    agentId: 'merchant',
    agentName: 'Merchant',
    publicKey: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
    endpoint: 'http://merchant.local',
    capabilities: ['quote'],
    pricingModel: { quote: { type: 'fixed', amount: 0.01 } }
  });
}

describe('a2a-x402 payment flow', () => {
  it('returns payment-required when a paid message has no payload', async () => {
    const protocol = new A2AProtocol({
      facilitator: mockFacilitator(),
      persistPath: null,
      mint: 'Mint111111111111111111111111111111111111111'
    });
    registerPair(protocol);

    const result = await protocol.sendMessage('client', 'merchant', { type: 'QUOTE' }, {
      requiresPayment: true,
      paymentAmount: 0.01
    });

    assert.equal(result.paymentStatus, PaymentStatus.REQUIRED);
    assert.equal(result.task.status.state, 'input-required');
    assert.equal(result.task.status.message.metadata['x402.payment.status'], 'payment-required');
    assert.ok(result.task.status.message.metadata['x402.payment.required'].accepts.length >= 1);
  });

  it('completes payment-submitted through verify and settle', async () => {
    const protocol = new A2AProtocol({
      facilitator: mockFacilitator(),
      persistPath: null,
      mint: 'Mint111111111111111111111111111111111111111'
    });
    registerPair(protocol);

    const required = await protocol.sendMessage('client', 'merchant', { type: 'QUOTE' }, {
      requiresPayment: true,
      paymentAmount: 0.01
    });
    const taskId = required.task.id;
    const requirements = required.task.status.message.metadata['x402.payment.required'].accepts[0];

    const completed = await protocol.handleA2AMessage({
      taskId,
      metadata: {
        'x402.payment.status': 'payment-submitted',
        'x402.payment.payload': {
          x402Version: 1,
          scheme: requirements.scheme,
          network: requirements.network,
          payload: { signature: 'signed-payload-1' }
        }
      }
    });

    assert.equal(completed.status.state, 'completed');
    assert.equal(completed.status.message.metadata['x402.payment.status'], 'payment-completed');
    assert.equal(completed.status.message.metadata['x402.payment.receipts'][0].success, true);
    assert.equal(completed.status.message.metadata['x402.payment.receipts'][0].transaction, 'real-settle-tx');
  });

  it('does not invent a mock signature from processPayment', async () => {
    const protocol = new A2AProtocol({
      facilitator: mockFacilitator(),
      persistPath: null
    });
    await assert.rejects(
      () => protocol.processPayment('from', 'to', 0.01),
      /signed x402 payment payload/
    );
  });

  it('rejects a replayed payment nonce', async () => {
    const protocol = new A2AProtocol({
      facilitator: mockFacilitator(),
      persistPath: null,
      mint: 'Mint111111111111111111111111111111111111111'
    });
    registerPair(protocol);

    const first = await protocol.sendMessage('client', 'merchant', { n: 1 }, {
      requiresPayment: true,
      paymentAmount: 0.01
    });
    const payload = {
      x402Version: 1,
      scheme: 'exact',
      network: protocol.network,
      payload: { signature: 'same-nonce' }
    };
    const completed = await protocol.handlePaymentSubmitted({
      taskId: first.task.id,
      paymentPayload: payload
    });
    assert.equal(completed.status.message.metadata['x402.payment.status'], 'payment-completed');

    const second = await protocol.sendMessage('client', 'merchant', { n: 2 }, {
      requiresPayment: true,
      paymentAmount: 0.01
    });
    const replayed = await protocol.handlePaymentSubmitted({
      taskId: second.task.id,
      paymentPayload: payload
    });
    assert.equal(replayed.status.message.metadata['x402.payment.status'], 'payment-failed');
    assert.equal(replayed.status.message.metadata['x402.payment.error'], 'DUPLICATE_NONCE');
  });
});
