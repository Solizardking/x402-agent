/**
 * X402 Solana Agent - Example Usage
 *
 * This file demonstrates how to interact with the X402 Agent API
 */

const API_BASE_URL = 'http://localhost:3000';

// Example wallet address (replace with your own)
const WALLET_ADDRESS = 'Bnf1judBhBg1QTWKxYjjTdfvH4k6AFNUkr6bexe1oP7S';

// ============ Authentication Example ============

async function authenticateUser() {
  // Step 1: Get authentication challenge
  const challengeResponse = await fetch(`${API_BASE_URL}/auth/challenge`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ walletAddress: WALLET_ADDRESS })
  });

  const challenge = await challengeResponse.json();
  console.log('Challenge:', challenge);

  // Step 2: Sign the message with your wallet (implementation depends on wallet provider)
  // For this example, we'll simulate a signature
  const signature = 'simulated_signature_' + Date.now();

  // Step 3: Login with signature
  const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      walletAddress: WALLET_ADDRESS,
      signature: signature,
      nonce: challenge.nonce
    })
  });

  const session = await loginResponse.json();
  console.log('Session:', session);

  return session.sessionToken;
}

// ============ Portfolio Example ============

async function getPortfolio(sessionToken) {
  const response = await fetch(`${API_BASE_URL}/portfolio`, {
    headers: { 'x-session-token': sessionToken }
  });

  const portfolio = await response.json();
  console.log('Portfolio:', JSON.stringify(portfolio, null, 2));
  return portfolio;
}

async function getPortfolioAnalytics(sessionToken) {
  const response = await fetch(`${API_BASE_URL}/portfolio/analytics`, {
    headers: { 'x-session-token': sessionToken }
  });

  const analytics = await response.json();
  console.log('Analytics:', JSON.stringify(analytics, null, 2));
  return analytics;
}

// ============ X402 Token Example ============

async function getX402Info() {
  const response = await fetch(`${API_BASE_URL}/x402/info`);
  const info = await response.json();
  console.log('X402 Token Info:', JSON.stringify(info, null, 2));
  return info;
}

async function getX402Performance() {
  const response = await fetch(`${API_BASE_URL}/x402/performance`);
  const performance = await response.json();
  console.log('X402 Performance:', JSON.stringify(performance, null, 2));
  return performance;
}

// ============ Trading Agent Example ============

async function analyzeToken(sessionToken, tokenAddress) {
  const response = await fetch(`${API_BASE_URL}/trade/token/${tokenAddress}`, {
    headers: { 'x-session-token': sessionToken }
  });

  const analysis = await response.json();
  console.log('Token Analysis:', JSON.stringify(analysis, null, 2));
  return analysis;
}

async function getTradeQuote(sessionToken, inputToken, outputToken, amount) {
  const response = await fetch(`${API_BASE_URL}/trade/quote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      inputToken,
      outputToken,
      amount
    })
  });

  const quote = await response.json();
  console.log('Trade Quote:', JSON.stringify(quote, null, 2));
  return quote;
}

// ============ Agent Council Example ============

async function executeAgentTask(sessionToken, task, params) {
  const response = await fetch(`${API_BASE_URL}/agent/execute`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({ task, params })
  });

  const result = await response.json();
  console.log('Agent Result:', JSON.stringify(result, null, 2));
  return result;
}

async function collaborativeAgentTask(sessionToken, task) {
  const response = await fetch(`${API_BASE_URL}/agent/collaborate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      task,
      params: {}
    })
  });

  const result = await response.json();
  console.log('Collaborative Result:', JSON.stringify(result, null, 2));
  return result;
}

async function agentVoting(sessionToken, proposal) {
  const response = await fetch(`${API_BASE_URL}/agent/vote`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      proposal,
      params: {}
    })
  });

  const result = await response.json();
  console.log('Voting Result:', JSON.stringify(result, null, 2));
  return result;
}

// ============ Merchant Agent Example ============

async function createPaymentRequest(sessionToken, amount, productId) {
  const response = await fetch(`${API_BASE_URL}/agent/merchant/create_payment_request`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      amount,
      currency: 'USD',
      productId,
      customerId: 'customer_123'
    })
  });

  const payment = await response.json();
  console.log('Payment Request:', JSON.stringify(payment, null, 2));
  return payment;
}

async function calculateDynamicPrice(sessionToken, basePrice, demand, inventory) {
  const response = await fetch(`${API_BASE_URL}/agent/merchant/calculate_price`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      basePrice,
      productType: 'electronics',
      demand,
      inventory
    })
  });

  const pricing = await response.json();
  console.log('Dynamic Pricing:', JSON.stringify(pricing, null, 2));
  return pricing;
}

// ============ Developer Agent Example ============

async function generateCode(sessionToken, description, language) {
  const response = await fetch(`${API_BASE_URL}/agent/developer/generate_code`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      language,
      description,
      framework: 'solana'
    })
  });

  const code = await response.json();
  console.log('Generated Code:', JSON.stringify(code, null, 2));
  return code;
}

async function reviewCode(sessionToken, code, language) {
  const response = await fetch(`${API_BASE_URL}/agent/developer/review_code`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      code,
      language,
      focusAreas: ['security', 'performance']
    })
  });

  const review = await response.json();
  console.log('Code Review:', JSON.stringify(review, null, 2));
  return review;
}

// ============ Shopping Agent Example ============

async function searchProducts(sessionToken, query, category) {
  const response = await fetch(`${API_BASE_URL}/agent/shopping/search_products`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      query,
      category,
      priceRange: { min: 0, max: 1000 }
    })
  });

  const products = await response.json();
  console.log('Product Search:', JSON.stringify(products, null, 2));
  return products;
}

async function findDeals(sessionToken, categories, budget) {
  const response = await fetch(`${API_BASE_URL}/agent/shopping/find_deals`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-session-token': sessionToken
    },
    body: JSON.stringify({
      categories,
      budget
    })
  });

  const deals = await response.json();
  console.log('Deals Found:', JSON.stringify(deals, null, 2));
  return deals;
}

// ============ Main Demo Function ============

async function runDemo() {
  console.log('🚀 X402 Solana Agent - Demo Starting...\n');

  try {
    // 1. Authenticate
    console.log('📝 Step 1: Authenticating...');
    const sessionToken = await authenticateUser();
    console.log('✅ Authenticated!\n');

    // 2. Get X402 Info
    console.log('💎 Step 2: Getting X402 Token Info...');
    await getX402Info();
    console.log('✅ X402 Info retrieved!\n');

    // 3. Get Portfolio
    console.log('💼 Step 3: Getting Portfolio...');
    await getPortfolio(sessionToken);
    console.log('✅ Portfolio retrieved!\n');

    // 4. Collaborative Agent Task
    console.log('🤖 Step 4: Running Collaborative Agent Task...');
    await collaborativeAgentTask(
      sessionToken,
      'Analyze the X402 token and provide investment recommendations'
    );
    console.log('✅ Collaborative task complete!\n');

    // 5. Trading Analysis
    console.log('📊 Step 5: Analyzing X402 Token...');
    await analyzeToken(sessionToken, '6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump');
    console.log('✅ Analysis complete!\n');

    // 6. Merchant - Create Payment
    console.log('💳 Step 6: Creating Payment Request...');
    await createPaymentRequest(sessionToken, 50, 'product_123');
    console.log('✅ Payment request created!\n');

    // 7. Developer - Generate Code
    console.log('👨‍💻 Step 7: Generating Solana Code...');
    await generateCode(
      sessionToken,
      'Create a simple SPL token transfer function',
      'rust'
    );
    console.log('✅ Code generated!\n');

    // 8. Shopping - Find Deals
    console.log('🛍️ Step 8: Finding Shopping Deals...');
    await findDeals(sessionToken, ['electronics', 'home'], 500);
    console.log('✅ Deals found!\n');

    console.log('🎉 Demo Complete!');

  } catch (error) {
    console.error('❌ Demo Error:', error.message);
  }
}

// Run the demo if this file is executed directly
if (require.main === module) {
  runDemo();
}

// Export functions for use in other files
module.exports = {
  authenticateUser,
  getPortfolio,
  getPortfolioAnalytics,
  getX402Info,
  getX402Performance,
  analyzeToken,
  getTradeQuote,
  executeAgentTask,
  collaborativeAgentTask,
  agentVoting,
  createPaymentRequest,
  calculateDynamicPrice,
  generateCode,
  reviewCode,
  searchProducts,
  findDeals
};
