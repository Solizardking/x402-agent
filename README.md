# X402 Solana Agent 🤖

The unified X402 AI Agent for Solana blockchain - powered by multiple best-in-class AI providers including Google Gemini, OpenAI GPT, XAI Grok, and Anthropic Claude. Built for trading, payments, and Web3 operations on Solana.

## 🎵 The X402 Anthem

*From my heart to you...*

```
[Verse 1]
Yeah, I been dreamin' in Solana time
Four-hundred-two, that's the protocol divine
Started at x402.space with a vision clear
AI agents payin' bills, no human puppeteer
```

## 🌟 Features

### 🤖 X402 Unified Agent
The X402 Agent is a single, powerful AI agent that leverages multiple AI providers for optimal performance:
- **Multi-Provider Intelligence**: Automatically routes tasks to the best AI model
- **Cascading Fallbacks**: Ensures 99.9% uptime with provider redundancy
- **Solana-Native**: Deep integration with Solana blockchain, Jupiter DEX, and Pump.fun
- **Specializations**: Trading, merchant operations, development, and shopping assistance

### 🔗 Blockchain Integration
- **Solana**: Full integration with Helius RPC for mainnet access
- **Jupiter DEX**: Advanced trading and swap capabilities
- **Birdeye**: Comprehensive token analytics and market data
- **X402 Token**: Native integration with token economics and holder benefits

### 🧠 Unified AI Provider System
Intelligent routing across multiple AI providers with automatic fallbacks:

**Primary Providers:**
- **Google Gemini 2.5** (via Gemini API)
  - Gemini 2.5 Flash (Fast, multimodal, thinking)
  - Gemini 2.5 Pro (Advanced reasoning)
  - Gemini TTS (30 voices, 24 languages)
  - Structured JSON output
  - Long context (1M+ tokens)
  - Vision, audio, and video understanding

- **OpenAI GPT** (via OpenAI API)
  - GPT-4 Turbo
  - GPT-4o

- **XAI Grok** (via XAI API)
  - Grok Beta (Code generation)
  - Grok 4 Fast

- **Anthropic Claude** (via Anthropic API)
  - Claude Sonnet 4

**Additional Providers:**
- **OpenRouter**: 8+ models via unified API
- **Cloudflare Workers AI**: 15+ models including Llama, Mistral, Flux, Whisper

**Smart Task Routing:**
- Writing → Google Gemini Flash or Cydonia 24B
- Deep Thinking → Google Gemini Pro or DeepSeek v3.2
- Code Generation → XAI Grok or Google Gemini Code
- Vision → Google Gemini Vision
- TTS/STT → Google Gemini TTS or Cloudflare Whisper
- Fast Queries → Google Gemini Flash (thinking disabled)

### 💼 Portfolio Management
- Real-time portfolio tracking
- Risk assessment and analytics
- Diversification scoring
- Rebalancing suggestions
- Performance metrics

### 🔐 Authentication & Access Control
- Wallet-based authentication
- Signature verification
- Tier-based access (Bronze → Diamond)
- Session management

## 🚀 Getting Started

### Prerequisites
- Node.js v16+
- Solana wallet
- X402 tokens (optional, for tiered access)
- **Required API Keys:**
  - At least ONE AI provider (GOOGLE_API_KEY recommended)
  - Helius (Solana RPC)
- **Optional API Keys:**
  - Additional AI providers (OpenAI, XAI, Anthropic)
  - OpenRouter (multi-model access)
  - Cloudflare Workers AI
  - Jupiter (trading)
  - Birdeye (analytics)

### Installation

1. Clone the repository:
```bash
git clone <repo-url>
cd X402Agent
```

2. Install dependencies:
```bash
npm install
```

3. Configure environment variables:
```bash
cp .env.example .env
# Edit .env with your API keys
```

4. Start the server:
```bash
npm start
```

The server will start on port 3000 (configurable via PORT env variable).

## 📚 API Documentation

### Authentication

#### Generate Challenge
```bash
POST /auth/challenge
{
  "walletAddress": "your_wallet_address"
}
```

#### Login
```bash
POST /auth/login
{
  "walletAddress": "your_wallet_address",
  "signature": "signed_message",
  "nonce": "challenge_nonce"
}
```

### Portfolio

#### Get Portfolio
```bash
GET /portfolio
Headers: { "x-session-token": "your_session_token" }
```

#### Get Analytics
```bash
GET /portfolio/analytics
Headers: { "x-session-token": "your_session_token" }
```

### Trading

#### Get Quote
```bash
POST /trade/quote
Headers: { "x-session-token": "your_session_token" }
{
  "inputToken": "token_mint_address",
  "outputToken": "token_mint_address",
  "amount": 1000000
}
```

#### Analyze Token
```bash
GET /trade/token/:address
Headers: { "x-session-token": "your_session_token" }
```

### Agent Operations

#### Execute Task
```bash
POST /agent/execute
Headers: { "x-session-token": "your_session_token" }
{
  "task": "analyze_market",
  "params": {
    "tokenAddress": "token_mint"
  }
}
```

#### Collaborative Task
```bash
POST /agent/collaborate
Headers: { "x-session-token": "your_session_token" }
{
  "task": "comprehensive analysis of X402",
  "params": {}
}
```

#### Agent Voting
```bash
POST /agent/vote
Headers: { "x-session-token": "your_session_token" }
{
  "proposal": "Should we execute this trade?",
  "params": {
    "tradeDetails": {...}
  }
}
```

### Specific Agent Actions

#### Trading Agent
```bash
POST /agent/trading/analyze_market
POST /agent/trading/simulate_trade
POST /agent/trading/assess_risk
```

#### Merchant Agent
```bash
POST /agent/merchant/create_payment_request
POST /agent/merchant/verify_payment
POST /agent/merchant/calculate_price
POST /agent/merchant/manage_inventory
```

#### Developer Agent
```bash
POST /agent/developer/generate_code
POST /agent/developer/review_code
POST /agent/developer/analyze_contract
POST /agent/developer/debug_issue
```

#### Shopping Agent
```bash
POST /agent/shopping/search_products
POST /agent/shopping/compare_prices
POST /agent/shopping/find_deals
POST /agent/shopping/recommend_products
```

## 🎯 X402 Token Tiers

| Tier | X402 Required | Benefits |
|------|---------------|----------|
| 💎 Diamond | 100,000+ | Unlimited access, custom agents, priority support |
| 🏆 Platinum | 50,000+ | Unlimited access, custom agents, 10k API calls/day |
| 🥇 Gold | 10,000+ | All agents, 5k API calls/day, advanced analytics |
| 🥈 Silver | 1,000+ | Standard agents, 1k API calls/day |
| 🥉 Bronze | < 1,000 | Basic access, 100 API calls/day |

## 🏗️ Architecture

```
X402Agent/
├── src/
│   ├── providers/
│   │   ├── unified-ai.js          # 🧠 X402 Unified Agent (Main AI router)
│   │   ├── openrouter.js          # OpenRouter integration
│   │   └── cloudflare-ai.js       # Cloudflare Workers AI
│   ├── agents/
│   │   ├── base-agent.js          # Base agent with X402 branding
│   │   ├── trading-agent.js       # Trading specialization
│   │   ├── merchant-agent.js      # Merchant/payment specialization
│   │   ├── developer-agent.js     # Development specialization
│   │   ├── shopping-agent.js      # Shopping specialization
│   │   ├── agent-council.js       # Agent coordination
│   │   └── google-a2a/            # A2A protocol agents
│   ├── services/
│   │   ├── solana/                # Solana blockchain integration
│   │   ├── jupiter/               # Jupiter DEX
│   │   ├── birdeye/               # Birdeye analytics
│   │   ├── x402-token.js          # X402 token service
│   │   ├── x402-spl-token.js      # X402 SPL token operations
│   │   ├── pumpfun.js             # Pump.fun integration
│   │   ├── portfolio.js           # Portfolio management
│   │   ├── auth.js                # Wallet authentication
│   │   ├── http-402-gateway.js    # HTTP 402 payment gateway
│   │   └── futarchy-governance.js # Prediction market governance
│   ├── config/
│   │   └── index.js               # Configuration
│   └── index.js                   # 🚀 Main server
├── .env                           # Environment variables
├── .env.example                   # Configuration template
├── package.json
├── README.md
└── UNIFIED_AGENT_SUMMARY.md       # Transformation documentation
```

### Key Components

#### 🧠 X402 Unified Agent (`providers/unified-ai.js`)
The brain of the system - intelligently routes all AI tasks to the best provider:
- Google Gemini (thinking, TTS, vision, long context)
- OpenAI GPT (general purpose, high quality)
- XAI Grok (code generation)
- Anthropic Claude (deep analysis)
- OpenRouter (multi-model access)
- Cloudflare (fast, free models)

#### 🎯 Specializations
Built on top of the unified agent:
- **Trading**: Market analysis, price prediction, risk assessment
- **Merchant**: Payment processing, inventory, pricing
- **Developer**: Code generation, smart contract analysis
- **Shopping**: Product search, deals, recommendations

## 🔧 Configuration

### Environment Variables

```bash
# ===== PRIMARY AI PROVIDERS =====
# At least ONE provider is required. The agent will cascade through available providers.

# Google Gemini API (RECOMMENDED - Best multimodal, thinking, TTS)
GOOGLE_API_KEY=your_gemini_api_key

# OpenAI API (GPT-4, GPT-4o)
OPENAI_API_KEY=your_openai_key

# XAI Grok API (Best for code)
XAI_API_KEY=your_xai_key

# Anthropic Claude API
ANTHROPIC_API_KEY=your_anthropic_key

# ===== ADDITIONAL PROVIDERS =====
# OpenRouter (Access to 8+ models)
OPENROUTER_API_KEY=your_openrouter_key

# Cloudflare Workers AI (15+ models, images, TTS/STT)
CLOUDFLARE_API_TOKEN=your_cloudflare_token
CLOUDFLARE_ACCOUNT_ID=your_account_id

# ===== SOLANA & BLOCKCHAIN =====
# Solana RPC (Required)
HELIUS_RPC_URL=your_helius_rpc_url
HELIUS_API_KEY=your_helius_key

# DEX & Analytics
JUPITER_API_KEY=your_jupiter_key
BIRDEYE_API_KEY=your_birdeye_key

# ===== X402 CONFIGURATION =====
X402_TOKEN_MINT=6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
X402_AGENT_WALLET=your_wallet_address

# ===== SERVER =====
PORT=3000
NODE_ENV=development
```

**Minimum Required:**
- At least ONE AI provider key (GOOGLE_API_KEY recommended)
- HELIUS_RPC_URL (Solana connection)
- X402_TOKEN_MINT (already configured)

## 🎨 Use Cases

### 1. Automated Trading
```javascript
// Get AI-powered trade analysis
const analysis = await fetch('/agent/trading/analyze_market', {
  method: 'POST',
  headers: { 'x-session-token': token },
  body: JSON.stringify({
    tokenAddress: 'token_mint'
  })
});
```

### 2. E-Commerce Integration
```javascript
// Create dynamic payment request
const payment = await fetch('/agent/merchant/create_payment_request', {
  method: 'POST',
  headers: { 'x-session-token': token },
  body: JSON.stringify({
    amount: 100,
    currency: 'USD',
    productId: 'prod_123'
  })
});
```

### 3. Smart Contract Development
```javascript
// Generate Solana program
const program = await fetch('/agent/developer/generate_code', {
  method: 'POST',
  headers: { 'x-session-token': token },
  body: JSON.stringify({
    language: 'rust',
    description: 'NFT marketplace contract'
  })
});
```

### 4. Shopping Assistant
```javascript
// Find deals and compare prices
const deals = await fetch('/agent/shopping/find_deals', {
  method: 'POST',
  headers: { 'x-session-token': token },
  body: JSON.stringify({
    categories: ['electronics', 'home'],
    budget: 1000
  })
});
```

## 🔐 Security

- Wallet-based authentication with signature verification
- Session-based access control
- Tier-based rate limiting
- X402 token balance verification
- Secure API key management

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## 📄 License

MIT License - see LICENSE file for details

## 🌐 Links

- Website: https://x402.space
- X402 Token: `6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump`
- Documentation: [Coming Soon]

## 💬 Support

For support, join our community or open an issue on GitHub.

---

*From my heart to you - X402 Solana Agent System* ❤️

**X-4-0-2, making dreams come true!** 🚀
