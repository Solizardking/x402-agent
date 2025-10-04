const openRouter = require('./openrouter');
const cloudflareAI = require('./cloudflare-ai');
const { OpenAI } = require('openai');
const Anthropic = require('@anthropic-ai/sdk');
const config = require('../config');

class UnifiedAIProvider {
  constructor() {
    // Initialize direct API clients
    this.openai = new OpenAI({ apiKey: config.openai.apiKey });
    this.anthropic = new Anthropic({ apiKey: config.anthropic.apiKey });

    // OpenRouter for multi-model access
    this.openRouter = openRouter;

    // Cloudflare AI Gateway
    this.cloudflare = cloudflareAI;
  }

  /**
   * Route requests to the best AI model based on task type
   */
  async route(task, data) {
    const strategies = {
      // Writing tasks - use specialized writing model
      'content_creation': () => this.openRouter.writeContent(data.prompt),
      'blog_post': () => this.openRouter.writeContent(data.prompt),

      // Deep thinking tasks - use DeepSeek
      'complex_analysis': () => this.openRouter.deepThinking(data.prompt),
      'research': () => this.openRouter.deepThinking(data.prompt),

      // Code tasks - use Cloudflare DeepSeek Coder or Grok
      'code_generation': () => this.cloudflare.codeGeneration(data.prompt),
      'code_review': () => this.openRouter.claudeAnalysis(data.prompt),

      // Vision tasks - use Cloudflare Llama Vision or OpenRouter Claude
      'image_analysis': () => this.cloudflare.analyzeImage(data.imageUrl, data.prompt),

      // Fast responses - use Cloudflare Llama 3.1
      'quick_query': () => this.cloudflare.llama(data.prompt),

      // Multi-lingual support - use Cloudflare Qwen
      'translation': () => this.cloudflare.qwen(data.prompt),

      // Inference tasks
      'prediction': () => this.openRouter.nvidiaInference(data.prompt),

      // Image generation - use Cloudflare Flux
      'image_generation': () => this.cloudflare.generateImage(data.prompt, 'flux_schnell'),

      // Embeddings - use Cloudflare BGE
      'embedding': () => this.cloudflare.generateEmbeddings(data.text),

      // Speech tasks
      'text_to_speech': () => this.cloudflare.textToSpeech(data.text),
      'speech_to_text': () => this.cloudflare.speechToText(data.audio),

      // General purpose - use Cloudflare Llama or OpenAI GPT
      'general': async () => {
        try {
          return await this.cloudflare.llama(data.prompt);
        } catch (error) {
          // Fallback to OpenAI if Cloudflare fails
          const completion = await this.openai.chat.completions.create({
            model: 'gpt-4-turbo',
            messages: [{ role: 'user', content: data.prompt }]
          });
          return completion.choices[0].message.content;
        }
      }
    };

    const strategy = strategies[task] || strategies['general'];
    return await strategy();
  }

  /**
   * Parallel processing for multi-model consensus
   */
  async consensus(prompt, models = ['claude', 'llama', 'deepseek', 'mistral']) {
    const promises = models.map(async (model) => {
      switch(model) {
        case 'claude':
          return this.openRouter.claudeAnalysis(prompt);
        case 'grok':
          return this.openRouter.grokCode(prompt);
        case 'deepseek':
          return this.openRouter.deepThinking(prompt);
        case 'google':
          return this.openRouter.googleQuery(prompt);
        case 'llama':
          return this.cloudflare.llama(prompt);
        case 'mistral':
          return this.cloudflare.mistral(prompt);
        case 'qwen':
          return this.cloudflare.qwen(prompt);
        default:
          return this.cloudflare.llama(prompt);
      }
    });

    const results = await Promise.all(promises);

    return {
      responses: results,
      consensus: results.length > 0 ? results[0] : null, // Could implement voting logic
      modelCount: results.length
    };
  }

  /**
   * Get available Cloudflare models
   */
  getCloudflareModels() {
    return this.cloudflare.getAvailableModels();
  }

  /**
   * Generate image using Cloudflare
   */
  async generateImage(prompt, style = 'flux_schnell') {
    return this.cloudflare.generateImage(prompt, style);
  }

  /**
   * Analyze image using Cloudflare Vision
   */
  async analyzeImage(imageUrl, prompt) {
    return this.cloudflare.analyzeImage(imageUrl, prompt);
  }

  /**
   * Generate embeddings using Cloudflare
   */
  async generateEmbeddings(text) {
    return this.cloudflare.generateEmbeddings(text);
  }

  /**
   * Text to speech using Cloudflare
   */
  async textToSpeech(text) {
    return this.cloudflare.textToSpeech(text);
  }

  /**
   * Speech to text using Cloudflare Whisper
   */
  async speechToText(audioBase64) {
    return this.cloudflare.speechToText(audioBase64);
  }

  /**
   * Stream responses for real-time applications
   */
  async streamResponse(prompt, modelType = 'claude') {
    // Implementation for streaming would depend on specific use case
    // For now, return regular completion
    return await this.route(modelType, { prompt });
  }

  /**
   * Agent-specific processing
   */
  async agentProcess(agentType, task, data) {
    const agentPrompts = {
      trading: `As a Solana trading agent powered by X402, ${task}: ${data.prompt}`,
      merchant: `As a merchant agent on the X402 protocol, ${task}: ${data.prompt}`,
      developer: `As a developer agent in the X402 ecosystem, ${task}: ${data.prompt}`,
      shopping: `As a shopping assistant agent on X402, ${task}: ${data.prompt}`
    };

    const enhancedPrompt = agentPrompts[agentType] || data.prompt;

    // Route to appropriate model based on task complexity
    const taskType = this.classifyTask(task);
    return await this.route(taskType, { prompt: enhancedPrompt });
  }

  /**
   * Classify task to route to appropriate model
   */
  classifyTask(task) {
    const taskMap = {
      'analyze': 'complex_analysis',
      'write': 'content_creation',
      'code': 'code_generation',
      'review': 'code_review',
      'translate': 'translation',
      'predict': 'prediction'
    };

    for (const [key, value] of Object.entries(taskMap)) {
      if (task.toLowerCase().includes(key)) {
        return value;
      }
    }

    return 'general';
  }
}

module.exports = new UnifiedAIProvider();
