/**
 * Atomic spent-signature store for HTTP 402 replay protection.
 *
 * In-memory Set for the process plus an optional JSON file so restarts
 * do not forget signatures that were already accepted.
 */

'use strict';

const fs = require('fs');
const path = require('path');

class PaymentReplayError extends Error {
  constructor(signature) {
    super(`Replay rejected: payment signature already spent (${signature})`);
    this.name = 'PaymentReplayError';
    this.code = 'PAYMENT_REPLAY';
    this.status = 409;
    this.signature = signature;
  }
}

class SpentSignatureStore {
  /**
   * @param {object} [options]
   * @param {string|null} [options.persistPath] JSON file path; omit/null for memory-only
   */
  constructor(options = {}) {
    this.persistPath = options.persistPath || null;
    this.spent = new Set();
    this.records = new Map();
    this._queue = Promise.resolve();
    this._load();
  }

  _load() {
    if (!this.persistPath) return;
    try {
      if (!fs.existsSync(this.persistPath)) return;
      const raw = fs.readFileSync(this.persistPath, 'utf8');
      if (!raw.trim()) return;
      const parsed = JSON.parse(raw);
      const signatures = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.signatures)
          ? parsed.signatures
          : Object.keys(parsed.records || {});
      for (const sig of signatures) {
        if (typeof sig === 'string' && sig) this.spent.add(sig);
      }
      if (parsed && parsed.records && typeof parsed.records === 'object') {
        for (const [sig, record] of Object.entries(parsed.records)) {
          this.spent.add(sig);
          this.records.set(sig, record);
        }
      }
    } catch (error) {
      throw new Error(`Failed to load spent-signature store: ${error.message}`);
    }
  }

  _persist() {
    if (!this.persistPath) return;
    const dir = path.dirname(this.persistPath);
    fs.mkdirSync(dir, { recursive: true });
    const payload = {
      updatedAt: new Date().toISOString(),
      signatures: [...this.spent],
      records: Object.fromEntries(this.records.entries())
    };
    const tmp = `${this.persistPath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(payload, null, 2));
    fs.renameSync(tmp, this.persistPath);
  }

  _withLock(fn) {
    const run = this._queue.then(fn, fn);
    this._queue = run.then(
      () => undefined,
      () => undefined
    );
    return run;
  }

  has(signature) {
    return this.spent.has(String(signature));
  }

  get(signature) {
    return this.records.get(String(signature)) || null;
  }

  size() {
    return this.spent.size;
  }

  /**
   * Atomically mark a signature as spent. Throws PaymentReplayError if reused.
   * @returns {Promise<object>} the stored record
   */
  claim(signature, record = {}) {
    const key = String(signature || '').trim();
    if (!key) {
      return Promise.reject(new Error('Payment signature is required'));
    }
    return this._withLock(() => {
      if (this.spent.has(key)) {
        throw new PaymentReplayError(key);
      }
      const stored = {
        ...record,
        signature: key,
        spentAt: Date.now()
      };
      this.spent.add(key);
      this.records.set(key, stored);
      this._persist();
      return stored;
    });
  }
}

function defaultPersistPath() {
  if (process.env.X402_SPENT_SIGNATURES_PATH) {
    return process.env.X402_SPENT_SIGNATURES_PATH;
  }
  return path.resolve(process.cwd(), 'data', 'spent-signatures.json');
}

module.exports = {
  SpentSignatureStore,
  PaymentReplayError,
  defaultPersistPath
};
