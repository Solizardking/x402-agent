# 🚀 X402 SPL Token & Pump.fun Integration

## Overview

The X402 Solana Agent now has **full SPL token integration** and **Pump.fun connectivity** for the X402 token!

**X402 Token Address**: `6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump`
**Pump.fun Page**: https://pump.fun/coin/6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump

---

## 🎯 Features Added

### 1. **SPL Token Integration**
Complete integration with Solana SPL Token standard:
- ✅ Token balance checking
- ✅ Token account management
- ✅ Transfer instructions
- ✅ Holder analytics
- ✅ Supply information
- ✅ Largest holders tracking
- ✅ Transfer history
- ✅ Holder validation & tiers

### 2. **Pump.fun Integration**
Direct integration with Pump.fun platform:
- ✅ Real-time token data
- ✅ Trade history
- ✅ Trending tokens
- ✅ Token search
- ✅ WebSocket live updates
- ✅ Market statistics

---

## 📊 X402 Token Information

### Token Details
```json
{
  "mint": "6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump",
  "symbol": "X402",
  "name": "X402",
  "decimals": 6,
  "supply": "999,960,724 X402",
  "website": "https://x402.space",
  "twitter": "https://x.com/terminagent",
  "pumpFun": "https://pump.fun/coin/6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump"
}
```

### Top Holders
Current distribution shows healthy decentralization:
1. **Rank #1**: 145,171,582 X402 (14.5%)
2. **Rank #2**: 44,053,812 X402 (4.4%)
3. **Rank #3**: 32,350,346 X402 (3.2%)
4. **Rank #4**: 27,800,000 X402 (2.8%)

---

## 🔧 API Endpoints

### X402 SPL Token Endpoints

#### 1. Get Token Metadata
```bash
GET /x402/spl/metadata
```

Returns complete token metadata including supply, holders, and links.

**Example**:
```bash
curl http://localhost:3000/x402/spl/metadata
```

**Response**:
```json
{
  "mint": "6H8uyJYr...",
  "symbol": "X402",
  "supply": 999960724.839973,
  "decimals": 6,
  "largestHolders": [...],
  "links": {
    "pumpFun": "https://pump.fun/coin/...",
    "solscan": "https://solscan.io/token/...",
    "dexscreener": "https://dexscreener.com/solana/...",
    "birdeye": "https://birdeye.so/token/..."
  }
}
```

#### 2. Get X402 Balance
```bash
GET /x402/spl/balance/:address
```

Get X402 balance for any wallet address.

**Example**:
```bash
curl http://localhost:3000/x402/spl/balance/YOUR_WALLET_ADDRESS
```

**Response**:
```json
{
  "address": "YOUR_WALLET_ADDRESS",
  "balance": 1000.5
}
```

#### 3. Get Token Account Info
```bash
GET /x402/spl/account/:address
```

Get detailed token account information.

**Response**:
```json
{
  "address": "token_account_address",
  "mint": "6H8uyJYr...",
  "owner": "wallet_address",
  "amount": 1000500000,
  "uiAmount": 1000.5,
  "decimals": 6,
  "isInitialized": true,
  "isFrozen": false
}
```

#### 4. Get Largest Holders
```bash
GET /x402/spl/holders?limit=20
```

Get top X402 holders.

**Example**:
```bash
curl http://localhost:3000/x402/spl/holders?limit=10
```

**Response**:
```json
{
  "holders": [
    {
      "rank": 1,
      "address": "...",
      "amount": 145171582.21214,
      "uiAmount": 145171582.21214
    },
    ...
  ],
  "count": 10
}
```

#### 5. Get Holder Statistics
```bash
GET /x402/spl/holder/:address
```
**Auth Required**: Yes

Get detailed holder statistics and tier benefits.

**Response**:
```json
{
  "wallet": "address",
  "balance": 50000,
  "tier": "PLATINUM",
  "ownershipPercent": 0.005,
  "benefits": {
    "tier": "PLATINUM",
    "emoji": "🏆",
    "apiCalls": 10000,
    "features": [
      "Unlimited AI agent access",
      "Custom agent creation",
      ...
    ],
    "discounts": {
      "trading": "50% fee reduction",
      "merchant": "3% discount"
    }
  }
}
```

#### 6. Get Transfer History
```bash
GET /x402/spl/transfers/:address?limit=50
```
**Auth Required**: Yes

Get recent X402 transfers for a wallet.

**Response**:
```json
{
  "address": "wallet_address",
  "transfers": [
    {
      "signature": "tx_signature",
      "slot": 12345,
      "timestamp": 1234567890,
      "type": "transfer",
      "from": "source_account",
      "to": "destination_account",
      "amount": 1000000000,
      "uiAmount": 1000
    },
    ...
  ],
  "count": 50
}
```

#### 7. Validate Holder
```bash
GET /x402/spl/validate/:address?minimum=1000
```

Validate if wallet meets minimum X402 holding requirement.

**Response**:
```json
{
  "wallet": "address",
  "balance": 1500,
  "tier": "SILVER",
  "hasAccess": true,
  "minimumRequired": 1000,
  "deficit": 0
}
```

#### 8. Get Supply Info
```bash
GET /x402/spl/supply
```

Get current X402 supply information.

**Response**:
```json
{
  "total": 999960724.839973,
  "decimals": 6,
  "uiAmount": 999960724.839973,
  "uiAmountString": "999960724.839973"
}
```

---

### Pump.fun Endpoints

#### 1. Get X402 from Pump.fun
```bash
GET /pumpfun/x402
```

Get complete X402 data from Pump.fun including recent trades.

**Example**:
```bash
curl http://localhost:3000/pumpfun/x402
```

**Response**:
```json
{
  "url": "https://pump.fun/coin/6H8uyJYr...",
  "token": {
    "mint": "6H8uyJYr...",
    "name": "X402",
    "symbol": "X402",
    "description": "...",
    "image": "https://ipfs.io/ipfs/...",
    "marketCap": 197326,
    "price": 0.000197,
    "volume24h": 12345
  },
  "recentTrades": [...],
  "stats": {
    "totalTrades": 100,
    "buyCount": 60,
    "sellCount": 40,
    "avgBuySize": 0.5,
    "avgSellSize": 0.3
  }
}
```

#### 2. Get Token Data
```bash
GET /pumpfun/token/:mint
```

Get any token's data from Pump.fun.

#### 3. Get Token Trades
```bash
GET /pumpfun/trades/:mint?limit=50
```

Get recent trades for a token.

**Example**:
```bash
curl http://localhost:3000/pumpfun/trades/6H8uyJYr...?limit=20
```

**Response**:
```json
{
  "mint": "6H8uyJYr...",
  "trades": [
    {
      "signature": "...",
      "timestamp": 1234567890,
      "type": "BUY",
      "solAmount": 1.5,
      "tokenAmount": 7500,
      "price": 0.0002,
      "user": "trader_address"
    },
    ...
  ],
  "count": 20
}
```

#### 4. Get Trending Tokens
```bash
GET /pumpfun/trending?limit=10
```

Get trending tokens on Pump.fun.

**Response**:
```json
{
  "trending": [
    {
      "mint": "...",
      "name": "Token Name",
      "symbol": "SYM",
      "marketCap": 500000,
      "price": 0.001
    },
    ...
  ],
  "count": 10
}
```

#### 5. Search Tokens
```bash
GET /pumpfun/search?q=X402&limit=20
```

Search for tokens on Pump.fun.

**Response**:
```json
{
  "query": "X402",
  "results": [...],
  "count": 1
}
```

---

## 💎 X402 Holder Tiers & Benefits

### Tier System

| Tier | Balance Required | Emoji | Benefits |
|------|-----------------|-------|----------|
| **Diamond** | 100,000+ X402 | 💎 | Unlimited access, all features |
| **Platinum** | 50,000+ X402 | 🏆 | 10k API calls/day, custom agents |
| **Gold** | 10,000+ X402 | 🥇 | 5k API calls/day, advanced analytics |
| **Silver** | 1,000+ X402 | 🥈 | 1k API calls/day, standard features |
| **Bronze** | < 1,000 X402 | 🥉 | 100 API calls/day, basic access |

### Benefits Breakdown

#### 💎 Diamond (100,000+ X402)
- **API Calls**: Unlimited
- **Features**:
  - Unlimited AI agent access
  - Custom agent creation
  - Priority support
  - Advanced analytics
  - Trading bot access
  - Early feature access
  - Governance voting rights
- **Discounts**:
  - Trading: 100% fee reduction
  - Merchant: 5% discount
  - Premium: All features included

#### 🏆 Platinum (50,000+ X402)
- **API Calls**: 10,000/day
- **Features**:
  - Unlimited AI agent access
  - Custom agent creation
  - Priority support
  - Advanced analytics
  - Trading bot access
- **Discounts**:
  - Trading: 50% fee reduction
  - Merchant: 3% discount

#### 🥇 Gold (10,000+ X402)
- **API Calls**: 5,000/day
- **Features**:
  - All AI agents
  - Advanced analytics
  - Trading bot access
  - Priority queuing
- **Discounts**:
  - Trading: 25% fee reduction
  - Merchant: 2% discount

#### 🥈 Silver (1,000+ X402)
- **API Calls**: 1,000/day
- **Features**:
  - Standard AI agents
  - Basic analytics
  - Standard support
- **Discounts**:
  - Trading: 10% fee reduction
  - Merchant: 1% discount

#### 🥉 Bronze (< 1,000 X402)
- **API Calls**: 100/day
- **Features**:
  - Basic AI agent access
  - Limited analytics
- **Discounts**:
  - Trading: Standard fees
  - Merchant: No discount

---

## 🔴 Real-Time Features

### WebSocket Live Updates

Monitor X402 token in real-time using Pump.fun WebSocket:

```javascript
const pumpFunService = require('./services/pumpfun');

// Start monitoring X402
const monitor = pumpFunService.monitorX402((trade) => {
  console.log('New trade:', {
    type: trade.type, // BUY or SELL
    solAmount: trade.solAmount,
    tokenAmount: trade.tokenAmount,
    price: trade.price,
    timestamp: trade.timestamp
  });
});

// Stop monitoring
monitor.stop();
```

### Subscribe to Any Token

```javascript
// Connect to WebSocket
pumpFunService.connectWebSocket();

// Subscribe to specific token
pumpFunService.subscribeToToken('TOKEN_MINT_ADDRESS', (trade) => {
  console.log('Trade detected:', trade);
});

// Listen to all trades
pumpFunService.on('trade', (trade) => {
  console.log('Global trade event:', trade);
});
```

---

## 🧮 Usage Examples

### JavaScript/Node.js

```javascript
const x402SPL = require('./services/x402-spl-token');
const pumpFun = require('./services/pumpfun');

// Get balance
const balance = await x402SPL.getBalance('WALLET_ADDRESS');
console.log(`Balance: ${balance} X402`);

// Get metadata
const metadata = await x402SPL.getTokenMetadata();
console.log('Supply:', metadata.supply);
console.log('Top holders:', metadata.largestHolders.length);

// Get holder benefits
const stats = await x402SPL.getHolderStats('WALLET_ADDRESS');
const benefits = x402SPL.getHolderBenefits(stats.balance);
console.log(`Tier: ${benefits.tier} ${benefits.emoji}`);
console.log('Features:', benefits.features);

// Get Pump.fun data
const pumpData = await pumpFun.getX402Page();
console.log('Market Cap:', pumpData.token.marketCap);
console.log('Recent trades:', pumpData.recentTrades.length);

// Get largest holders
const holders = await x402SPL.getLargestHolders(10);
holders.forEach(holder => {
  console.log(`${holder.rank}. ${holder.address}: ${holder.amount} X402`);
});
```

### cURL Examples

```bash
# Check your X402 balance
curl http://localhost:3000/x402/spl/balance/YOUR_WALLET

# Get top holders
curl http://localhost:3000/x402/spl/holders?limit=20

# Get Pump.fun data
curl http://localhost:3000/pumpfun/x402

# Validate minimum holding
curl "http://localhost:3000/x402/spl/validate/YOUR_WALLET?minimum=1000"

# Get transfer history (requires auth)
curl -H "x-session-token: YOUR_TOKEN" \
  "http://localhost:3000/x402/spl/transfers/YOUR_WALLET?limit=50"
```

---

## 🔗 Important Links

### X402 Token
- **Pump.fun**: https://pump.fun/coin/6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
- **Solscan**: https://solscan.io/token/6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
- **Dexscreener**: https://dexscreener.com/solana/6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
- **Birdeye**: https://birdeye.so/token/6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
- **Website**: https://x402.space
- **Twitter**: https://x.com/terminagent

---

## 📈 Use Cases

### 1. Portfolio Tracker
```javascript
// Build X402 portfolio dashboard
const balance = await x402SPL.getBalance(wallet);
const stats = await x402SPL.getHolderStats(wallet);
const transfers = await x402SPL.getTransferHistory(wallet, 100);

// Display portfolio
console.log(`Balance: ${balance} X402`);
console.log(`Tier: ${stats.tier}`);
console.log(`Ownership: ${stats.ownershipPercent.toFixed(4)}%`);
console.log(`Recent transfers: ${transfers.length}`);
```

### 2. Trading Bot
```javascript
// Monitor X402 trades in real-time
pumpFunService.monitorX402((trade) => {
  if (trade.type === 'BUY' && trade.solAmount > 10) {
    console.log('Large buy detected!', trade);
    // Execute trading logic
  }
});
```

### 3. Holder Verification
```javascript
// Verify user has minimum X402
const validation = await x402SPL.validateHolder(wallet, 1000);
if (validation.hasAccess) {
  console.log('Access granted!');
  console.log('Tier:', validation.tier);
} else {
  console.log(`Need ${validation.deficit} more X402`);
}
```

### 4. Analytics Dashboard
```javascript
// Get comprehensive analytics
const [metadata, supply, holders, pumpData] = await Promise.all([
  x402SPL.getTokenMetadata(),
  x402SPL.getSupplyInfo(),
  x402SPL.getLargestHolders(20),
  pumpFun.getX402Page()
]);

// Calculate metrics
const holderConcentration = holders[0].amount / supply.total * 100;
console.log(`Top holder: ${holderConcentration.toFixed(2)}%`);
```

---

## 🚀 What's New

**Total New Endpoints**: 13
- 8 X402 SPL endpoints
- 5 Pump.fun endpoints

**Total Endpoints Now**: 73+

**New Capabilities**:
- ✅ SPL token operations
- ✅ Holder analytics
- ✅ Real-time monitoring
- ✅ Pump.fun integration
- ✅ Transfer tracking
- ✅ Tier-based benefits
- ✅ WebSocket support

---

## 📝 Notes

- X402 uses 6 decimals
- Total supply: ~1 billion X402
- Minimum for benefits: 1,000 X402
- Real-time updates via WebSocket
- Holder tiers auto-calculated
- Transfer history available with auth

---

**From my heart to you - X402 SPL & Pump.fun Integration** 💎❤️

*X-4-0-2, empowering holders on Solana!* 🚀
