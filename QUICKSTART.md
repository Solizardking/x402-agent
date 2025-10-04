# X402 Solana Agent - Quick Start Guide 🚀

Get your X402 Agent system up and running in minutes!

## Prerequisites

- Node.js v16 or higher
- A Solana wallet with X402 tokens
- API keys (get them from the respective platforms)

## Step 1: Installation

```bash
# Clone or navigate to the project directory
cd X402Agent

# Install dependencies (already done)
npm install
```

## Step 2: Configure Environment

Your [.env](.env) file should already be configured with:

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
GOOGLE_API_KEY=your_key (optional)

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

## Step 3: Start the Server

### Production Mode
```bash
npm start
```

### Development Mode (with auto-reload)
```bash
npm run dev
```

You should see:

```
╔═══════════════════════════════════════════╗
║   X402 Solana Agent System - ONLINE      ║
╠═══════════════════════════════════════════╣
║  Server running on port 3000             ║
║  Environment: development                ║
║                                          ║
║  🤖 Agents Active:                       ║
║     - Trading Agent                      ║
║     - Merchant Agent                     ║
║     - Developer Agent                    ║
║     - Shopping Agent                     ║
║                                          ║
║  🔗 Integrations:                        ║
║     - Solana (Helius RPC)                ║
║     - Jupiter DEX                        ║
║     - Birdeye Analytics                  ║
║     - Multi-Model AI (OpenRouter)        ║
║                                          ║
║  💎 X402 Token: 6H8uyJYr...              ║
╚═══════════════════════════════════════════╝
```

## Step 4: Test the API

### Option A: Use the Example Script

```bash
node example-usage.js
```

This will run through all major features.

### Option B: Manual API Testing

#### 1. Generate Auth Challenge
```bash
curl -X POST http://localhost:3000/auth/challenge \
  -H "Content-Type: application/json" \
  -d '{"walletAddress":"YOUR_WALLET_ADDRESS"}'
```

#### 2. Get X402 Token Info (No auth required)
```bash
curl http://localhost:3000/x402/info
```

#### 3. Get X402 Market Stats
```bash
curl http://localhost:3000/x402/market
```

#### 4. Check Solana Balance
```bash
curl http://localhost:3000/solana/balance/YOUR_WALLET_ADDRESS
```

## Step 5: Using the Agents

After authentication, you can use various agents:

### Trading Agent - Market Analysis
```bash
curl -X POST http://localhost:3000/agent/trading/analyze_market \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{"tokenAddress":"6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump"}'
```

### Merchant Agent - Payment Request
```bash
curl -X POST http://localhost:3000/agent/merchant/create_payment_request \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{"amount":100,"currency":"USD","productId":"prod_123","customerId":"cust_456"}'
```

### Developer Agent - Generate Code
```bash
curl -X POST http://localhost:3000/agent/developer/generate_code \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{"language":"rust","description":"Create a simple SPL token transfer","framework":"solana"}'
```

### Shopping Agent - Find Deals
```bash
curl -X POST http://localhost:3000/agent/shopping/find_deals \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{"categories":["electronics"],"budget":500}'
```

## Step 6: Using Agent Council

### Collaborative Task (All Agents)
```bash
curl -X POST http://localhost:3000/agent/collaborate \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{"task":"Analyze X402 token and provide comprehensive investment strategy"}'
```

### Agent Voting
```bash
curl -X POST http://localhost:3000/agent/vote \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{"proposal":"Should we execute a large X402 trade?","params":{"amount":10000}}'
```

## Common Use Cases

### 1. Portfolio Management
```bash
# Get full portfolio
curl http://localhost:3000/portfolio \
  -H "x-session-token: YOUR_SESSION_TOKEN"

# Get analytics
curl http://localhost:3000/portfolio/analytics \
  -H "x-session-token: YOUR_SESSION_TOKEN"

# Get rebalancing suggestions
curl http://localhost:3000/portfolio/rebalance \
  -H "x-session-token: YOUR_SESSION_TOKEN"
```

### 2. Trading Operations
```bash
# Get quote
curl -X POST http://localhost:3000/trade/quote \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "inputToken":"So11111111111111111111111111111111111111112",
    "outputToken":"6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump",
    "amount":1000000000
  }'

# Analyze trade
curl -X POST http://localhost:3000/trade/analyze \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "inputToken":"So11111111111111111111111111111111111111112",
    "outputToken":"6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump",
    "amount":1000000000
  }'
```

### 3. X402 Holder Benefits

Check your tier and benefits:
```bash
curl http://localhost:3000/user/benefits \
  -H "x-session-token: YOUR_SESSION_TOKEN"
```

Your tier is determined by X402 balance:
- 💎 **Diamond** (100,000+ X402): Unlimited access, custom agents
- 🏆 **Platinum** (50,000+ X402): Unlimited access, 10k API calls/day
- 🥇 **Gold** (10,000+ X402): All agents, 5k API calls/day
- 🥈 **Silver** (1,000+ X402): Standard agents, 1k API calls/day
- 🥉 **Bronze** (< 1,000 X402): Basic access, 100 API calls/day

## Troubleshooting

### Server won't start
- Check all API keys are configured in `.env`
- Verify Node.js version: `node --version` (should be v16+)
- Check port 3000 is available: `lsof -i :3000`

### Authentication fails
- Ensure your wallet has X402 tokens
- Check wallet address is correct
- Verify signature is valid

### Agent tasks timeout
- Some AI models may take longer to respond
- Check API key limits haven't been exceeded
- Try using a simpler task first

### Can't connect to Solana
- Verify Helius RPC URL is correct
- Check API key is active
- Test connection: `curl YOUR_HELIUS_RPC_URL`

## Next Steps

1. **Explore the API**: Check out [README.md](README.md) for full API documentation
2. **Build Your DApp**: Integrate X402 agents into your application
3. **Join the Community**: Connect with other X402 developers
4. **Contribute**: Help improve the X402 ecosystem

## Support

- Documentation: [README.md](README.md)
- Example Code: [example-usage.js](example-usage.js)
- Issues: GitHub Issues (coming soon)
- Community: Discord/Telegram (coming soon)

---

**From my heart to you - X402 Solana Agent System** ❤️

*X-4-0-2, making dreams come true!* 🚀
