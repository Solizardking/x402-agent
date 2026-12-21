/**
 * HTTP 402 Payment Gateway
 * Implements HTTP 402 Payment Required status with X402 SPL token settlement
 *
 * Replay protection: a payment signature is spent atomically on first
 * successful verification and is rejected on every later use.
 */

'use strict';

const express = require('express');
const crypto = require('crypto');
const { Connection, PublicKey } = require('@solana/web3.js');
const config = require('../config');
const {
  SpentSignatureStore,
  PaymentReplayError,
  defaultPersistPath
} = require('./spent-signature-store');
const { createFacilitatorClient } = require('./x402-facilitator');

const TOKEN_DECIMALS = Number(process.env.X402_TOKEN_DECIMALS || 6);

function toAtomicAmount(uiAmount, decimals = TOKEN_DECIMALS) {
  const n = Number(uiAmount);
  if (!Number.isFinite(n) || n < 0) {
    throw new Error('Invalid payment amount');
  }
  return BigInt(Math.round(n * 10 ** decimals));
}

function asString(value) {
  if (!value) return '';
  if (typeof value === 'string') return value;
  if (typeof value.toBase58 === 'function') return value.toBase58();
  if (typeof value.toString === 'function') return value.toString();
  return String(value);
}

class HTTP402Gateway {
  constructor(options = {}) {
    this.connection = options.connection || new Connection(config.solana.rpcUrl);
    this.mint =
      options.mint ||
      config.solana?.x402TokenMint ||
      config.x402?.tokenMint ||
      process.env.X402_TOKEN_MINT;
    this.payTo =
      options.payTo ||
      process.env.PAYMENT_GATEWAY_WALLET ||
      process.env.X402_PAYTO_SOLANA ||
      config.x402?.agentWallet;
    this.decimals = options.decimals ?? TOKEN_DECIMALS;
    this.facilitator =
      options.facilitator ||
      createFacilitatorClient({
        baseUrl: options.facilitatorUrl || config.x402?.facilitatorUrl
      });
    this.useFacilitator = options.useFacilitator ?? Boolean(process.env.X402_USE_FACILITATOR);
    this.resolveTokenAccountOwner =
      options.resolveTokenAccountOwner || this._resolveTokenAccountOwner.bind(this);
    this.fetchTransaction =
      options.fetchTransaction ||
      ((signature) =>
        this.connection.getParsedTransaction(signature, {
          maxSupportedTransactionVersion: 0
        }));

    const persistPath =
      options.persistPath === undefined ? defaultPersistPath() : options.persistPath;
    this.spentSignatures =
      options.spentSignatures || new SpentSignatureStore({ persistPath });

    this.challenges = new Map();
    this.pricing = {
      '/api/agent/analyze': 0.01,
      '/api/agent/trade': 0.05,
      '/api/agent/council': 0.1,
      '/api/market/data': 0.001,
      '/api/market/advanced': 0.01,
      vertex_ai_gemini_pro: 0.02,
      vertex_ai_thinking: 0.05,
      openrouter_claude: 0.03,
      historical_data: 0.005,
      real_time_feed: 0.01,
      premium_analytics: 0.1
    };
    this.sessions = new Map();
  }

  requirePayment(price) {
    return async (req, res, next) => {
      try {
        const paymentProof =
          req.headers['x-payment-signature'] ||
          req.headers['x-payment'] ||
          req.headers['payment-signature'];

        if (!paymentProof) {
          return this.send402Response(res, price, req.path);
        }

        const verification = await this.verifyPayment(paymentProof, price, {
          mint: this.mint,
          payTo: this.payTo,
          consume: true
        });

        if (!verification.valid) {
          const status = verification.code === 'PAYMENT_REPLAY' ? 409 : 403;
          return res.status(status).json({
            error: verification.code === 'PAYMENT_REPLAY' ? 'Payment replay rejected' : 'Invalid or insufficient payment',
            code: verification.code || 'PAYMENT_INVALID',
            message: verification.reason || 'Payment verification failed'
          });
        }

        req.payment = verification;
        next();
      } catch (error) {
        if (error instanceof PaymentReplayError || error.code === 'PAYMENT_REPLAY') {
          return res.status(409).json({
            error: 'Payment replay rejected',
            code: 'PAYMENT_REPLAY',
            message: error.message
          });
        }
        return res.status(500).json({
          error: 'Payment verification error',
          message: error.message
        });
      }
    };
  }

  send402Response(res, price, resource) {
    const challengeId = this.generateChallengeId();
    const gateway = this.payTo;

    const challenge = {
      challengeId,
      resource,
      price,
      currency: 'X402',
      mint: this.mint,
      gateway,
      createdAt: Date.now(),
      expiresAt: Date.now() + 300000, // pragma: allowlist secret
      status: 'pending'
    };

    this.challenges.set(challengeId, challenge);

    setTimeout(() => {
      if (this.challenges.get(challengeId)?.status === 'pending') {
        this.challenges.delete(challengeId);
      }
    }, 300000); // pragma: allowlist secret

    return res.status(402).json({
      error: 'Payment Required',
      message: `This resource requires payment of ${price} X402 tokens`,
      payment: {
        challengeId,
        amount: price,
        currency: 'X402',
        token: this.mint,
        mint: this.mint,
        recipient: gateway,
        payTo: gateway,
        network: 'solana',
        facilitator: config.x402?.facilitatorUrl || 'https://x402.wtf',
        instructions: {
          step1: `Transfer ${price} X402 tokens to ${gateway}`,
          step2: 'Include challengeId in transaction memo',
          step3: 'Retry request with transaction signature in X-Payment-Signature header'
        },
        solana_pay: this.generateSolanaPayURL(gateway, price, challengeId)
      },
      docs: 'https://x402.org'
    });
  }

  /**
   * Verify a payment and optionally consume its signature.
   * Never returns valid=true for an already-spent signature.
   */
  async verifyPayment(txSignature, expectedAmount, requirements = {}) {
    const signature = String(txSignature || '').trim();
    const mint = requirements.mint || this.mint;
    const payTo = requirements.payTo || this.payTo;
    const consume = requirements.consume !== false;

    if (!signature) {
      return { valid: false, code: 'PAYMENT_INVALID', reason: 'Missing payment signature' };
    }

    if (this.spentSignatures.has(signature)) {
      return {
        valid: false,
        code: 'PAYMENT_REPLAY',
        reason: `Replay rejected: payment signature already spent (${signature})`,
        signature
      };
    }

    if (!mint || !payTo) {
      return {
        valid: false,
        code: 'PAYMENT_INVALID',
        reason: 'Gateway mint and payTo must be configured'
      };
    }

    try {
      if (this.useFacilitator && requirements.paymentPayload && requirements.paymentRequirements) {
        const facilitated = await this._verifyWithFacilitator(requirements);
        if (!facilitated.valid) return facilitated;
      }

      const tx = await this.fetchTransaction(signature);
      if (!tx || !tx.meta) {
        return { valid: false, code: 'PAYMENT_INVALID', reason: 'Transaction not found' };
      }
      if (tx.meta.err) {
        return { valid: false, code: 'PAYMENT_INVALID', reason: 'Transaction failed on-chain' };
      }

      const transfer = await this.extractTransfer(tx);
      if (!transfer) {
        return { valid: false, code: 'PAYMENT_INVALID', reason: 'No SPL transfer found' };
      }

      if (asString(transfer.mint) !== asString(mint)) {
        return {
          valid: false,
          code: 'MINT_MISMATCH',
          reason: `Mint mismatch: expected ${mint}, got ${transfer.mint}`
        };
      }

      const recipientOwner = transfer.recipientOwner || transfer.recipient;
      if (asString(recipientOwner) !== asString(payTo) && asString(transfer.recipient) !== asString(payTo)) {
        return {
          valid: false,
          code: 'PAYTO_MISMATCH',
          reason: `Recipient mismatch: expected payTo ${payTo}`
        };
      }

      const expectedAtomic =
        requirements.amountAtomic != null
          ? BigInt(requirements.amountAtomic)
          : toAtomicAmount(expectedAmount, this.decimals);
      const paidAtomic = BigInt(transfer.amountAtomic);

      if (paidAtomic !== expectedAtomic) {
        return {
          valid: false,
          code: 'AMOUNT_MISMATCH',
          reason: `Amount mismatch: expected ${expectedAtomic.toString()}, got ${paidAtomic.toString()}`
        };
      }

      const record = {
        amount: expectedAmount,
        amountAtomic: paidAtomic.toString(),
        mint: asString(mint),
        payTo: asString(payTo),
        sender: transfer.sender,
        recipient: recipientOwner,
        timestamp: Date.now()
      };

      if (consume) {
        await this.spentSignatures.claim(signature, record);
      }

      return { valid: true, signature, ...record };
    } catch (error) {
      if (error instanceof PaymentReplayError || error.code === 'PAYMENT_REPLAY') {
        return {
          valid: false,
          code: 'PAYMENT_REPLAY',
          reason: error.message,
          signature
        };
      }
      return { valid: false, code: 'PAYMENT_INVALID', reason: error.message };
    }
  }

  async _verifyWithFacilitator(requirements) {
    const verified = await this.facilitator.verify({
      x402Version: requirements.x402Version || 1,
      paymentPayload: requirements.paymentPayload,
      paymentRequirements: requirements.paymentRequirements
    });
    if (!verified.isValid) {
      return {
        valid: false,
        code: 'FACILITATOR_REJECTED',
        reason: verified.invalidReason || 'Facilitator verify failed'
      };
    }
    return { valid: true };
  }

  async extractTransfer(tx) {
    const instructions = [];
    const messageIxs = tx.transaction?.message?.instructions || [];
    instructions.push(...messageIxs);
    for (const inner of tx.meta?.innerInstructions || []) {
      instructions.push(...(inner.instructions || []));
    }

    for (const ix of instructions) {
      const parsed = ix.parsed;
      if (!parsed || (parsed.type !== 'transfer' && parsed.type !== 'transferChecked')) {
        continue;
      }
      const info = parsed.info || {};
      let mint = info.mint || null;
      const destination = info.destination;
      const source = info.source;
      let amountAtomic = info.tokenAmount?.amount;
      if (amountAtomic == null && info.amount != null && info.tokenAmount == null) {
        amountAtomic = String(info.amount);
      }
      if (amountAtomic == null && info.tokenAmount?.uiAmount != null) {
        amountAtomic = toAtomicAmount(info.tokenAmount.uiAmount, this.decimals).toString();
      }

      let recipientOwner = info.destinationOwner || null;
      if (destination) {
        const resolved = await this.resolveTokenAccountOwner(destination);
        if (resolved) {
          recipientOwner = resolved.owner || recipientOwner;
          mint = mint || resolved.mint;
        }
      }

      if (!mint && source) {
        const resolvedSource = await this.resolveTokenAccountOwner(source);
        mint = resolvedSource?.mint || mint;
      }

      if (!destination || amountAtomic == null || !mint) continue;

      return {
        mint,
        amountAtomic: String(amountAtomic),
        sender: source,
        recipient: destination,
        recipientOwner
      };
    }

    return null;
  }

  async _resolveTokenAccountOwner(address) {
    try {
      const info = await this.connection.getParsedAccountInfo(new PublicKey(address));
      const parsed = info?.value?.data?.parsed?.info;
      if (!parsed) return null;
      return {
        owner: parsed.owner,
        mint: parsed.mint
      };
    } catch {
      return null;
    }
  }

  generateSolanaPayURL(recipient, amount, reference) {
    const params = new URLSearchParams({
      amount: String(amount),
      'spl-token': this.mint,
      reference,
      label: 'X402 Agent Payment',
      message: `Pay ${amount} X402 for resource access`
    });
    return `solana:${recipient}?${params.toString()}`;
  }

  async createSession(paymentSignature, credits) {
    const sessionId = this.generateSessionId();
    const session = {
      sessionId,
      paymentSignature,
      credits,
      used: 0,
      createdAt: Date.now(),
      expiresAt: Date.now() + 3600000,
      status: 'active'
    };
    this.sessions.set(sessionId, session);
    setTimeout(() => {
      this.sessions.delete(sessionId);
    }, 3600000);
    return sessionId;
  }

  requireSession(costPerRequest) {
    return async (req, res, next) => {
      const sessionId = req.headers['x-session-id'];
      if (!sessionId) {
        return res.status(401).json({
          error: 'Session required',
          message: 'Purchase a session to access this resource'
        });
      }
      const session = this.sessions.get(sessionId);
      if (!session || session.status !== 'active') {
        return res.status(401).json({ error: 'Invalid or expired session' });
      }
      if (session.used + costPerRequest > session.credits) {
        return res.status(402).json({
          error: 'Insufficient credits',
          message: 'Please purchase more credits',
          remaining: session.credits - session.used
        });
      }
      session.used += costPerRequest;
      next();
    };
  }

  getPrice(resource) {
    return this.pricing[resource] || 0.01;
  }

  setPrice(resource, price) {
    this.pricing[resource] = price;
  }

  getChallenges() {
    return Array.from(this.challenges.values());
  }

  getStats() {
    const sessions = Array.from(this.sessions.values());
    const activeSessions = sessions.filter(s => s.status === 'active');
    return {
      totalPayments: this.spentSignatures.size(),
      spentSignatures: this.spentSignatures.size(),
      activeSessions: activeSessions.length,
      totalSessions: sessions.length,
      pendingChallenges: Array.from(this.challenges.values()).filter(c => c.status === 'pending')
        .length
    };
  }

  createRouter() {
    const router = express.Router();

    router.get('/', (req, res) => {
      res.json({
        name: 'X402 Payment Gateway',
        protocol: 'HTTP 402',
        motto: 'payment is the authentication',
        product: config.product?.url || 'https://x402agent.io',
        currency: 'X402',
        token: this.mint,
        mint: this.mint,
        payTo: this.payTo,
        network: 'solana',
        facilitator: config.x402?.facilitatorUrl || 'https://x402.wtf',
        prices: this.pricing,
        payment_methods: ['solana_pay', 'direct_transfer', 'x-payment-signature', 'x402-facilitator'],
        endpoints: {
          pricing: 'GET /api/payment/pricing',
          stats: 'GET /api/payment/stats',
          verify: 'POST /api/payment/verify',
          sessionPurchase: 'POST /api/payment/session/purchase',
          sessionStatus: 'GET /api/payment/session/:sessionId',
          facilitator: 'GET /api/payment/facilitator'
        }
      });
    });

    router.get('/pricing', (req, res) => {
      res.json({
        currency: 'X402',
        token: this.mint,
        mint: this.mint,
        payTo: this.payTo,
        network: 'solana',
        prices: this.pricing,
        payment_methods: ['solana_pay', 'direct_transfer']
      });
    });

    router.get('/facilitator', async (req, res) => {
      try {
        const [discovery, supported] = await Promise.all([
          this.facilitator.discover(),
          this.facilitator.supported()
        ]);
        res.json({ discovery, supported });
      } catch (error) {
        res.status(502).json({ error: error.message });
      }
    });

    router.post('/session/purchase', this.requirePayment(1.0), async (req, res) => {
      const { credits } = req.body;
      const paymentSig = req.headers['x-payment-signature'];
      const sessionId = await this.createSession(paymentSig, credits);
      res.json({
        success: true,
        sessionId,
        credits,
        expiresAt: Date.now() + 3600000
      });
    });

    router.get('/session/:sessionId', (req, res) => {
      const session = this.sessions.get(req.params.sessionId);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      res.json({
        sessionId: session.sessionId,
        credits: session.credits,
        used: session.used,
        remaining: session.credits - session.used,
        expiresAt: session.expiresAt,
        status: session.status
      });
    });

    router.post('/verify', async (req, res) => {
      const { signature, expectedAmount, mint, payTo, consume } = req.body || {};
      const result = await this.verifyPayment(signature, expectedAmount, {
        mint: mint || this.mint,
        payTo: payTo || this.payTo,
        consume: consume !== false
      });
      const status = result.valid ? 200 : result.code === 'PAYMENT_REPLAY' ? 409 : 403;
      res.status(status).json(result);
    });

    router.get('/stats', (req, res) => {
      res.json(this.getStats());
    });

    return router;
  }

  generateChallengeId() {
    return `challenge_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  generateSessionId() {
    return `session_${Date.now()}_${crypto.randomBytes(16).toString('hex')}`;
  }
}

const gateway = new HTTP402Gateway();

module.exports = gateway;
module.exports.HTTP402Gateway = HTTP402Gateway;
module.exports.PaymentReplayError = PaymentReplayError;
module.exports.toAtomicAmount = toAtomicAmount;
