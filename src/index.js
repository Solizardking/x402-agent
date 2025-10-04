const express = require('express');
const cors = require('cors');
const config = require('./config');

// Services
const authService = require('./services/auth');
const portfolioService = require('./services/portfolio');
const x402Service = require('./services/x402-token');
const solanaService = require('./services/solana/connection');
const jupiterService = require('./services/jupiter');
const birdeyeService = require('./services/birdeye');

// AI Providers
const cloudflareAI = require('./providers/cloudflare-ai');
const unifiedAI = require('./providers/unified-ai');

// Agents
const agentCouncil = require('./agents/agent-council');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Auth middleware
const requireAuth = (req, res, next) => {
  const sessionToken = req.headers['x-session-token'];

  if (!sessionToken) {
    return res.status(401).json({ error: 'No session token provided' });
  }

  try {
    const session = authService.validateSession(sessionToken);
    req.session = session;
    next();
  } catch (error) {
    return res.status(401).json({ error: error.message });
  }
};

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    version: '1.0.0'
  });
});

// ============ AUTH ROUTES ============

// Generate auth challenge
app.post('/auth/challenge', async (req, res) => {
  try {
    const { walletAddress } = req.body;
    const challenge = authService.generateChallenge(walletAddress);
    res.json(challenge);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Login with signature
app.post('/auth/login', async (req, res) => {
  try {
    const { walletAddress, signature, nonce } = req.body;
    const session = await authService.createSession(walletAddress, signature, nonce);
    res.json(session);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Refresh session
app.post('/auth/refresh', requireAuth, async (req, res) => {
  try {
    const sessionToken = req.headers['x-session-token'];
    const session = await authService.refreshSession(sessionToken);
    res.json(session);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

// Logout
app.post('/auth/logout', requireAuth, (req, res) => {
  const sessionToken = req.headers['x-session-token'];
  const result = authService.logout(sessionToken);
  res.json(result);
});

// ============ PORTFOLIO ROUTES ============

// Get portfolio
app.get('/portfolio', requireAuth, async (req, res) => {
  try {
    const portfolio = await portfolioService.getPortfolio(req.session.walletAddress);
    res.json(portfolio);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get portfolio analytics
app.get('/portfolio/analytics', requireAuth, async (req, res) => {
  try {
    const analytics = await portfolioService.getAnalytics(req.session.walletAddress);
    res.json(analytics);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get rebalancing suggestions
app.get('/portfolio/rebalance', requireAuth, async (req, res) => {
  try {
    const suggestions = await portfolioService.suggestRebalancing(req.session.walletAddress);
    res.json(suggestions);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ X402 TOKEN ROUTES ============

// Get X402 token data
app.get('/x402/info', async (req, res) => {
  try {
    const data = await x402Service.getTokenData();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get X402 market stats
app.get('/x402/market', async (req, res) => {
  try {
    const stats = await x402Service.getMarketStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get X402 performance
app.get('/x402/performance', async (req, res) => {
  try {
    const performance = await x402Service.analyzePerformance();
    res.json(performance);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ TRADING ROUTES ============

// Get quote
app.post('/trade/quote', requireAuth, async (req, res) => {
  try {
    const { inputToken, outputToken, amount } = req.body;
    const quote = await jupiterService.getQuote(inputToken, outputToken, amount);
    res.json(quote);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Analyze trade
app.post('/trade/analyze', requireAuth, async (req, res) => {
  try {
    const { inputToken, outputToken, amount } = req.body;
    const analysis = await jupiterService.analyzeTrade(inputToken, outputToken, amount);
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get token analysis
app.get('/trade/token/:address', requireAuth, async (req, res) => {
  try {
    const analysis = await birdeyeService.analyzeTokenPerformance(req.params.address);
    res.json(analysis);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ AGENT ROUTES ============

// Execute agent task
app.post('/agent/execute', requireAuth, async (req, res) => {
  try {
    const { task, params } = req.body;
    const result = await agentCouncil.routeTask(task, params);
    authService.logActivity(req.headers['x-session-token'], `agent_task:${task}`);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Collaborative task
app.post('/agent/collaborate', requireAuth, async (req, res) => {
  try {
    const { task, params } = req.body;
    const result = await agentCouncil.collaborate(task, params);
    authService.logActivity(req.headers['x-session-token'], `agent_collaborate:${task}`);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Agent voting
app.post('/agent/vote', requireAuth, async (req, res) => {
  try {
    const { proposal, params } = req.body;
    const result = await agentCouncil.vote(proposal, params);
    authService.logActivity(req.headers['x-session-token'], `agent_vote:${proposal}`);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get council status
app.get('/agent/status', requireAuth, async (req, res) => {
  try {
    const status = agentCouncil.getCouncilStatus();
    res.json(status);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Trading agent specific
app.post('/agent/trading/:action', requireAuth, async (req, res) => {
  try {
    const result = await agentCouncil.agents.trading.act(req.params.action, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Merchant agent specific
app.post('/agent/merchant/:action', requireAuth, async (req, res) => {
  try {
    const result = await agentCouncil.agents.merchant.act(req.params.action, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Developer agent specific
app.post('/agent/developer/:action', requireAuth, async (req, res) => {
  try {
    const result = await agentCouncil.agents.developer.act(req.params.action, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Shopping agent specific
app.post('/agent/shopping/:action', requireAuth, async (req, res) => {
  try {
    const result = await agentCouncil.agents.shopping.act(req.params.action, req.body);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ SOLANA ROUTES ============

// Get balance
app.get('/solana/balance/:address', async (req, res) => {
  try {
    const balance = await solanaService.getBalance(req.params.address);
    res.json({ address: req.params.address, balance });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get token accounts
app.get('/solana/tokens/:address', async (req, res) => {
  try {
    const tokens = await solanaService.getTokenAccounts(req.params.address);
    res.json({ address: req.params.address, tokens });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get recent transactions
app.get('/solana/transactions/:address', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    const transactions = await solanaService.getRecentTransactions(req.params.address, limit);
    res.json({ address: req.params.address, transactions });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ USER ROUTES ============

// Get user stats
app.get('/user/stats', requireAuth, (req, res) => {
  try {
    const sessionToken = req.headers['x-session-token'];
    const stats = authService.getUserStats(sessionToken);
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get tier benefits
app.get('/user/benefits', requireAuth, (req, res) => {
  try {
    const benefits = authService.getTierBenefits(req.session.tier);
    res.json({ tier: req.session.tier, benefits });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ============ CLOUDFLARE AI ROUTES ============

// Get available Cloudflare models
app.get('/ai/cloudflare/models', (req, res) => {
  try {
    const models = cloudflareAI.getAvailableModels();
    res.json({ models, count: models.length });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Text generation using Cloudflare
app.post('/ai/cloudflare/generate', requireAuth, async (req, res) => {
  try {
    const { model, prompt, options } = req.body;
    const result = await cloudflareAI.generateCompletion(model || 'llama31_8b', prompt, options);
    authService.logActivity(req.headers['x-session-token'], 'cloudflare_generate');
    res.json({ result, model });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Image generation using Cloudflare
app.post('/ai/cloudflare/image', requireAuth, async (req, res) => {
  try {
    const { prompt, model, options } = req.body;
    const imageBase64 = await cloudflareAI.generateImage(prompt, model || 'flux_schnell', options);
    authService.logActivity(req.headers['x-session-token'], 'cloudflare_image');
    res.json({ image: imageBase64, format: 'base64' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Vision analysis using Cloudflare
app.post('/ai/cloudflare/vision', requireAuth, async (req, res) => {
  try {
    const { imageUrl, prompt, options } = req.body;
    const result = await cloudflareAI.analyzeImage(imageUrl, prompt, options);
    authService.logActivity(req.headers['x-session-token'], 'cloudflare_vision');
    res.json({ result });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Text embeddings using Cloudflare
app.post('/ai/cloudflare/embeddings', requireAuth, async (req, res) => {
  try {
    const { text, model } = req.body;
    const embeddings = await cloudflareAI.generateEmbeddings(text, model);
    res.json({ embeddings });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Translation using Cloudflare
app.post('/ai/cloudflare/translate', requireAuth, async (req, res) => {
  try {
    const { text, sourceLang, targetLang } = req.body;
    const translated = await cloudflareAI.translate(text, sourceLang, targetLang);
    res.json({ translated, sourceLang, targetLang });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Text to speech using Cloudflare
app.post('/ai/cloudflare/tts', requireAuth, async (req, res) => {
  try {
    const { text } = req.body;
    const audioBase64 = await cloudflareAI.textToSpeech(text);
    res.json({ audio: audioBase64, format: 'base64' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Speech to text using Cloudflare
app.post('/ai/cloudflare/stt', requireAuth, async (req, res) => {
  try {
    const { audio } = req.body;
    const text = await cloudflareAI.speechToText(audio);
    res.json({ text });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Unified AI route - automatically selects best model
app.post('/ai/unified/complete', requireAuth, async (req, res) => {
  try {
    const { task, prompt, data } = req.body;
    const result = await unifiedAI.route(task || 'general', { prompt, ...data });
    authService.logActivity(req.headers['x-session-token'], `unified_ai:${task}`);
    res.json({ result, task });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Multi-model consensus
app.post('/ai/unified/consensus', requireAuth, async (req, res) => {
  try {
    const { prompt, models } = req.body;
    const result = await unifiedAI.consensus(prompt, models);
    authService.logActivity(req.headers['x-session-token'], 'unified_consensus');
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start server
const PORT = config.server.port;
app.listen(PORT, () => {
  console.log(`
  ╔═══════════════════════════════════════════╗
  ║   X402 Solana Agent System - ONLINE      ║
  ╠═══════════════════════════════════════════╣
  ║  Server running on port ${PORT}            ║
  ║  Environment: ${config.server.env}          ║
  ║                                           ║
  ║  🤖 Agents Active:                        ║
  ║     - Trading Agent                       ║
  ║     - Merchant Agent                      ║
  ║     - Developer Agent                     ║
  ║     - Shopping Agent                      ║
  ║                                           ║
  ║  🔗 Integrations:                         ║
  ║     - Solana (Helius RPC)                 ║
  ║     - Jupiter DEX                         ║
  ║     - Birdeye Analytics                   ║
  ║     - Multi-Model AI (OpenRouter)         ║
  ║                                           ║
  ║  💎 X402 Token: ${config.x402.tokenMint.substring(0, 8)}...        ║
  ╚═══════════════════════════════════════════╝
  `);
});

module.exports = app;
