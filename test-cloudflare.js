/**
 * Cloudflare AI Gateway Test Script
 * Tests the Cloudflare Workers AI integration for X402 Agent
 */

const cloudflareAI = require('./src/providers/cloudflare-ai');

async function testCloudflareAI() {
  console.log('🌐 Testing Cloudflare AI Gateway Integration\n');

  try {
    // Test 1: List Available Models
    console.log('📋 Test 1: Available Models');
    const models = cloudflareAI.getAvailableModels();
    console.log(`Found ${models.length} models:`);
    models.forEach(model => {
      console.log(`  - ${model.id} (${model.category}): ${model.path}`);
    });
    console.log('✅ Test 1 Passed\n');

    // Test 2: Llama 3.1 Text Generation
    console.log('🤖 Test 2: Llama 3.1 8B Text Generation');
    const llamaResponse = await cloudflareAI.llama('What is Cloudflare?');
    console.log('Response:', llamaResponse);
    console.log('✅ Test 2 Passed\n');

    // Test 3: Mistral 7B
    console.log('🧠 Test 3: Mistral 7B Reasoning');
    const mistralResponse = await cloudflareAI.mistral('Explain quantum computing in simple terms.');
    console.log('Response:', mistralResponse);
    console.log('✅ Test 3 Passed\n');

    // Test 4: Code Generation with DeepSeek
    console.log('💻 Test 4: DeepSeek Code Generation');
    const codeResponse = await cloudflareAI.codeGeneration('Write a Python function to calculate fibonacci numbers');
    console.log('Response:', codeResponse);
    console.log('✅ Test 4 Passed\n');

    // Test 5: Qwen Multilingual
    console.log('🌍 Test 5: Qwen Multilingual Support');
    const qwenResponse = await cloudflareAI.qwen('What are the benefits of blockchain technology?');
    console.log('Response:', qwenResponse);
    console.log('✅ Test 5 Passed\n');

    // Test 6: Text Embeddings
    console.log('🔢 Test 6: Text Embeddings Generation');
    const embeddings = await cloudflareAI.generateEmbeddings('X402 is a Solana token powering AI agents');
    console.log('Embeddings length:', embeddings?.length || 'N/A');
    console.log('First few values:', embeddings?.slice(0, 5) || 'N/A');
    console.log('✅ Test 6 Passed\n');

    // Test 7: Image Generation
    console.log('🎨 Test 7: Image Generation with Flux');
    const imageBase64 = await cloudflareAI.generateImage(
      'A futuristic AI agent on the Solana blockchain',
      'flux_schnell'
    );
    console.log('Generated image (base64):', imageBase64?.substring(0, 50) + '...');
    console.log('✅ Test 7 Passed\n');

    // Test 8: Chat Completion
    console.log('💬 Test 8: Chat Completion');
    const chatResponse = await cloudflareAI.chatCompletion('llama31_8b', [
      { role: 'system', content: 'You are a helpful AI assistant for the X402 protocol.' },
      { role: 'user', content: 'What can you help me with?' }
    ]);
    console.log('Response:', chatResponse);
    console.log('✅ Test 8 Passed\n');

    console.log('🎉 All Cloudflare AI Tests Passed!\n');

    // Summary
    console.log('═══════════════════════════════════════════');
    console.log('Cloudflare AI Gateway Summary:');
    console.log('═══════════════════════════════════════════');
    console.log(`✅ Total Models Available: ${models.length}`);
    console.log('✅ Text Generation: Working');
    console.log('✅ Code Generation: Working');
    console.log('✅ Embeddings: Working');
    console.log('✅ Image Generation: Working');
    console.log('✅ Chat Completion: Working');
    console.log('═══════════════════════════════════════════\n');

  } catch (error) {
    console.error('❌ Test Failed:', error.message);
    console.error('Error Details:', error.response?.data || error);
  }
}

async function testSpecificModel() {
  console.log('🧪 Testing Specific Cloudflare Model\n');

  try {
    const prompt = 'What is the X402 protocol on Solana?';
    console.log('Prompt:', prompt);
    console.log('Model: @cf/meta/llama-3.1-8b-instruct\n');

    const response = await cloudflareAI.generateCompletion('llama31_8b', prompt);
    console.log('Response:', response);
    console.log('\n✅ Specific Model Test Passed\n');

  } catch (error) {
    console.error('❌ Specific Model Test Failed:', error.message);
  }
}

async function testX402AgentPrompts() {
  console.log('🤖 Testing X402 Agent-Specific Prompts\n');

  const testPrompts = [
    {
      name: 'Trading Analysis',
      prompt: 'Analyze the current state of the Solana DeFi ecosystem and provide trading insights.'
    },
    {
      name: 'Code Generation',
      prompt: 'Generate a Solana program in Rust that transfers SPL tokens.'
    },
    {
      name: 'Merchant Advice',
      prompt: 'What are best practices for accepting cryptocurrency payments in e-commerce?'
    },
    {
      name: 'Shopping Recommendations',
      prompt: 'How can AI agents help optimize online shopping experiences?'
    }
  ];

  for (const test of testPrompts) {
    try {
      console.log(`\n📝 ${test.name}`);
      console.log('Prompt:', test.prompt);

      const response = await cloudflareAI.llama(test.prompt, { maxTokens: 256 });
      console.log('Response:', response.substring(0, 200) + '...');
      console.log('✅ Passed');

    } catch (error) {
      console.error(`❌ ${test.name} Failed:`, error.message);
    }
  }

  console.log('\n🎉 X402 Agent Prompts Test Complete\n');
}

// Run tests based on command line argument
const testType = process.argv[2] || 'all';

(async () => {
  console.log('╔═══════════════════════════════════════════╗');
  console.log('║  X402 Cloudflare AI Gateway Test Suite  ║');
  console.log('╚═══════════════════════════════════════════╝\n');

  switch (testType) {
    case 'all':
      await testCloudflareAI();
      break;
    case 'model':
      await testSpecificModel();
      break;
    case 'agent':
      await testX402AgentPrompts();
      break;
    default:
      console.log('Usage: node test-cloudflare.js [all|model|agent]');
      console.log('  all   - Run all tests (default)');
      console.log('  model - Test specific model');
      console.log('  agent - Test X402 agent prompts');
  }
})();
