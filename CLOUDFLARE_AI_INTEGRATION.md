# Cloudflare AI Gateway Integration 🌐

## Overview

The X402 Solana Agent now integrates with **Cloudflare AI Gateway**, providing access to powerful AI models and features including:

- 🤖 **10+ AI Models** from Meta, Mistral, Qwen, and more
- 🎨 **Image Generation** with Stable Diffusion & Flux
- 👁️ **Vision Analysis** with Llama 3.2 Vision
- 🔢 **Text Embeddings** for semantic search
- 🌍 **Translation** support
- 🗣️ **Text-to-Speech & Speech-to-Text**
- ⚡ **AI Gateway** routing for OpenAI, Anthropic, and more

## Architecture

```
X402 Agents
    ↓
Unified AI Provider
    ↓
┌─────────────────────────────────────┐
│   Cloudflare AI Gateway (x402)      │
├─────────────────────────────────────┤
│  • Workers AI Models                │
│  • OpenAI (via Gateway)             │
│  • Anthropic (via Gateway)          │
│  • Analytics & Caching              │
└─────────────────────────────────────┘
    ↓
AI Models & Responses
```

## Available Models

### Text Generation
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `llama31_8b` | `@cf/meta/llama-3.1-8b-instruct` | General purpose, fast |
| `llama32_1b` | `@cf/meta/llama-3.2-1b-instruct` | Lightweight tasks |
| `llama32_3b` | `@cf/meta/llama-3.2-3b-instruct` | Balanced performance |
| `mistral7b` | `@cf/mistral/mistral-7b-instruct-v0.1` | Complex reasoning |
| `qwen25_7b` | `@cf/qwen/qwen2.5-7b-instruct-awq` | Multilingual support |

### Code Generation
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `deepseek_coder` | `@hf/thebloke/deepseek-coder-6.7b-instruct-awq` | Code generation |
| `codellama` | `@cf/meta/codellama-7b-instruct` | Code analysis |

### Vision
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `llama32_vision` | `@cf/meta/llama-3.2-11b-vision-instruct` | Image understanding |

### Image Generation
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `stable_diffusion` | `@cf/stabilityai/stable-diffusion-xl-base-1.0` | High-quality images |
| `flux_schnell` | `@cf/black-forest-labs/flux-1-schnell` | Fast generation |

### Embeddings
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `bge_base` | `@cf/baai/bge-base-en-v1.5` | Text embeddings |
| `bge_large` | `@cf/baai/bge-large-en-v1.5` | High-quality embeddings |

### Audio
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `whisper` | `@cf/openai/whisper` | Speech-to-text |
| `speecht5` | `@cf/microsoft/speecht5-tts` | Text-to-speech |

### Translation
| Model ID | Model Path | Use Case |
|----------|-----------|----------|
| `m2m100` | `@cf/meta/m2m100-1.2b` | Multi-language translation |

## Configuration

### Environment Variables

Add to your `.env` file:

```bash
# Cloudflare AI Gateway
CLOUDFLARE_API_TOKEN=your_cloudflare_api_token
CLOUDFLARE_ACCOUNT_ID=your_account_id
CLOUDFLARE_GATEWAY_ID=x402
```

### Setup Steps

1. **Create AI Gateway**:
   - Go to Cloudflare Dashboard → AI → AI Gateway
   - Create new gateway named "x402"
   - Copy Account ID and Gateway ID

2. **Generate API Token**:
   - Go to Profile → API Tokens
   - Create token with "Workers AI" permissions
   - Copy token to `CLOUDFLARE_API_TOKEN`

3. **Configure Gateway**:
   ```bash
   Gateway Name: x402
   Account ID: [from dashboard]
   API Token: [from API tokens]
   ```

## API Usage

### Direct Cloudflare AI Calls

#### 1. List Available Models
```bash
curl http://localhost:3000/ai/cloudflare/models
```

Response:
```json
{
  "models": [
    {
      "id": "llama31_8b",
      "path": "@cf/meta/llama-3.1-8b-instruct",
      "category": "text"
    },
    ...
  ],
  "count": 15
}
```

#### 2. Text Generation
```bash
curl -X POST http://localhost:3000/ai/cloudflare/generate \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "model": "llama31_8b",
    "prompt": "What is Solana blockchain?",
    "options": {
      "maxTokens": 256,
      "temperature": 0.7
    }
  }'
```

#### 3. Image Generation
```bash
curl -X POST http://localhost:3000/ai/cloudflare/image \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "prompt": "A futuristic AI agent on Solana blockchain",
    "model": "flux_schnell",
    "options": {
      "steps": 4,
      "guidance": 7.5
    }
  }'
```

Response includes base64 encoded image.

#### 4. Vision Analysis
```bash
curl -X POST http://localhost:3000/ai/cloudflare/vision \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "imageUrl": "https://example.com/image.jpg",
    "prompt": "Describe this image in detail"
  }'
```

#### 5. Code Generation
```bash
curl -X POST http://localhost:3000/ai/cloudflare/generate \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "model": "deepseek_coder",
    "prompt": "Write a Solana program to transfer SPL tokens"
  }'
```

#### 6. Embeddings
```bash
curl -X POST http://localhost:3000/ai/cloudflare/embeddings \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "text": "X402 is a Solana token powering AI agents",
    "model": "bge_base"
  }'
```

#### 7. Translation
```bash
curl -X POST http://localhost:3000/ai/cloudflare/translate \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "text": "Hello, how are you?",
    "sourceLang": "en",
    "targetLang": "es"
  }'
```

#### 8. Text to Speech
```bash
curl -X POST http://localhost:3000/ai/cloudflare/tts \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "text": "Welcome to X402 Solana Agent"
  }'
```

Returns base64 encoded audio.

#### 9. Speech to Text
```bash
curl -X POST http://localhost:3000/ai/cloudflare/stt \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "audio": "base64_encoded_audio_data"
  }'
```

### Unified AI Interface

The Unified AI automatically routes requests to the best model (including Cloudflare):

```bash
curl -X POST http://localhost:3000/ai/unified/complete \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "task": "code_generation",
    "prompt": "Create a Solana wallet connection function"
  }'
```

Tasks automatically routed to Cloudflare:
- `code_generation` → DeepSeek Coder
- `quick_query` → Llama 3.1 8B
- `translation` → Qwen 2.5 7B
- `image_analysis` → Llama 3.2 Vision
- `image_generation` → Flux Schnell
- `embedding` → BGE Base

### Multi-Model Consensus

Get responses from multiple models including Cloudflare:

```bash
curl -X POST http://localhost:3000/ai/unified/consensus \
  -H "Content-Type: application/json" \
  -H "x-session-token: YOUR_SESSION_TOKEN" \
  -d '{
    "prompt": "What are the benefits of Solana for DeFi?",
    "models": ["claude", "llama", "mistral", "deepseek"]
  }'
```

## Agent Integration

X402 agents automatically use Cloudflare AI for optimized performance:

### Trading Agent
```javascript
// Uses Llama 3.1 for fast market analysis
await tradingAgent.act('analyze_market', { tokenAddress: '...' });
```

### Developer Agent
```javascript
// Uses DeepSeek Coder for code generation
await developerAgent.act('generate_code', {
  language: 'rust',
  description: 'SPL token transfer'
});
```

### Shopping Agent
```javascript
// Uses Qwen for multilingual support
await shoppingAgent.act('search_products', {
  query: 'laptop',
  language: 'multi'
});
```

## Programmatic Usage

### JavaScript/Node.js

```javascript
const cloudflareAI = require('./src/providers/cloudflare-ai');

// Text generation
const response = await cloudflareAI.llama('What is X402?');

// Image generation
const imageBase64 = await cloudflareAI.generateImage('X402 logo');

// Code generation
const code = await cloudflareAI.codeGeneration('Create a Solana program');

// Vision analysis
const analysis = await cloudflareAI.analyzeImage(
  'https://example.com/image.jpg',
  'Describe this'
);

// Embeddings
const embeddings = await cloudflareAI.generateEmbeddings('Some text');
```

## Benefits of Cloudflare AI Gateway

### 1. **Cost Optimization**
- Caching reduces redundant API calls
- Analytics help optimize usage
- Consolidated billing across providers

### 2. **Performance**
- Global edge network
- Low latency responses
- Automatic load balancing

### 3. **Reliability**
- Fallback to alternative models
- Automatic retry logic
- Rate limiting protection

### 4. **Security**
- Single point of authentication
- Request/response logging
- DDoS protection

### 5. **Flexibility**
- Route to multiple AI providers
- A/B testing different models
- Gradual rollouts

## Monitoring & Analytics

Cloudflare AI Gateway provides:
- Request volume metrics
- Latency statistics
- Cost tracking
- Error rates
- Model performance comparison

Access analytics in Cloudflare Dashboard → AI → AI Gateway → x402

## Testing

Test the integration:

```bash
# Test all Cloudflare features
node test-cloudflare.js all

# Test specific model
node test-cloudflare.js model

# Test agent prompts
node test-cloudflare.js agent
```

## Troubleshooting

### Authentication Error (401)
- Verify `CLOUDFLARE_API_TOKEN` is correct
- Check token has "Workers AI" permissions
- Ensure gateway "x402" exists in your account

### Model Not Found (404)
- Check model name is correct
- Verify model is available in your region
- Try using model path directly

### Rate Limiting (429)
- Reduce request frequency
- Implement exponential backoff
- Consider upgrading Cloudflare plan

## Pricing

Cloudflare Workers AI pricing (as of 2025):
- **Free tier**: 10,000 neurons per day
- **Paid tier**: $0.011 per 1,000 neurons

Neurons = tokens for text models, pixels for images

AI Gateway is **free** for all users!

## Support

- **Documentation**: https://developers.cloudflare.com/workers-ai/
- **Discord**: Cloudflare Developers Discord
- **X402 Support**: See main README.md

## Future Enhancements

- [ ] Add more Cloudflare models as they become available
- [ ] Implement response streaming
- [ ] Add custom fine-tuned models
- [ ] Integrate Cloudflare Vectorize for vector search
- [ ] Add Cloudflare R2 for model artifact storage

---

**From my heart to you - X402 Solana Agent with Cloudflare AI** 🌐❤️

*X-4-0-2 + Cloudflare = Making dreams come true faster!* 🚀
