<p align="center">
  <a href="https://x402.wtf">
    <img src="docs/assets/x402-hero.svg" alt="X402 Agent — vending machine for data and AI tools" width="100%"/>
  </a>
</p>

<p align="center">
  <a href="https://x402.wtf"><img src="docs/assets/x402-badge.svg" alt="part of x402.wtf"/></a>
  &nbsp;
  <a href="https://www.npmjs.com/package/@mawdbotsonsolana/x402-agent"><img src="https://img.shields.io/npm/v/@mawdbotsonsolana/x402-agent.svg?style=flat-square&color=00ffa3&labelColor=0b1220" alt="npm"/></a>
  &nbsp;
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-b14cff?style=flat-square&labelColor=0b1220" alt="MIT"/></a>
  &nbsp;
  <a href="https://x402.org"><img src="https://img.shields.io/badge/protocol-x402-00d4ff?style=flat-square&labelColor=0b1220" alt="x402"/></a>
  &nbsp;
  <a href="https://solana.com"><img src="https://img.shields.io/badge/chain-Solana-9945FF?style=flat-square&labelColor=0b1220" alt="Solana"/></a>
</p>

<h1 align="center">X402 Agent</h1>

<p align="center">
  <strong>A vending machine for data &amp; AI tools on Solana.</strong><br/>
  No accounts · No API keys · No subscriptions — <em>payment is the authentication</em>.
</p>

<p align="center">
  Built for autonomous software. Lives in the
  <a href="https://x402.wtf"><strong>x402.wtf</strong></a> ecosystem —
  wallet-gated routing, x402 micropayments, and agent-native tooling.
</p>

---

## Why this exists

Software that runs without a human babysitting it should not need a dozen sign-ups,
API keys, and monthly bills. With **x402**, an agent hits an endpoint, gets
`402 Payment Required`, signs a stablecoin transfer, and gets the work back —
in one round-trip.

```
AGENT ──GET /api/crypto/price──►  402  PAYMENT-REQUIRED
AGENT ──X-PAYMENT (USDC)───────►  200  { bitcoin: { usd: … } }
```

| Old way | x402 way |
|--------|----------|
| Sign up + email verify | Fund a wallet |
| Generate & store API keys | Call the endpoint |
| Rate limits & overages | Pay exactly what you use |
| Repeat per service | Discover · compare · pay |

---

## Part of [x402.wtf](https://x402.wtf)

This package is the **agent / protocol engine** side of the stack that powers
agentic commerce on Solana:

| Surface | URL | Role |
|---------|-----|------|
| **This product** | [x402agent.io](https://x402agent.io) | X402 Agent product surface · dashboard · API |
| **Skills catalog** | [skills.x402agent.io](https://skills.x402agent.io) | 558 skill catalog · API · static Skill Hub |
| **Skill Hub portal** | [hub.x402agent.io](https://hub.x402agent.io) | Discovery · publish · scanner entry |
| **Ecosystem hub** | [x402.wtf](https://x402.wtf) | Wallet-gated chat, models, routing, TEE, swap |
| **This repo** | `x402-agent` | CLI · HTTP server · Birdeye · multi-provider AI · 402 gateway |
| **Protocol** | [x402.org](https://x402.org) | HTTP 402 payment standard |

> Hold **$CLAWD**, connect on [x402.wtf](https://x402.wtf), and agents can route
> inference + tools without copying provider keys into every bot.

---

## Install

```bash
# Library
npm install @mawdbotsonsolana/x402-agent

# Global CLI
npm install -g @mawdbotsonsolana/x402-agent
```

```bash
git clone https://github.com/solizardking/x402-agent.git
cd x402-agent
npm install
cp .env.example .env   # then fill YOUR placeholders — never commit .env
```

---

## Quick start

### Library

```js
const x402 = require('@mawdbotsonsolana/x402-agent');

// Birdeye V3 — full token intelligence
const intel = await x402.birdeye.getTokenIntelligence(
  'So11111111111111111111111111111111111111112'
);

// Price + enhanced sentiment
const price = await x402.birdeye.getPrice('6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump');
const sentiment = await x402.enhanced.getMarketSentiment(
  'So11111111111111111111111111111111111111112'
);

console.log(x402.version, Object.keys(x402).length, 'exports');
```

### CLI

```bash
x402                      # interactive REPL + boot animation
x402 --no-animation
x402 price So11111111111111111111111111111111111111112
x402 trending
x402 --server --port=3000 # HTTP API + dashboard <!-- pragma: allowlist secret -->
```

### Health

```bash
curl -s http://localhost:3000/health <!-- pragma: allowlist secret -->
# { "status": "healthy", "version": "2.0.1", ... }
```

---

## What you get

```
┌─────────────────────────────────────────────────────────────┐
│  🧠 Multi-provider AI     Gemini · OpenAI · Claude · Grok   │
│  📊 Birdeye V3            50+ market / wallet / OHLCV APIs  │
│  💳 HTTP 402 gateway      Micropayments as auth             │
│  🪙 X402 SPL              Token / holder flows              │
│  ⚡ Solana services       RPC · Jupiter · portfolio         │
│  📚 Skill Hub             558 skills · skills.x402agent.io  │
│  🖥️  CLI + Express        65+ commands · dashboard          │
└─────────────────────────────────────────────────────────────┘
```

---

## Clawd Constitution (injected)

Sovereign agent harness from **clawdbot-go** lives in [`constitution/`](./constitution/):

| Document | Role |
|----------|------|
| `three-laws.md` | Immutable on-chain laws I–III |
| `six-laws.md` | Full harness I–VI |
| `CONSTITUTION.md` | Highest interpretive authority |
| `CLAWD.md` / `IDENTITY.md` | Spawn context & identity |
| `SOUL.md` | Character & trading spirit |
| `program.md` / `strategy.md` | Research loop & active params |

```bash
x402 laws              # six-law harness
x402 laws three        # on-chain I–III only
x402 soul
x402 constitution       # manifest + hashes
x402 strategy
```

```js
const { constitution } = require('@mawdbotsonsolana/x402-agent');
constitution.getManifest();
constitution.readDocument('six-laws');
constitution.getPromptContext(); // for AI system prompts
constitution.attestOnChainLaws(); // sha256 of three-laws.md
```

HTTP: `GET /constitution` · `/constitution/laws` · `/constitution/soul?raw=1`

**Authority:** on-chain laws > constitution/six-laws > creator shell > user.

---

## Skill Hub

The live catalog is **[skills.x402agent.io](https://skills.x402agent.io)** with the
portal at **[hub.x402agent.io](https://hub.x402agent.io)**. A local `skillhub/`
tree is optional; this checkout does not require it. When the directory is
absent, `x402.skillhub.getManifest()` still returns the live URLs.

| Piece | Location |
|-------|----------|
| Live catalog | [skills.x402agent.io](https://skills.x402agent.io) |
| Hub portal | [hub.x402agent.io](https://hub.x402agent.io) |
| Local catalog (optional) | `skillhub/catalog.json` when injected |
| CLI shim | `bin/skills` (requires local `skillhub/` when installing) |

```js
const x402 = require('@mawdbotsonsolana/x402-agent');
const hub = x402.skillhub.getManifest();
console.log(hub.hub, hub.portal, hub.local);
```

HTTP (with `npm run server`):

- `GET /skills-hub` — manifest (`hub` = skills.x402agent.io, `portal` = hub.x402agent.io)
- `GET /skills-hub/catalog?q=solana` — search (empty when no local catalog)
- `GET /skillhub/` — static hub UI (when `skillhub/public` is present)

---

## Facilitator (`https://x402.wtf`)

Set `X402_FACILITATOR_URL` (default `https://x402.wtf`). The client discovers
`GET /.well-known/x402-facilitator` and `GET /supported`, then calls
`POST /verify` and `POST /settle`. Prepaid vouchers use `GET /api/z402/policy`
and `POST /api/z402/vouchers/verify`.

```js
const { createFacilitatorClient } = require('@mawdbotsonsolana/x402-agent');
const facilitator = createFacilitatorClient();
await facilitator.discover();
await facilitator.supported();
```

HTTP 402 signatures are single-use. A reused `X-Payment-Signature` is rejected
as a replay, including after process restart when `X402_SPENT_SIGNATURES_PATH`
is set.

A2A payments follow `a2a-x402`: `payment-required` → `payment-submitted` →
`payment-completed`.

The Anchor escrow program lives in `programs/x402-settlement`. Its program ID
is a documented local/devnet placeholder — see
[`programs/x402-settlement/PROGRAM_ID.md`](./programs/x402-settlement/PROGRAM_ID.md).
This repository does not deploy to mainnet.

---

## Environment (OSS-safe)

Copy **[`.env.example`](./.env.example)** → `.env`. Use placeholders only in docs and PRs.

```env
# Required for live Birdeye
BIRDEYE_API_KEY=YOUR_BIRDEYE_API_KEY

# Solana HTTP RPC (not wss:// for web3.js Connection)
HELIUS_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_HELIUS_API_KEY
# or public:
# SOLANA_RPC_URL=https://api.mainnet-beta.solana.com

# Optional AI
GOOGLE_API_KEY=YOUR_GOOGLE_API_KEY
OPENAI_API_KEY=YOUR_OPENAI_API_KEY
ANTHROPIC_API_KEY=YOUR_ANTHROPIC_API_KEY
XAI_API_KEY=YOUR_XAI_API_KEY
OPENROUTER_API_KEY=YOUR_OPENROUTER_API_KEY
```

> **Security:** `.env` / `.env.local` are gitignored and npm-ignored.
> Never paste live keys into README, issues, or commits.
> Run `npm run test:oss` to verify ignore + secret hygiene.

---

## Scripts

| Command | Purpose |
|---------|---------|
| `npm start` / `npm run cli` | Interactive CLI |
| `npm run server` | Express API |
| `npm test` | OSS hygiene + unit tests + package smoke |
| `npm run test:unit` | Replay, A2A x402, facilitator, settlement client |
| `npm run test:anchor` | Rust escrow invariant tests |
| `npm run test:mall` | HTTP mall smoke (server must be up) |
| `npm run test:mall:start` | Spawn server + mall smoke |
| `npm run test:oss` | Secret / ignore / README / skillhub gate |
| `npm run test:birdeye` | List Birdeye client methods |
| `npm run skills` / `skills:list` | Skill hub CLI |
| `npm run skills:build` | Rebuild skill catalog |

---

## Architecture (high level)

```
bin/x402.js          CLI entry
lib/index.js         Programmatic API
src/
  config/            env → config (no secrets in repo)
  services/          birdeye · solana · 402 · tokens · jupiter
  providers/         unified AI router
  agents/            council · A2A · trading
  cli/               65+ commands
public/              dashboard (local server only)
```

---

## Links

- **[x402agent.io](https://x402agent.io)** — this agent product surface  
- **[skills.x402agent.io](https://skills.x402agent.io)** — skill catalog  
- **[hub.x402agent.io](https://hub.x402agent.io)** — skill hub portal  
- **[x402.wtf](https://x402.wtf)** — ecosystem hub, chat, models, holder gate  
- **[x402.org](https://x402.org)** — payment protocol  
- **[npm package](https://www.npmjs.com/package/@mawdbotsonsolana/x402-agent)**  
- **[Issues](https://github.com/solizardking/x402-agent/issues)**  

---

## License

[MIT](./LICENSE) — build wild agents, keep keys local, pay per call.

<p align="center">
  <sub>◆ payment is authentication · powered by <a href="https://x402.wtf">x402.wtf</a> ◆</sub>
</p>
