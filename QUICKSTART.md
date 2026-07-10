# X402 Agent - Quick Start Guide 🚀

Get the X402 Solana Agent running in 5 minutes!

## Prerequisites

- Node.js 16+ installed
- At least **one** AI provider API key
- A Solana wallet address

## Step 1: Install Dependencies

```bash
npm install
```

## Step 2: Configure Environment

Copy the example environment file:

```bash
cp .env.example .env
```

## Step 3: Add Your API Keys

Edit `.env` and add at minimum:

```bash
# Choose ONE or more AI providers:

# Option 1: Google Gemini (RECOMMENDED - Free tier available)
GOOGLE_API_KEY=your_gemini_api_key
# Get it: https://ai.google.dev/gemini-api/docs/api-key

# Option 2: OpenAI
OPENAI_API_KEY=your_openai_key
# Get it: https://platform.openai.com/api-keys

# Option 3: XAI Grok
XAI_API_KEY=your_xai_key
# Get it: https://x.ai

# Solana RPC (REQUIRED)
HELIUS_RPC_URL=https://mainnet.helius-rpc.com/?api-key=YOUR_HELIUS_API_KEY
HELIUS_API_KEY=your_helius_key
# Get it: https://helius.dev

# X402 Agent Wallet
X402_AGENT_WALLET=your_solana_wallet_address
```

## Step 4: Start the Agent

```bash
npm start
```

You should see the X402 Agent startup banner with active AI providers listed.

## Step 5: Test the Agent

### Health Check
```bash
curl http://localhost:3000/health
```

### Get X402 Token Info
```bash
curl http://localhost:3000/x402/info
```

## Next Steps

- Read the full `README.md`
- Review `UNIFIED_AGENT_SUMMARY.md` for architecture details
- Explore the API endpoints

**X402 Solana Agent - From my heart to you** ❤️
