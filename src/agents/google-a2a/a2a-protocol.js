/**
 * Agent-to-Agent (A2A) Protocol Implementation
 * Google A2A + a2a-x402 payment lifecycle
 *
 * Payment states follow the a2a-x402 extension:
 *   payment-required → payment-submitted → payment-completed
 */

'use strict';

const crypto = require('crypto');
const { PublicKey } = require('@solana/web3.js');
const config = require('../../config');
const { createFacilitatorClient } = require('../../services/x402-facilitator');
const {
  SpentSignatureStore,
  PaymentReplayError
} = require('../../services/spent-signature-store');

const A2A_X402_EXTENSION_URI =
  'https://github.com/google-agentic-commerce/a2a-x402/blob/main/spec/v0.2';

const PaymentStatus = {
  REQUIRED: 'payment-required',
  SUBMITTED: 'payment-submitted',
  VERIFIED: 'payment-verified',
  COMPLETED: 'payment-completed',
  REJECTED: 'payment-rejected',
  FAILED: 'payment-failed'
};

class A2AProtocol {
  constructor(options = {}) {
    const mintAddress =
      options.mint ||
      config.solana?.x402TokenMint ||
      config.x402?.tokenMint ||
      process.env.X402_TOKEN_MINT;
    this.x402Mint = mintAddress;
    this.payTo = options.payTo || process.env.X402_PAYTO_SOLANA || config.x402?.agentWallet;
    this.network =
      options.network ||
      process.env.X402_SOLANA_NETWORK ||
      'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp';
    this.facilitator =
      options.facilitator ||
      createFacilitatorClient({
        baseUrl: options.facilitatorUrl || config.x402?.facilitatorUrl
      });
    this.spentSignatures =
      options.spentSignatures ||
      new SpentSignatureStore({ persistPath: options.persistPath === undefined ? null : options.persistPath });
    this.settlePayments = options.settlePayments !== false;

    this.agentRegistry = new Map();
    this.messageQueue = [];
    this.sessions = new Map();
    this.escrows = new Map();
    this.tasks = new Map();
  }

  registerAgent(agentConfig) {
    const {
      agentId,
      agentName,
      publicKey,
      endpoint,
      capabilities,
      pricingModel
    } = agentConfig;

    this.agentRegistry.set(agentId, {
      agentId,
      agentName,
      publicKey: new PublicKey(publicKey),
      endpoint,
      capabilities,
      pricingModel,
      registeredAt: Date.now(),
      reputation: 100,
      totalTransactions: 0
    });

    return true;
  }

  /**
   * Send a message. When payment is required, this starts the a2a-x402
   * lifecycle instead of inventing a mock signature.
   */
  async sendMessage(fromAgentId, toAgentId, message, options = {}) {
    const {
      requiresPayment = false,
      paymentAmount = 0,
      priority = 'normal',
      paymentPayload = null,
      settle = this.settlePayments
    } = options;

    const fromAgent = this.agentRegistry.get(fromAgentId);
    const toAgent = this.agentRegistry.get(toAgentId);
    if (!fromAgent || !toAgent) {
      throw new Error('Agent not found in registry');
    }

    const envelope = {
      messageId: this.generateMessageId(),
      from: fromAgentId,
      to: toAgentId,
      timestamp: Date.now(),
      priority,
      payload: message,
      signature: null,
      payment: null
    };
    envelope.signature = this.signMessage(envelope, fromAgent);

    if (requiresPayment && paymentAmount > 0) {
      const required = this.createPaymentRequiredTask({
        fromAgentId,
        toAgentId,
        amount: paymentAmount,
        resource: message
      });
      envelope.payment = {
        amount: paymentAmount,
        status: PaymentStatus.REQUIRED,
        taskId: required.id
      };

      if (!paymentPayload) {
        this.messageQueue.push(envelope);
        return {
          messageId: envelope.messageId,
          delivered: false,
          paymentStatus: PaymentStatus.REQUIRED,
          task: required
        };
      }

      const submitted = await this.handlePaymentSubmitted({
        taskId: required.id,
        paymentPayload,
        settle
      });
      envelope.payment.status = submitted.status.message.metadata['x402.payment.status'];
      envelope.payment.receipts = submitted.status.message.metadata['x402.payment.receipts'];
      this.messageQueue.push(envelope);
      return {
        messageId: envelope.messageId,
        delivered: envelope.payment.status === PaymentStatus.COMPLETED,
        paymentStatus: envelope.payment.status,
        task: submitted
      };
    }

    this.messageQueue.push(envelope);
    const response = await this.deliverMessage(envelope, options.expectResponse !== false, options.timeout || 30000); // pragma: allowlist secret
    return {
      messageId: envelope.messageId,
      delivered: true,
      paymentStatus: null,
      response
    };
  }

  createPaymentRequiredTask({ fromAgentId, toAgentId, amount, resource, taskId }) {
    const toAgent = this.agentRegistry.get(toAgentId);
    const id = taskId || this.generateTaskId();
    const atomicAmount = this._toAtomic(amount);
    const requirements = {
      scheme: 'exact',
      network: this.network,
      asset: this.x402Mint,
      payTo: (toAgent && toAgent.publicKey.toBase58()) || this.payTo,
      maxAmountRequired: atomicAmount,
      maxTimeoutSeconds: 600,
      extra: {
        memo: id,
        merchant: toAgentId
      }
    };

    const task = {
      kind: 'task',
      id,
      status: {
        state: 'input-required',
        message: {
          kind: 'message',
          role: 'agent',
          parts: [{ kind: 'text', text: 'Payment is required.' }],
          metadata: {
            'x402.payment.status': PaymentStatus.REQUIRED,
            'x402.payment.required': {
              x402Version: 1,
              accepts: [requirements]
            }
          }
        }
      },
      metadata: {
        fromAgentId,
        toAgentId,
        amount,
        resource,
        extension: A2A_X402_EXTENSION_URI
      }
    };

    this.tasks.set(id, {
      task,
      requirements,
      receipts: [],
      status: PaymentStatus.REQUIRED
    });
    return task;
  }

  /**
   * Handle a client payment-submitted message: verify, optionally settle,
   * then emit payment-completed (or payment-failed).
   */
  async handlePaymentSubmitted({ taskId, paymentPayload, settle = this.settlePayments }) {
    const record = this.tasks.get(taskId);
    if (!record) {
      throw new Error(`Unknown payment task: ${taskId}`);
    }
    if (record.status === PaymentStatus.COMPLETED) {
      return this._failedTask(taskId, 'DUPLICATE_NONCE', 'Payment for this task is already completed');
    }

    record.status = PaymentStatus.SUBMITTED;
    record.task.status.state = 'working';
    record.task.status.message.metadata = {
      'x402.payment.status': PaymentStatus.SUBMITTED
    };

    const paymentRequirements = record.requirements;
    const nonce = this._payloadNonce(paymentPayload);

    try {
      if (nonce && this.spentSignatures.has(nonce)) {
        throw Object.assign(new Error('Replay rejected: payment nonce already spent'), {
          code: 'DUPLICATE_NONCE'
        });
      }

      this._assertPayloadMatchesRequirements(paymentPayload, paymentRequirements);

      const verified = await this.facilitator.verify({
        x402Version: paymentPayload.x402Version || 1,
        paymentPayload,
        paymentRequirements
      });

      if (!verified.isValid) {
        return this._failedTask(
          taskId,
          verified.invalidReason || 'INVALID_SIGNATURE',
          verified.invalidReason || 'Payment verification failed'
        );
      }

      record.status = PaymentStatus.VERIFIED;

      let receipt = {
        success: true,
        transaction: verified.transaction || nonce || '',
        network: paymentRequirements.network,
        payer: verified.payer || null
      };

      if (settle) {
        const settled = await this.facilitator.settle({
          x402Version: paymentPayload.x402Version || 1,
          paymentPayload,
          paymentRequirements
        });
        if (!settled.success) {
          return this._failedTask(
            taskId,
            'SETTLEMENT_FAILED',
            settled.errorReason || settled.error || 'Settlement failed'
          );
        }
        receipt = {
          success: true,
          transaction: settled.transaction,
          network: settled.network || paymentRequirements.network,
          payer: settled.payer || verified.payer || null
        };
      }

      if (nonce) {
        await this.spentSignatures.claim(nonce, { taskId, receipt });
      }

      record.status = PaymentStatus.COMPLETED;
      record.receipts.push(receipt);
      record.task.status = {
        state: 'completed',
        message: {
          kind: 'message',
          role: 'agent',
          parts: [{ kind: 'text', text: 'Payment successful.' }],
          metadata: {
            'x402.payment.status': PaymentStatus.COMPLETED,
            'x402.payment.receipts': record.receipts
          }
        }
      };

      const merchant = this.agentRegistry.get(record.task.metadata.toAgentId);
      const client = this.agentRegistry.get(record.task.metadata.fromAgentId);
      if (merchant) merchant.totalTransactions++;
      if (client) client.totalTransactions++;

      return record.task;
    } catch (error) {
      const code =
        error.code === 'PAYMENT_REPLAY' || error instanceof PaymentReplayError
          ? 'DUPLICATE_NONCE'
          : error.code || 'SETTLEMENT_FAILED';
      return this._failedTask(taskId, code, error.message);
    }
  }

  handlePaymentRejected(taskId, reason = 'Client rejected payment requirements') {
    const record = this.tasks.get(taskId);
    if (!record) throw new Error(`Unknown payment task: ${taskId}`);
    record.status = PaymentStatus.REJECTED;
    record.task.status = {
      state: 'failed',
      message: {
        kind: 'message',
        role: 'agent',
        parts: [{ kind: 'text', text: reason }],
        metadata: {
          'x402.payment.status': PaymentStatus.REJECTED,
          'x402.payment.error': 'PAYMENT_REJECTED',
          'x402.payment.receipts': record.receipts
        }
      }
    };
    return record.task;
  }

  /**
   * Process an inbound A2A message that carries x402 metadata.
   */
  async handleA2AMessage(message) {
    const metadata = message?.metadata || {};
    const status = metadata['x402.payment.status'];
    if (status === PaymentStatus.SUBMITTED) {
      return this.handlePaymentSubmitted({
        taskId: message.taskId,
        paymentPayload: metadata['x402.payment.payload'],
        settle: message.settle !== false
      });
    }
    if (status === PaymentStatus.REJECTED) {
      return this.handlePaymentRejected(message.taskId);
    }
    throw new Error('Unsupported A2A x402 message');
  }

  async deliverMessage(envelope, expectResponse, timeout) {
    if (!this.verifySignature(envelope)) {
      throw new Error('Invalid message signature');
    }
    if (expectResponse) {
      return {
        responseId: this.generateMessageId(),
        success: true,
        data: { acknowledged: true }
      };
    }
    return null;
  }

  /**
   * Real settlement path used by escrow release. Requires a signed payload;
   * never returns a random mock signature.
   */
  async processPayment(fromWallet, toWallet, amount, paymentPayload) {
    if (!paymentPayload) {
      throw new Error('processPayment requires a signed x402 payment payload');
    }
    const requirements = {
      scheme: 'exact',
      network: this.network,
      asset: this.x402Mint,
      payTo: typeof toWallet === 'string' ? toWallet : toWallet.toString(),
      maxAmountRequired: this._toAtomic(amount),
      maxTimeoutSeconds: 600
    };
    const verified = await this.facilitator.verify({
      x402Version: paymentPayload.x402Version || 1,
      paymentPayload,
      paymentRequirements: requirements
    });
    if (!verified.isValid) {
      throw new Error(verified.invalidReason || 'Payment verification failed');
    }
    const settled = await this.facilitator.settle({
      x402Version: paymentPayload.x402Version || 1,
      paymentPayload,
      paymentRequirements: requirements
    });
    if (!settled.success) {
      throw new Error(settled.errorReason || 'Settlement failed');
    }
    return settled.transaction;
  }

  async createSession(sessionConfig) {
    const {
      sessionId = this.generateSessionId(),
      participants,
      coordinator,
      purpose,
      budget,
      timeLimit
    } = sessionConfig;

    for (const agentId of participants) {
      if (!this.agentRegistry.has(agentId)) {
        throw new Error(`Agent ${agentId} not registered`);
      }
    }

    const session = {
      sessionId,
      participants,
      coordinator,
      purpose,
      budget,
      spent: 0,
      createdAt: Date.now(),
      expiresAt: Date.now() + (timeLimit || 3600000),
      status: 'active',
      messages: [],
      decisions: []
    };

    this.sessions.set(sessionId, session);
    return session;
  }

  async submitVote(sessionId, agentId, vote) {
    const session = this.sessions.get(sessionId);
    if (!session) throw new Error('Session not found');
    if (!session.participants.includes(agentId)) {
      throw new Error('Agent not part of session');
    }
    const voteRecord = {
      agentId,
      vote,
      timestamp: Date.now(),
      weight: this.getAgentWeight(agentId)
    };
    session.decisions.push(voteRecord);
    return voteRecord;
  }

  calculateConsensus(sessionId) {
    const session = this.sessions.get(sessionId);
    if (!session || !session.decisions.length) return null;

    const voteGroups = {};
    let totalWeight = 0;
    session.decisions.forEach(decision => {
      const voteKey = JSON.stringify(decision.vote);
      if (!voteGroups[voteKey]) {
        voteGroups[voteKey] = { vote: decision.vote, weight: 0, agents: [] };
      }
      voteGroups[voteKey].weight += decision.weight;
      voteGroups[voteKey].agents.push(decision.agentId);
      totalWeight += decision.weight;
    });

    const votes = Object.values(voteGroups);
    votes.sort((a, b) => b.weight - a.weight);
    return {
      decision: votes[0].vote,
      confidence: (votes[0].weight / totalWeight) * 100,
      supportingAgents: votes[0].agents,
      totalVotes: session.decisions.length,
      alternatives: votes.slice(1)
    };
  }

  getAgentWeight(agentId) {
    const agent = this.agentRegistry.get(agentId);
    if (!agent) return 0;
    const reputationWeight = agent.reputation / 100;
    const experienceWeight = Math.min(agent.totalTransactions / 1000, 1); // pragma: allowlist secret
    return reputationWeight * 0.7 + experienceWeight * 0.3;
  }

  async requestResource(fromAgentId, toAgentId, resourceType, params) {
    const toAgent = this.agentRegistry.get(toAgentId);
    if (!toAgent) throw new Error('Target agent not found');
    if (!toAgent.capabilities.includes(resourceType)) {
      throw new Error(`Agent ${toAgentId} doesn't provide ${resourceType}`);
    }
    const price = this.getResourcePrice(toAgent, resourceType, params);
    return this.sendMessage(
      fromAgentId,
      toAgentId,
      { type: 'RESOURCE_REQUEST', resourceType, params },
      {
        requiresPayment: true,
        paymentAmount: price,
        paymentPayload: params?.paymentPayload || null,
        expectResponse: true
      }
    );
  }

  getResourcePrice(agent, resourceType, params) {
    const { pricingModel } = agent;
    if (!pricingModel || !pricingModel[resourceType]) return 0.01;
    const pricing = pricingModel[resourceType];
    if (pricing.type === 'fixed') return pricing.amount;
    if (pricing.type === 'tiered') {
      const tier = params.complexity || 'medium';
      return pricing.tiers[tier] || pricing.default;
    }
    if (pricing.type === 'usage') {
      const units = params.units || 1;
      return pricing.pricePerUnit * units;
    }
    return 0.01;
  }

  async createEscrow(fromAgentId, toAgentId, amount, conditions) {
    const escrowId = this.generateEscrowId();
    const escrow = {
      escrowId,
      fromAgentId,
      toAgentId,
      amount,
      conditions,
      status: 'locked',
      createdAt: Date.now(),
      releasedAt: null
    };
    this.escrows.set(escrowId, escrow);
    return escrowId;
  }

  async releaseEscrow(escrowId, proof) {
    const escrow = this.escrows.get(escrowId);
    if (!escrow) throw new Error('Escrow not found');
    if (escrow.status !== 'locked') throw new Error('Escrow already processed');
    if (!this.verifyEscrowConditions(escrow, proof)) {
      throw new Error('Escrow conditions not met');
    }
    if (!proof.paymentPayload) {
      throw new Error('Escrow release requires a signed payment payload');
    }
    const fromAgent = this.agentRegistry.get(escrow.fromAgentId);
    const toAgent = this.agentRegistry.get(escrow.toAgentId);
    await this.processPayment(
      fromAgent.publicKey,
      toAgent.publicKey,
      escrow.amount,
      proof.paymentPayload
    );
    escrow.status = 'released';
    escrow.releasedAt = Date.now();
    return true;
  }

  verifyEscrowConditions(escrow, proof) {
    if (!proof) return false;
    if (proof.conditionHash && escrow.conditions) {
      const expected = crypto
        .createHash('sha256')
        .update(Buffer.from(String(escrow.conditions)))
        .digest('hex');
      return proof.conditionHash === expected && proof.verified === true;
    }
    return proof.verified === true;
  }

  generateMessageId() {
    return `msg_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  generateTaskId() {
    return `task_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  generateSessionId() {
    return `session_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  generateEscrowId() {
    return `escrow_${Date.now()}_${crypto.randomBytes(8).toString('hex')}`;
  }

  signMessage(envelope) {
    const message = JSON.stringify({
      from: envelope.from,
      to: envelope.to,
      timestamp: envelope.timestamp,
      payload: envelope.payload
    });
    return crypto.createHash('sha256').update(message).digest('hex');
  }

  verifySignature(envelope) {
    return envelope.signature && envelope.signature.length === 64;
  }

  getRegistry() {
    return Array.from(this.agentRegistry.values());
  }

  getActiveSessions() {
    return Array.from(this.sessions.values()).filter(s => s.status === 'active');
  }

  getMessageHistory(limit = 50) {
    return this.messageQueue.slice(-limit);
  }

  getTask(taskId) {
    return this.tasks.get(taskId)?.task || null;
  }

  getNetworkStats() {
    const agents = Array.from(this.agentRegistry.values());
    return {
      totalAgents: agents.length,
      totalMessages: this.messageQueue.length,
      activeSessions: this.getActiveSessions().length,
      totalEscrows: this.escrows.size,
      pendingPaymentTasks: [...this.tasks.values()].filter(t => t.status === PaymentStatus.REQUIRED)
        .length,
      averageReputation: agents.length
        ? agents.reduce((sum, a) => sum + a.reputation, 0) / agents.length
        : 0,
      totalTransactions: agents.reduce((sum, a) => sum + a.totalTransactions, 0)
    };
  }

  _toAtomic(amount) {
    const decimals = Number(process.env.X402_TOKEN_DECIMALS || 6);
    return String(Math.round(Number(amount) * 10 ** decimals));
  }

  _payloadNonce(paymentPayload) {
    if (!paymentPayload) return null;
    return (
      paymentPayload.payload?.signature ||
      paymentPayload.payload?.transaction ||
      paymentPayload.payload?.nonce ||
      paymentPayload.signature ||
      paymentPayload.nonce ||
      null
    );
  }

  _assertPayloadMatchesRequirements(paymentPayload, requirements) {
    if (!paymentPayload) {
      throw Object.assign(new Error('Missing payment payload'), { code: 'INVALID_SIGNATURE' });
    }
    if (paymentPayload.network && paymentPayload.network !== requirements.network) {
      throw Object.assign(new Error('Payment network does not match requirements'), {
        code: 'NETWORK_MISMATCH'
      });
    }
    if (paymentPayload.scheme && paymentPayload.scheme !== requirements.scheme) {
      throw Object.assign(new Error('Payment scheme does not match requirements'), {
        code: 'INVALID_SIGNATURE'
      });
    }
  }

  _failedTask(taskId, errorCode, reason) {
    const record = this.tasks.get(taskId);
    record.status = PaymentStatus.FAILED;
    const receipt = {
      success: false,
      errorReason: reason,
      network: record.requirements.network,
      transaction: ''
    };
    record.receipts.push(receipt);
    record.task.status = {
      state: 'failed',
      message: {
        kind: 'message',
        role: 'agent',
        parts: [{ kind: 'text', text: `Payment verification failed: ${reason}` }],
        metadata: {
          'x402.payment.status': PaymentStatus.FAILED,
          'x402.payment.error': errorCode,
          'x402.payment.receipts': record.receipts
        }
      }
    };
    return record.task;
  }
}

const protocol = new A2AProtocol();

module.exports = protocol;
module.exports.A2AProtocol = A2AProtocol;
module.exports.PaymentStatus = PaymentStatus;
module.exports.A2A_X402_EXTENSION_URI = A2A_X402_EXTENSION_URI;
