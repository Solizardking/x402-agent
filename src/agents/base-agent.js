const aiProvider = require('../providers/unified-ai');

class BaseAgent {
  constructor(name, type, capabilities = []) {
    this.name = name;
    this.type = type;
    this.capabilities = capabilities;
    this.memory = [];
    this.state = 'idle';
  }

  /**
   * Add message to agent memory
   */
  remember(message) {
    this.memory.push({
      timestamp: Date.now(),
      content: message
    });

    // Keep only last 50 messages
    if (this.memory.length > 50) {
      this.memory = this.memory.slice(-50);
    }
  }

  /**
   * Get agent memory context
   */
  getContext() {
    return this.memory.map(m => m.content).join('\n');
  }

  /**
   * Process task with AI (X402 Agent)
   */
  async think(prompt) {
    const enhancedPrompt = `
X402 Agent: ${this.name} (${this.type})
X402 Token: 6H8uyJYrPVcra6Fi7iWh29DXSm8KctzhHRyXmPwKpump
Capabilities: ${this.capabilities.join(', ')}
Context: ${this.getContext()}

Task: ${prompt}
`;

    const response = await aiProvider.agentProcess('x402', 'analyze', {
      prompt: enhancedPrompt
    });

    this.remember(`Task: ${prompt}\nResponse: ${response}`);
    return response;
  }

  /**
   * Execute action
   */
  async act(action, params = {}) {
    this.state = 'working';

    try {
      const result = await this.executeAction(action, params);
      this.remember(`Action: ${action}\nResult: ${JSON.stringify(result)}`);
      this.state = 'idle';
      return result;
    } catch (error) {
      this.state = 'error';
      this.remember(`Action: ${action}\nError: ${error.message}`);
      throw error;
    }
  }

  /**
   * Execute specific action (to be overridden by subclasses)
   */
  async executeAction(action, params) {
    throw new Error('executeAction must be implemented by subclass');
  }

  /**
   * Get agent status
   */
  getStatus() {
    return {
      name: this.name,
      type: this.type,
      state: this.state,
      capabilities: this.capabilities,
      memorySize: this.memory.length
    };
  }

  /**
   * Reset agent state
   */
  reset() {
    this.memory = [];
    this.state = 'idle';
  }
}

module.exports = BaseAgent;
