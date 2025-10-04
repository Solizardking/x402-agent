# X402 Solana Agent System 🤖

A comprehensive multi-agent AI system powered by X402 token on Solana, integrating multiple AI providers and blockchain services for trading, shopping, merchant operations, and development.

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

### 🤖 Multi-Agent Council
- **Trading Agent**: Market analysis, price prediction, trade execution, risk assessment
- **Merchant Agent**: Payment processing, inventory management, dynamic pricing
- **Developer Agent**: Code generation, smart contract analysis, debugging, documentation
- **Shopping Agent**: Product search, price comparison, deal finding, personalized recommendations

### 🔗 Blockchain Integration
- **Solana**: Full integration with Helius RPC for mainnet access
- **Jupiter DEX**: Advanced trading and swap capabilities
- **Birdeye**: Comprehensive token analytics and market data
- **X402 Token**: Native integration with token economics and holder benefits

### 🧠 AI Providers
Multi-provider AI system with:
- **OpenRouter**: Access to 8+ models including:
  - Cydonia 24B (Writing)
  - DeepSeek v3.2 (Deep Thinking)
  - Gemini 2.5 Flash (Google)
  - Claude Sonnet 4.5 (Anthropic)
  - Grok 4 Fast (xAI)
  - Kimi K2 (Moonshot)
  - Nemotron Nano (NVIDIA)

- **Direct APIs**:
  - OpenAI (GPT models)
  - Anthropic (Claude)
  - xAI (Grok)
  - Google (Gemini)

- **Cloudflare AI Gateway** (15+ models):
  - Llama 3.1 8B, 3.2 1B/3B
  - Mistral 7B
  - Qwen 2.5 7B
  - DeepSeek Coder
  - Stable Diffusion XL
  - Flux Schnell
  - BGE Embeddings
  - Whisper (Speech-to-Text)
  - And more!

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
- X402 tokens for access
- API keys for:
  - OpenRouter
  - Helius (Solana RPC)
  - Jupiter
  - Birdeye
  - OpenAI, Anthropic, xAI, Google (optional)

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
│   ├── agents/
│   │   ├── base-agent.js          # Base agent class
│   │   ├── trading-agent.js       # Trading operations
│   │   ├── merchant-agent.js      # Merchant/payment operations
│   │   ├── developer-agent.js     # Code & development
│   │   ├── shopping-agent.js      # Shopping & deals
│   │   └── agent-council.js       # Multi-agent coordination
│   ├── providers/
│   │   ├── openrouter.js          # OpenRouter integration
│   │   └── unified-ai.js          # Multi-provider AI layer
│   ├── services/
│   │   ├── solana/
│   │   │   └── connection.js      # Solana blockchain
│   │   ├── jupiter/
│   │   │   └── index.js           # Jupiter DEX
│   │   ├── birdeye/
│   │   │   └── index.js           # Birdeye analytics
│   │   ├── x402-token.js          # X402 token service
│   │   ├── portfolio.js           # Portfolio management
│   │   └── auth.js                # Authentication
│   ├── config/
│   │   └── index.js               # Configuration
│   └── index.js                   # Main server
├── .env                           # Environment variables
├── package.json
└── README.md
```

## 🔧 Configuration

### Environment Variables

```bash
# OpenRouter Models
OPENROUTER_API_KEY=your_key
OPENROUTER_WRITING_MODEL=thedrummer/cydonia-24b-v4.1
OPENROUTER_DEEP_MODEL=deepseek/deepseek-v3.2-exp
OPENROUTER_GOOGLE_MODEL=google/gemini-2.5-flash-preview-09-2025
OPENROUTER_CLAUDE_MODEL=anthropic/claude-sonnet-4.5
OPENROUTER_GROKCODE_MODEL=x-ai/grok-4-fast
OPENROUTER_KIMI_MODEL=moonshotai/kimi-k2-0905
OPENROUTER_GROK_MODEL=x-ai/grok-4-fast
OPENROUTER_NVIDIA_MODEL=nvidia/nemotron-nano-9b-v2

# Direct API Keys
OPENAI_API_KEY=your_key
ANTHROPIC_API_KEY=your_key
XAI_API_KEY=your_key
GOOGLE_API_KEY=your_key

# Solana & Services
HELIUS_RPC_URL=your_rpc_url
HELIUS_API_KEY=your_key
JUPITER_API_KEY=your_key
BIRDEYE_API_KEY=your_key

# X402 Token
X402_TOKEN_MINT=6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
X402_AGENT_WALLET=your_wallet

# Server
PORT=3000
NODE_ENV=development
```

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
