# X402 Fund - Google A2A Multi-Agent Investment Platform

## 🎯 Overview

**X402 Fund** is a production-ready, autonomous investment fund powered by **Google Vertex AI** agents and the **X402 protocol on Solana**. This system implements Google's **Agent-to-Agent (A2A)** architecture with full blockchain integration for micropayments, governance, and on-chain settlement.

### Key Innovations

1. **Google Gemini 2.0 Investment Council** - Multi-agent consensus using legendary investor philosophies
2. **HTTP 402 Payment Gateway** - Agents pay for resources using X402 tokens on Solana
3. **Futarchy Governance** - Prediction market-based decision making
4. **On-Chain Settlement** - Solana Anchor program for trustless escrow
5. **Security Agent Swarm** - OpSec, risk management, and rug detection

---

## 🏛️ Investment Council Architecture

### Gemini 2.0 Flash Thinking Agents

The system uses 4 legendary investor agents, each powered by **Google Vertex AI Gemini 2.0**:

#### **Warren Buffett Agent**
- **Model**: `gemini-2.0-flash-thinking-exp-01-21`
- **Philosophy**: Value investing, economic moats, intrinsic value
- **Weight**: 30% (bull markets)
- **Expertise**: Fundamental analysis, competitive advantages, long-term compounding

#### **Peter Lynch Agent**
- **Model**: `gemini-2.0-flash-thinking-exp-01-21`
- **Philosophy**: Growth investing, "tenbaggers", GARP strategy
- **Weight**: 25%
- **Expertise**: Emerging trends, retail adoption, multi-bagger opportunities

#### **Stanley Druckenmiller Agent**
- **Model**: `gemini-2.0-flash-thinking-exp-01-21`
- **Philosophy**: Macro trading, regime changes, asymmetric bets
- **Weight**: 30% (bear/uncertain markets)
- **Expertise**: Global liquidity, Fed policy, market inflection points

#### **Charlie Munger Agent**
- **Model**: `gemini-2.0-flash-thinking-exp-01-21`
- **Philosophy**: Mental models, inversion, avoiding stupidity
- **Weight**: 15%
- **Expertise**: Risk assessment, cognitive biases, second-order thinking

### Dynamic Regime Weighting

Agent weights automatically adjust based on market conditions:

```javascript
// Bull Market
{
  buffett: 0.30,    // Quality stocks
  lynch: 0.35,      // Growth opportunities
  druckenmiller: 0.20,
  munger: 0.15
}

// Bear Market
{
  buffett: 0.20,
  lynch: 0.15,
  druckenmiller: 0.40,  // Macro focus
  munger: 0.25         // Risk management
}
```

---

## 🛡️ Security Agent Swarm

### McAfee OpSec Agent
- Paranoid-level security checks
- On-chain forensics (LP burned, mint authority, holder distribution)
- Smart contract vulnerability detection
- Team verification and social analysis

### Risk Management Agent
- Quantitative risk modeling (VaR, max drawdown)
- Kelly Criterion position sizing
- Liquidity and concentration risk assessment
- Portfolio correlation analysis

### Rug Detector Agent
- Real-time rug pull detection
- Pattern recognition (pump schemes, insider trading)
- Social sentiment analysis (bot detection, fake endorsements)
- Whitepaper plagiarism detection

**Auto-Blacklisting**: Tokens with security score <20 are automatically blacklisted.

---

## 🔗 Agent-to-Agent (A2A) Protocol

### Features

1. **Authenticated Messaging** - Signed messages between agents
2. **X402 Micropayments** - Pay-per-query resource access
3. **Multi-Agent Sessions** - Collaborative decision-making
4. **Escrow System** - Conditional payment release

### Agent Registry

All agents register with:
- Public key (for signature verification)
- Capabilities (what resources they provide)
- Pricing model (fixed, tiered, or usage-based)
- Reputation score (adjusted based on performance)

### Example: Request Market Data

```javascript
// Agent A requests data from Agent B
const response = await a2aProtocol.sendMessage(
  'agent-a',
  'agent-b',
  {
    type: 'RESOURCE_REQUEST',
    resourceType: 'real_time_market_data',
    params: { tokenAddress: 'SOL...' }
  },
  {
    requiresPayment: true,
    paymentAmount: 0.002,  // 0.002 X402
    expectResponse: true
  }
);

// Payment settled on Solana in <400ms
```

---

## 💳 HTTP 402 Payment Gateway

### Payment Required Status

Protected endpoints return **HTTP 402** with payment instructions:

```json
{
  "error": "Payment Required",
  "payment": {
    "amount": 0.01,
    "currency": "X402",
    "token": "6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump",
    "recipient": "Gateway1111...",
    "solana_pay": "solana:Gateway1111...?amount=0.01&spl-token=6H8u...",
    "instructions": {
      "step1": "Transfer 0.01 X402 to gateway",
      "step2": "Include challengeId in memo",
      "step3": "Retry with transaction signature in X-Payment-Signature header"
    }
  }
}
```

### Solana Pay Integration

```javascript
// One-click payment via Solana Pay
const paymentURL = gateway.generateSolanaPayURL(
  recipientAddress,
  amount,
  challengeId
);

// solana:Gateway111...?amount=0.01&spl-token=6H8u...&reference=challenge_abc123
```

### Session-Based Access

Purchase credits in bulk for multiple requests:

```bash
# Buy 100 credits (100 X402)
POST /api/payment/session/purchase
X-Payment-Signature: <tx_signature>

# Use session for subsequent requests
GET /api/council/analyze
X-Session-ID: session_123...
```

---

## 🏛️ Futarchy Governance

**"Vote values, but bet beliefs"** - Robin Hanson

### How It Works

1. **Create Proposal**
   ```javascript
   const proposal = await futarchy.createProposal({
     title: "Increase Max Position Size to 12%",
     action: "adjust_position_sizing",
     params: { maxPositionSize: 12, kellyMultiplier: 0.5 },
     stake: 1000  // 1000 X402 <!-- pragma: allowlist secret -->
   });
   ```

2. **Prediction Markets Created**
   - **IF ADOPTED**: Will AUM improve by 10%+?
   - **IF REJECTED**: Will AUM improve by 10%+?

3. **Market Participants Bet**
   ```javascript
   await futarchy.placeBet({
     marketId: "prop_123_adopt_total_aum",
     outcome: "yes",
     amount: 50  // 50 X402
   });
   ```

4. **Decision Based on Market Prices**
   - Compare expected value: ADOPT vs REJECT
   - Requires 60%+ confidence to pass
   - Automatic execution if adopted

### Optimization Metrics

Proposals are evaluated across multiple dimensions:
- Total AUM (Assets Under Management)
- Sharpe Ratio (risk-adjusted returns)
- Max Drawdown (risk management)
- Win Rate (success percentage)
- Agent Efficiency (cost per decision)

---

## ⚙️ Solana Anchor Settlement Program

### On-Chain Escrow

**Program ID**: `5Mi7LFxXL9FasntJNPvxD1KyN2UTbKsPw9CddWyFAmeT` (local/devnet placeholder; override with `X402_SETTLEMENT_PROGRAM_ID`)

#### Create Escrow

```rust
pub fn create_escrow(
    ctx: Context<CreateEscrow>,
    amount: u64,
    recipient: Pubkey,
    conditions: Vec<u8>,
) -> Result<()>
```

#### Release Escrow

```rust
pub fn release_escrow(
    ctx: Context<ReleaseEscrow>,
    proof: Vec<u8>
) -> Result<()>
```

**Features**:
- Cryptographic proof verification
- 1% protocol fee (100 basis points)
- 24-hour cancellation delay
- Multi-sig support

### Payment Analytics

All agent-to-agent payments recorded on-chain:

```rust
pub struct PaymentRecord {
    pub from_agent: Pubkey,
    pub to_agent: Pubkey,
    pub amount: u64,
    pub resource_type: String,
    pub timestamp: i64,
}
```

---

## 📊 Dashboard & Frontend

### Features

1. **Real-Time Updates** - WebSocket connection for live data
2. **Wallet Integration** - Phantom wallet connect
3. **Council Visualization** - See agent votes and reasoning
4. **Governance Interface** - View and bet on proposals
5. **Portfolio Metrics** - AUM, Sharpe, win rate, drawdown

### Embedded Video

Cloudflare Stream video embedded in dashboard:

```html
<iframe
  src="https://customer-oh7hxjdpro3mt496.cloudflarestream.com/c53393c9e3bfe21850ba597311162bca/iframe"
  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
  allowfullscreen="true"
></iframe>
```

### Access Dashboard

```bash
# Start server
npm start

# Open browser
http://localhost:3000 <!-- pragma: allowlist secret -->
```

---

## 🚀 Quick Start

### 1. Environment Setup

```bash
# Copy environment template
cp .env.example .env

# Configure Google Cloud
GOOGLE_CLOUD_PROJECT=x402-solana-fund
VERTEX_AI_LOCATION=us-central1

# Add Solana keys
HELIUS_RPC_URL=https://mainnet.helius-rpc.com/?api-key=...
X402_TOKEN_MINT=6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump

# Agent wallets (generate 4 keypairs)
BUFFETT_WALLET=BuFFett111...
LYNCH_WALLET=Lynch111...
DRUCK_WALLET=Druck111...
MUNGER_WALLET=Munger111...
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Deploy Anchor Program (Optional)

```bash
# Build program
anchor build

# Deploy to devnet
anchor deploy --provider.cluster devnet

# Or use existing program
# 5Mi7LFxXL9FasntJNPvxD1KyN2UTbKsPw9CddWyFAmeT
```

### 4. Start Server

```bash
npm start
```

### 5. Test Investment Analysis

```bash
# Login with wallet
curl -X POST http://localhost:3000/auth/login \ <!-- pragma: allowlist secret -->
  -H "Content-Type: application/json" \
  -d '{
    "walletAddress": "YOUR_WALLET",
    "signature": "...",
    "nonce": "..."
  }'

# Analyze investment
curl -X POST http://localhost:3000/api/council/analyze \ <!-- pragma: allowlist secret -->
  -H "Content-Type: application/json" \
  -H "X-Session-Token: YOUR_SESSION_TOKEN" \
  -d '{
    "tokenAddress": "So11111111111111111111111111111111111111112",
    "tokenSymbol": "SOL",
    "tokenName": "Solana",
    "currentPrice": 150,
    "marketCap": 70000000000,
    "volume24h": 2500000000, <!-- pragma: allowlist secret -->
    "holderCount": 2000000,
    "category": "Layer 1"
  }'
```

### 6. Response Example

```json
{
  "tokenSymbol": "SOL",
  "consensus": {
    "score": 88,
    "confidence": 85,
    "agreement": "HIGH",
    "risk": 25,
    "topStrengths": [
      "Strong network effects",
      "Proven scalability",
      "Growing DeFi ecosystem"
    ]
  },
  "analyses": {
    "buffett": {
      "score": 82,
      "recommendation": "BUY",
      "reasoning": "Solana has a clear economic moat..."
    },
    "lynch": {
      "score": 92,
      "recommendation": "STRONG_BUY",
      "reasoning": "10x potential in emerging markets..."
    },
    "druckenmiller": {
      "score": 90,
      "recommendation": "STRONG_BUY",
      "reasoning": "Macro tailwinds from institutional adoption..."
    },
    "munger": {
      "score": 78,
      "recommendation": "BUY",
      "reasoning": "Risk is manageable given network security..."
    }
  },
  "recommendation": "STRONG_BUY",
  "positionSize": 8.5
}
```

---

## 📡 API Endpoints

### Investment Council

- `POST /api/council/analyze` - Analyze investment opportunity
- `GET /api/council/history?limit=10` - Get decision history
- `GET /api/council/performance` - Get agent performance metrics

### A2A Protocol

- `POST /api/a2a/register` - Register agent
- `POST /api/a2a/message` - Send agent message with payment
- `POST /api/a2a/session` - Create multi-agent session
- `GET /api/a2a/stats` - Get network statistics
- `GET /api/a2a/agents` - Get agent registry

### Security

- `POST /api/security/analyze` - Full security analysis
- `GET /api/security/blacklist/:address` - Check blacklist
- `GET /api/security/incidents` - Get security incidents

### Governance

- `POST /api/governance/proposal` - Create proposal
- `POST /api/governance/bet` - Bet on prediction market
- `POST /api/governance/resolve/:proposalId` - Resolve proposal
- `GET /api/governance/proposals` - Get active proposals
- `GET /api/governance/proposal/:proposalId` - Get proposal details
- `GET /api/governance/stats` - Get governance stats

### Payment Gateway

- `GET /api/payment/pricing` - Get pricing info
- `POST /api/payment/session/purchase` - Buy credit session
- `GET /api/payment/session/:sessionId` - Check session
- `POST /api/payment/verify` - Verify payment
- `GET /api/payment/stats` - Get payment stats

---

## 🎯 Use Cases

### 1. Autonomous DAO Investment Fund

```javascript
// DAO creates proposal to invest in new protocol
const proposal = await futarchy.createProposal({
  title: "Allocate 10% to Jupiter Protocol",
  action: "allocate_budget",
  params: { category: "JUP", amount: 240000, duration: 2592000000 },
  stake: 5000
});

// Markets predict outcome
// If ADOPT EV > REJECT EV → Execute automatically
```

### 2. Agent Hedge Fund

```javascript
// Trading agent requests alpha from research agents
const alpha = await a2aProtocol.requestResource(
  'trading-agent',
  'research-agent',
  'alpha_signal',
  { tokenAddress: 'SOL...', timeframe: '1h' }
);

// Pays 0.01 X402 via on-chain settlement
```

### 3. Security-First DeFi

```javascript
// Before any trade, run security gauntlet
const security = await securityAgents.analyzeToken(tokenAddress);

if (security.securityScore < 50) {
  return "BLOCKED: Security threats detected";
}

// Proceed only if safe
```

---

## 🔮 Future Roadmap

1. **MEV Protection** - Jito bundle integration
2. **Multi-Chain** - Expand to Ethereum L2s
3. **AI Training** - Fine-tune agents on historical performance
4. **Social Trading** - Follow top-performing agents
5. **Automated Rebalancing** - Daily portfolio optimization
6. **Flash Loan Strategies** - Capital-efficient arbitrage

---

## 🛠️ Technical Architecture

### Stack

- **Backend**: Node.js, Express
- **AI**: Google Vertex AI (Gemini 2.0), OpenRouter, Cloudflare Workers AI
- **Blockchain**: Solana (Anchor framework)
- **Database**: In-memory (production: PostgreSQL + Redis)
- **Frontend**: Vanilla JS, HTML5, CSS3
- **Payments**: Solana Pay, X402 SPL token

### Performance

- **Agent Decision Time**: 2-5 seconds (4 parallel API calls to Gemini)
- **Payment Settlement**: <400ms (Solana confirmation)
- **Consensus Calculation**: <100ms (weighted average)
- **Security Scan**: 5-10 seconds (3 parallel agent scans)

### Scalability

- **Horizontal**: Add more agents to council (auto-weighted)
- **Vertical**: Upgrade to Gemini 2.0 Pro for deeper analysis
- **Caching**: Redis for market data, agent responses
- **Queue**: Bull for async job processing

---

## 📄 License

MIT License - See LICENSE file

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open Pull Request

---

## 📞 Support

- **Documentation**: https://docs.x402.fund
- **Discord**: https://discord.gg/x402
- **Twitter**: https://twitter.com/x402fund
- **Email**: support@x402.fund

---

**Built with ❤️ by the X402 team**

*Powered by Google Vertex AI, Solana, and the X402 Protocol*
