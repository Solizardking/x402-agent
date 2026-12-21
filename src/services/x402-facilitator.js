/**
 * x402.wtf facilitator client.
 *
 * Discovers GET /.well-known/x402-facilitator and GET /supported,
 * verifies via POST /verify, settles via POST /settle, and optionally
 * talks to the prepaid-voucher (z402) policy + voucher verify endpoints.
 */

'use strict';

const DEFAULT_FACILITATOR_URL = 'https://x402.wtf';

function normalizeBaseUrl(url) {
  const raw = (url || process.env.X402_FACILITATOR_URL || DEFAULT_FACILITATOR_URL).trim();
  return raw.replace(/\/$/, '');
}

class X402FacilitatorClient {
  /**
   * @param {object} [options]
   * @param {string} [options.baseUrl]
   * @param {typeof fetch} [options.fetchImpl]
   * @param {number} [options.timeoutMs]
   */
  constructor(options = {}) {
    this.baseUrl = normalizeBaseUrl(options.baseUrl);
    this.fetchImpl = options.fetchImpl || globalThis.fetch;
    this.timeoutMs = options.timeoutMs || 15000;
    if (typeof this.fetchImpl !== 'function') {
      throw new Error('fetch is required for X402FacilitatorClient (Node 18+)');
    }
  }

  async _request(method, pathname, body) {
    const url = pathname.startsWith('http') ? pathname : `${this.baseUrl}${pathname}`;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = controller
      ? setTimeout(() => controller.abort(), this.timeoutMs)
      : null;
    try {
      const response = await this.fetchImpl(url, {
        method,
        headers: {
          accept: 'application/json',
          ...(body ? { 'content-type': 'application/json' } : {})
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: controller ? controller.signal : undefined
      });
      const text = await response.text();
      let json = null;
      if (text) {
        try {
          json = JSON.parse(text);
        } catch {
          json = { raw: text };
        }
      }
      return {
        ok: response.ok,
        status: response.status,
        headers: response.headers,
        body: json
      };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async discover() {
    const result = await this._request('GET', '/.well-known/x402-facilitator');
    if (!result.ok) {
      throw new Error(`Facilitator discovery failed (${result.status})`);
    }
    return result.body;
  }

  async supported() {
    const discovery = await this.discover().catch(() => null);
    const supportedPath =
      (discovery && discovery.endpoints && discovery.endpoints.supported) || '/supported';
    const result = await this._request('GET', supportedPath);
    if (!result.ok) {
      throw new Error(`Facilitator /supported failed (${result.status})`);
    }
    return result.body;
  }

  /**
   * @param {object} params
   * @param {number} [params.x402Version]
   * @param {object} params.paymentPayload
   * @param {object} params.paymentRequirements
   */
  async verify({ x402Version = 1, paymentPayload, paymentRequirements }) {
    if (!paymentPayload || !paymentRequirements) {
      throw new Error('paymentPayload and paymentRequirements are required for /verify');
    }
    const result = await this._request('POST', '/verify', {
      x402Version,
      paymentPayload,
      paymentRequirements
    });
    return {
      httpStatus: result.status,
      ...(result.body || {}),
      isValid: Boolean(result.body && result.body.isValid)
    };
  }

  async settle({ x402Version = 1, paymentPayload, paymentRequirements }) {
    if (!paymentPayload || !paymentRequirements) {
      throw new Error('paymentPayload and paymentRequirements are required for /settle');
    }
    const result = await this._request('POST', '/settle', {
      x402Version,
      paymentPayload,
      paymentRequirements
    });
    return {
      httpStatus: result.status,
      ...(result.body || {}),
      success: Boolean(result.body && result.body.success)
    };
  }

  async voucherPolicy() {
    const result = await this._request('GET', '/api/z402/policy');
    if (!result.ok) {
      throw new Error(`Voucher policy request failed (${result.status})`);
    }
    return result.body;
  }

  async verifyVoucher(voucher) {
    if (!voucher) {
      throw new Error('voucher is required');
    }
    const result = await this._request('POST', '/api/z402/vouchers/verify', { voucher });
    return {
      httpStatus: result.status,
      ...(result.body || {})
    };
  }
}

function createFacilitatorClient(options) {
  return new X402FacilitatorClient(options);
}

module.exports = {
  X402FacilitatorClient,
  createFacilitatorClient,
  DEFAULT_FACILITATOR_URL,
  normalizeBaseUrl
};
