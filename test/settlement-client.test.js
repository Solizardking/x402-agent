'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const {
  X402SettlementClient,
  PLACEHOLDER_PROGRAM_ID,
  splitAmount,
  conditionHashFromPreimage
} = require('../src/services/x402-settlement-client');

describe('x402 settlement client', () => {
  it('uses the documented placeholder program id by default', () => {
    const client = new X402SettlementClient();
    const info = client.describe();
    assert.equal(info.programId, process.env.X402_SETTLEMENT_PROGRAM_ID || PLACEHOLDER_PROGRAM_ID);
    assert.ok(info.instructions.includes('releaseEscrow'));
    assert.ok(info.instructions.includes('refundEscrow'));
    assert.ok(info.instructions.includes('recordPayment'));
  });

  it('enforces conservation', () => {
    const split = splitAmount(1_000_000, 100);
    assert.equal(split.feeAmount, 10000n); // pragma: allowlist secret
    assert.equal(split.recipientAmount, 990000n);
    assert.equal(split.recipientAmount + split.feeAmount, 1000000n); // pragma: allowlist secret
  });

  it('rejects unauthorized release, wrong recipient, double release, and bad preimage', () => {
    const client = new X402SettlementClient();
    const preimage = 'deliver-weights';
    const conditionHash = conditionHashFromPreimage(preimage);
    const base = {
      signer: 'sender',
      sender: 'sender',
      arbiter: 'arbiter',
      facilitator: 'facilitator',
      recipientTokenOwner: 'recipient',
      recipient: 'recipient',
      recipientTokenMint: 'mint',
      mint: 'mint',
      amount: 1000, // pragma: allowlist secret
      status: 0,
      preimage,
      conditionHash
    };

    assert.doesNotThrow(() => client.assertReleaseInvariants(base));
    assert.throws(() => client.assertReleaseInvariants({ ...base, signer: 'stranger' }), /UnauthorizedRelease/);
    assert.throws(
      () => client.assertReleaseInvariants({ ...base, recipientTokenOwner: 'other' }),
      /InvalidRecipient/
    );
    assert.throws(() => client.assertReleaseInvariants({ ...base, status: 1 }), /EscrowAlreadyProcessed/);
    assert.throws(
      () => client.assertReleaseInvariants({ ...base, preimage: 'nope' }),
      /ConditionsNotMet/
    );
  });

  it('rejects early refund and accepts timeout refund to the sender', () => {
    const client = new X402SettlementClient();
    assert.throws(
      () => client.assertRefundInvariants({ now: 10, expiresAt: 20, senderTokenOwner: 'sender', sender: 'sender', status: 0 }),
      /RefundTooEarly/
    );
    assert.equal(
      client.assertRefundInvariants({ now: 20, expiresAt: 20, senderTokenOwner: 'sender', sender: 'sender', status: 0 }),
      true
    );
    assert.throws(
      () => client.assertRefundInvariants({ now: 21, expiresAt: 20, senderTokenOwner: 'other', sender: 'sender', status: 0 }),
      /InvalidRefundDestination/
    );
  });

  it('hashes condition preimages with sha256', () => {
    const digest = crypto.createHash('sha256').update('abc').digest();
    assert.deepEqual(Buffer.from(conditionHashFromPreimage('abc')), digest);
  });
});
