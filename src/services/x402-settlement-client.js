/**
 * JS client for the hardened x402-settlement Anchor program.
 *
 * Program ID defaults to the documented local/devnet placeholder and can be
 * overridden with X402_SETTLEMENT_PROGRAM_ID. This client does not deploy
 * or submit mainnet transactions by itself.
 */

'use strict';

const crypto = require('crypto');
const { PublicKey } = require('@solana/web3.js');
const idl = require('../idl/x402_settlement.json');

const PLACEHOLDER_PROGRAM_ID = '5Mi7LFxXL9FasntJNPvxD1KyN2UTbKsPw9CddWyFAmeT';

function getProgramId(override) {
  const raw =
    override ||
    process.env.X402_SETTLEMENT_PROGRAM_ID ||
    PLACEHOLDER_PROGRAM_ID;
  return new PublicKey(raw);
}

function sha256Bytes(preimage) {
  return crypto.createHash('sha256').update(preimage).digest();
}

function conditionHashFromPreimage(preimage) {
  return [...sha256Bytes(Buffer.from(preimage))];
}

function findSettlementPda(programId = getProgramId()) {
  return PublicKey.findProgramAddressSync([Buffer.from('settlement')], programId);
}

function findEscrowPda(sender, nonce, programId = getProgramId()) {
  const nonceBuf = Buffer.alloc(8);
  nonceBuf.writeBigUInt64LE(BigInt(nonce));
  return PublicKey.findProgramAddressSync(
    [Buffer.from('escrow'), new PublicKey(sender).toBuffer(), nonceBuf],
    programId
  );
}

function findPaymentPda(nonce, programId = getProgramId()) {
  const nonceBuf = Buffer.isBuffer(nonce) ? nonce : Buffer.from(nonce);
  if (nonceBuf.length !== 32) {
    throw new Error('payment nonce must be 32 bytes');
  }
  return PublicKey.findProgramAddressSync(
    [Buffer.from('payment'), nonceBuf],
    programId
  );
}

function splitAmount(amount, feeRateBps = 100) {
  const amt = BigInt(amount);
  const fee = (amt * BigInt(feeRateBps)) / 10000n; // pragma: allowlist secret
  const recipientAmount = amt - fee;
  if (recipientAmount + fee !== amt) {
    throw new Error('conservation violated');
  }
  return { recipientAmount, feeAmount: fee };
}

class X402SettlementClient {
  constructor(options = {}) {
    this.programId = getProgramId(options.programId);
    this.idl = idl;
    this.provider = options.provider || null;
  }

  describe() {
    return {
      programId: this.programId.toBase58(),
      placeholder: this.programId.toBase58() === PLACEHOLDER_PROGRAM_ID,
      instructions: this.idl.instructions.map((ix) => ix.name),
      idl: this.idl
    };
  }

  settlementPda() {
    return findSettlementPda(this.programId);
  }

  escrowPda(sender, nonce) {
    return findEscrowPda(sender, nonce, this.programId);
  }

  paymentPda(nonce) {
    return findPaymentPda(nonce, this.programId);
  }

  buildCreateEscrowArgs({
    nonce,
    amount,
    recipient,
    preimage,
    conditionHash,
    expiresAt,
    arbiter,
    facilitator
  }) {
    const hash = conditionHash || conditionHashFromPreimage(preimage);
    return {
      nonce: String(nonce),
      amount: String(amount),
      recipient: new PublicKey(recipient),
      conditionHash: hash,
      expiresAt: String(expiresAt),
      arbiter: new PublicKey(arbiter),
      facilitator: new PublicKey(facilitator)
    };
  }

  /**
   * Off-chain invariant checks mirroring the program, used by tests and callers
   * before they build a transaction.
   */
  assertReleaseInvariants({
    signer,
    sender,
    arbiter,
    facilitator,
    recipientTokenOwner,
    recipient,
    recipientTokenMint,
    mint,
    amount,
    feeRateBps = 100,
    status,
    preimage,
    conditionHash
  }) {
    if (status !== 0) {
      throw new Error('EscrowAlreadyProcessed');
    }
    const authorized = [sender, arbiter, facilitator].map(String);
    if (!authorized.includes(String(signer))) {
      throw new Error('UnauthorizedRelease');
    }
    if (String(recipientTokenOwner) !== String(recipient)) {
      throw new Error('InvalidRecipient');
    }
    if (String(recipientTokenMint) !== String(mint)) {
      throw new Error('InvalidMint');
    }
    const digest = sha256Bytes(Buffer.from(preimage));
    const expected = Buffer.from(conditionHash);
    if (!digest.equals(expected)) {
      throw new Error('ConditionsNotMet');
    }
    return splitAmount(amount, feeRateBps);
  }

  assertRefundInvariants({ now, expiresAt, senderTokenOwner, sender, status }) {
    if (status !== 0) throw new Error('EscrowAlreadyProcessed');
    if (Number(now) < Number(expiresAt)) throw new Error('RefundTooEarly');
    if (String(senderTokenOwner) !== String(sender)) {
      throw new Error('InvalidRefundDestination');
    }
    return true;
  }
}

module.exports = {
  X402SettlementClient,
  PLACEHOLDER_PROGRAM_ID,
  getProgramId,
  findSettlementPda,
  findEscrowPda,
  findPaymentPda,
  conditionHashFromPreimage,
  splitAmount,
  idl
};
