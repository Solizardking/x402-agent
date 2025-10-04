const axios = require('axios');
const config = require('../../config');

class BirdeyeService {
  constructor() {
    this.apiUrl = config.birdeye.apiUrl;
    this.apiKey = config.birdeye.apiKey;
    this.headers = {
      'accept': 'application/json',
      'x-chain': 'solana',
      'X-API-KEY': this.apiKey
    };
  }

  /**
   * Get token overview
   */
  async getTokenOverview(tokenAddress) {
    try {
      const response = await axios.get(
        `${this.apiUrl}/defi/v3/token/meta-data/single`,
        {
          params: { address: tokenAddress },
          headers: this.headers
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Birdeye token overview error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get token market data
   */
  async getTokenMarketData(tokenAddress) {
    try {
      const response = await axios.get(
        `${this.apiUrl}/defi/v3/token/market-data`,
        {
          params: { address: tokenAddress },
          headers: this.headers
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Birdeye market data error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get X402 token info
   */
  async getX402TokenInfo() {
    return this.getTokenOverview(config.x402.tokenMint);
  }

  /**
   * Get X402 market data
   */
  async getX402MarketData() {
    return this.getTokenMarketData(config.x402.tokenMint);
  }

  /**
   * Get token creation info
   */
  async getTokenCreationInfo(tokenAddress) {
    try {
      const response = await axios.get(
        `${this.apiUrl}/defi/token_creation_info`,
        {
          params: { address: tokenAddress },
          headers: this.headers
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Birdeye creation info error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get trending tokens
   */
  async getTrendingTokens(sortBy = 'rank', sortType = 'asc', limit = 20) {
    try {
      const response = await axios.get(
        `${this.apiUrl}/defi/token_trending`,
        {
          params: {
            sort_by: sortBy,
            sort_type: sortType,
            offset: 0,
            limit
          },
          headers: this.headers
        }
      );

      return response.data.data.tokens;
    } catch (error) {
      console.error('Birdeye trending tokens error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get meme token details
   */
  async getMemeTokenDetail(tokenAddress) {
    try {
      const response = await axios.get(
        `${this.apiUrl}/defi/v3/token/meme/detail/single`,
        {
          params: { address: tokenAddress },
          headers: this.headers
        }
      );

      return response.data.data;
    } catch (error) {
      console.error('Birdeye meme token error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get X402 as meme token (if applicable)
   */
  async getX402AsMemeToken() {
    try {
      return await this.getMemeTokenDetail(config.x402.tokenMint);
    } catch (error) {
      console.log('X402 is not classified as a meme token or error occurred');
      return null;
    }
  }

  /**
   * Get comprehensive X402 analytics
   */
  async getX402Analytics() {
    try {
      const [marketData, tokenInfo, creationInfo, memeData] = await Promise.allSettled([
        this.getX402MarketData(),
        this.getX402TokenInfo(),
        this.getTokenCreationInfo(config.x402.tokenMint),
        this.getX402AsMemeToken()
      ]);

      return {
        marketData: marketData.status === 'fulfilled' ? marketData.value : null,
        tokenInfo: tokenInfo.status === 'fulfilled' ? tokenInfo.value : null,
        creationInfo: creationInfo.status === 'fulfilled' ? creationInfo.value : null,
        memeData: memeData.status === 'fulfilled' ? memeData.value : null,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('X402 analytics error:', error);
      throw error;
    }
  }

  /**
   * Analyze token performance
   */
  async analyzeTokenPerformance(tokenAddress) {
    try {
      const marketData = await this.getTokenMarketData(tokenAddress);

      // Calculate performance metrics
      const performance = {
        address: tokenAddress,
        price: marketData.price,
        liquidity: marketData.liquidity,
        marketCap: marketData.market_cap,
        fdv: marketData.fdv,
        volume24h: marketData.volume_24h || 0,
        priceChange24h: marketData.price_change_24h_percent || 0,
        liquidityScore: this.calculateLiquidityScore(marketData.liquidity, marketData.market_cap),
        riskLevel: this.assessRiskLevel(marketData),
        recommendation: this.generateRecommendation(marketData)
      };

      return performance;
    } catch (error) {
      console.error('Token performance analysis error:', error);
      throw error;
    }
  }

  /**
   * Calculate liquidity score (0-100)
   */
  calculateLiquidityScore(liquidity, marketCap) {
    if (!liquidity || !marketCap) return 0;

    const ratio = liquidity / marketCap;

    if (ratio >= 0.2) return 100; // Excellent liquidity
    if (ratio >= 0.1) return 80;  // Good liquidity
    if (ratio >= 0.05) return 60; // Fair liquidity
    if (ratio >= 0.02) return 40; // Low liquidity
    return 20; // Very low liquidity
  }

  /**
   * Assess risk level
   */
  assessRiskLevel(marketData) {
    const liquidityScore = this.calculateLiquidityScore(marketData.liquidity, marketData.market_cap);

    if (liquidityScore >= 80 && marketData.market_cap > 1000000) {
      return 'LOW';
    } else if (liquidityScore >= 60 && marketData.market_cap > 500000) {
      return 'MEDIUM';
    } else if (liquidityScore >= 40) {
      return 'HIGH';
    } else {
      return 'VERY_HIGH';
    }
  }

  /**
   * Generate investment recommendation
   */
  generateRecommendation(marketData) {
    const liquidityScore = this.calculateLiquidityScore(marketData.liquidity, marketData.market_cap);
    const riskLevel = this.assessRiskLevel(marketData);

    if (riskLevel === 'LOW' && liquidityScore >= 80) {
      return {
        action: 'BUY',
        confidence: 'HIGH',
        reasons: ['Strong liquidity', 'Established market cap', 'Low risk profile']
      };
    } else if (riskLevel === 'MEDIUM' && liquidityScore >= 60) {
      return {
        action: 'HOLD',
        confidence: 'MEDIUM',
        reasons: ['Moderate liquidity', 'Growing market cap', 'Medium risk profile']
      };
    } else if (riskLevel === 'HIGH' || liquidityScore < 40) {
      return {
        action: 'AVOID',
        confidence: 'HIGH',
        reasons: ['Low liquidity', 'High risk profile', 'Potential for manipulation']
      };
    } else {
      return {
        action: 'RESEARCH',
        confidence: 'LOW',
        reasons: ['Insufficient data', 'Unclear market conditions']
      };
    }
  }

  /**
   * Compare tokens
   */
  async compareTokens(tokenAddresses) {
    try {
      const analyses = await Promise.all(
        tokenAddresses.map(addr => this.analyzeTokenPerformance(addr))
      );

      return {
        tokens: analyses,
        bestPerformer: analyses.reduce((best, current) =>
          current.liquidityScore > best.liquidityScore ? current : best
        ),
        comparison: this.generateComparison(analyses)
      };
    } catch (error) {
      console.error('Token comparison error:', error);
      throw error;
    }
  }

  /**
   * Generate comparison insights
   */
  generateComparison(analyses) {
    const avgLiquidity = analyses.reduce((sum, a) => sum + a.liquidityScore, 0) / analyses.length;
    const avgMarketCap = analyses.reduce((sum, a) => sum + (a.marketCap || 0), 0) / analyses.length;

    return {
      averageLiquidityScore: avgLiquidity,
      averageMarketCap: avgMarketCap,
      totalTokens: analyses.length,
      lowRiskCount: analyses.filter(a => a.riskLevel === 'LOW').length,
      highRiskCount: analyses.filter(a => a.riskLevel === 'HIGH' || a.riskLevel === 'VERY_HIGH').length
    };
  }

  // ==================== PRICE APIs ====================

  /**
   * Get single token price
   */
  async getPrice(address, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/price`, {
        params: {
          address,
          check_liquidity: options.checkLiquidity,
          include_liquidity: options.includeLiquidity !== false,
          ui_amount_mode: options.uiAmountMode || 'raw'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye price error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get multiple token prices (GET)
   */
  async getMultiplePrices(addresses, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/multi_price`, {
        params: {
          list_address: Array.isArray(addresses) ? addresses.join(',') : addresses,
          check_liquidity: options.checkLiquidity,
          include_liquidity: options.includeLiquidity !== false,
          ui_amount_mode: options.uiAmountMode || 'raw'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye multiple prices error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get multiple token prices (POST)
   */
  async getMultiplePricesPost(addresses, options = {}) {
    try {
      const response = await axios.post(
        `${this.apiUrl}/defi/multi_price`,
        {
          list_address: Array.isArray(addresses) ? addresses.join(',') : addresses
        },
        {
          params: {
            check_liquidity: options.checkLiquidity,
            include_liquidity: options.includeLiquidity !== false,
            ui_amount_mode: options.uiAmountMode || 'raw'
          },
          headers: { ...this.headers, 'content-type': 'application/json' }
        }
      );
      return response.data.data;
    } catch (error) {
      console.error('Birdeye multiple prices POST error:', error.response?.data || error.message);
      throw error;
    }
  }

  // ==================== TRADES APIs ====================

  /**
   * Get token trades
   */
  async getTokenTrades(address, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/txs/token`, {
        params: {
          address,
          offset: options.offset || 0,
          limit: options.limit || 50,
          tx_type: options.txType || 'swap',
          sort_type: options.sortType || 'desc',
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye token trades error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get pair trades
   */
  async getPairTrades(address, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/txs/pair`, {
        params: {
          address,
          offset: options.offset || 0,
          limit: options.limit || 50,
          tx_type: options.txType || 'swap',
          sort_type: options.sortType || 'desc',
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye pair trades error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get token trades with time filter
   */
  async getTokenTradesByTime(address, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/txs/token/seek_by_time`, {
        params: {
          address,
          offset: options.offset || 0,
          limit: options.limit || 100,
          tx_type: options.txType || 'swap',
          before_time: options.beforeTime,
          after_time: options.afterTime,
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye token trades by time error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get pair trades with time filter
   */
  async getPairTradesByTime(address, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/txs/pair/seek_by_time`, {
        params: {
          address,
          offset: options.offset || 0,
          limit: options.limit || 50,
          tx_type: options.txType || 'swap',
          before_time: options.beforeTime,
          after_time: options.afterTime,
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye pair trades by time error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get all trades (V3)
   */
  async getAllTradesV3(options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/v3/txs`, {
        params: {
          offset: options.offset || 0,
          limit: options.limit || 100,
          sort_by: options.sortBy || 'block_unix_time',
          sort_type: options.sortType || 'desc',
          tx_type: options.txType || 'swap',
          source: options.source,
          owner: options.owner,
          pool_id: options.poolId,
          before_time: options.beforeTime,
          after_time: options.afterTime,
          before_block_number: options.beforeBlockNumber,
          after_block_number: options.afterBlockNumber,
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye all trades V3 error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get token trades (V3)
   */
  async getTokenTradesV3(address, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/v3/token/txs`, {
        params: {
          address,
          offset: options.offset || 0,
          limit: options.limit || 100,
          sort_by: options.sortBy || 'block_unix_time',
          sort_type: options.sortType || 'desc',
          tx_type: options.txType || 'swap',
          source: options.source,
          owner: options.owner,
          pool_id: options.poolId,
          before_time: options.beforeTime,
          after_time: options.afterTime,
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye token trades V3 error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get recent trades (V3)
   */
  async getRecentTradesV3(options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/v3/txs/recent`, {
        params: {
          offset: options.offset || 0,
          limit: options.limit || 100,
          tx_type: options.txType || 'swap',
          owner: options.owner,
          before_time: options.beforeTime,
          after_time: options.afterTime,
          ui_amount_mode: options.uiAmountMode || 'scaled'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye recent trades V3 error:', error.response?.data || error.message);
      throw error;
    }
  }

  // ==================== OHLCV APIs ====================

  /**
   * Get OHLCV data
   */
  async getOHLCV(address, type, timeFrom, timeTo, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/ohlcv`, {
        params: {
          address,
          type,
          time_from: timeFrom,
          time_to: timeTo,
          currency: options.currency || 'usd',
          ui_amount_mode: options.uiAmountMode || 'raw'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye OHLCV error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get OHLCV for pair
   */
  async getOHLCVPair(address, type, timeFrom, timeTo) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/ohlcv/pair`, {
        params: {
          address,
          type,
          time_from: timeFrom,
          time_to: timeTo
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye OHLCV pair error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get OHLCV base/quote
   */
  async getOHLCVBaseQuote(baseAddress, quoteAddress, type, timeFrom, timeTo, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/ohlcv/base_quote`, {
        params: {
          base_address: baseAddress,
          quote_address: quoteAddress,
          type,
          time_from: timeFrom,
          time_to: timeTo,
          ui_amount_mode: options.uiAmountMode || 'raw'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye OHLCV base/quote error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get OHLCV V3
   */
  async getOHLCVV3(address, type, timeFrom, timeTo, options = {}) {
    try {
      const response = await axios.get(`${this.apiUrl}/defi/v3/ohlcv`, {
        params: {
          address,
          type,
          time_from: timeFrom,
          time_to: timeTo,
          currency: options.currency || 'usd',
          ui_amount_mode: options.uiAmountMode || 'raw'
        },
        headers: this.headers
      });
      return response.data.data;
    } catch (error) {
      console.error('Birdeye OHLCV V3 error:', error.response?.data || error.message);
      throw error;
    }
  }

  /**
   * Get comprehensive memecoin data for X402 agent
   */
  async getComprehensiveMemeData(address) {
    try {
      const [price, trades, ohlcv24h] = await Promise.allSettled([
        this.getPrice(address, { includeLiquidity: true }),
        this.getTokenTradesV3(address, { limit: 50 }),
        this.getOHLCVV3(address, '1h', Math.floor(Date.now() / 1000) - 86400, Math.floor(Date.now() / 1000))
      ]);

      return {
        price: price.status === 'fulfilled' ? price.value : null,
        recentTrades: trades.status === 'fulfilled' ? trades.value : null,
        ohlcv24h: ohlcv24h.status === 'fulfilled' ? ohlcv24h.value : null,
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Comprehensive meme data error:', error);
      throw error;
    }
  }
}

module.exports = new BirdeyeService();
