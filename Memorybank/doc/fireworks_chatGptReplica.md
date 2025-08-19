# AI Technical Specification: ChatGPT Replica

**Feature ID:** chatGptReplica
**Master Plan:** Memorybank/plan_20250818_chatGptReplica.md
**Created:** 2025-08-18

## Model Selection
| Use Case | Selected Model | Reasoning |
|----------|---------------|-----------|
| Primary Chat | llama-v3p3-70b-instruct | High quality responses, good reasoning, fast inference |
| Code Generation | deepseek-coder-v2-lite-instruct | Optimized for code generation and technical queries |
| Streaming Fallback | llama-v3p1-8b-instruct | Faster responses for simple queries, cost-effective |
| Function Calling | firefunction-v2 | Specialized for structured outputs and tool usage |

## API Architecture

### Client Setup
```typescript
// lib/fireworks/chatClient.ts
import OpenAI from 'openai';

export const fireworksAI = new OpenAI({
  apiKey: process.env.FIREWORKS_API_KEY,
  baseURL: 'https://api.fireworks.ai/inference/v1'
});

// Model constants
export const MODELS = {
  CHAT_PRIMARY: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
  CHAT_FAST: 'accounts/fireworks/models/llama-v3p1-8b-instruct',
  CODE_GEN: 'accounts/fireworks/models/deepseek-coder-v2-lite-instruct',
  FUNCTION_CALL: 'accounts/fireworks/models/firefunction-v2'
} as const;
```

### TypeScript Interfaces
```typescript
// lib/fireworks/chatTypes.ts
export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  model?: string;
  tokens?: {
    input: number;
    output: number;
  };
}

export interface ChatConversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
  model: string;
  settings: ChatSettings;
}

export interface ChatSettings {
  model: string;
  temperature: number;
  maxTokens: number;
  topP: number;
  topK: number;
  stream: boolean;
  systemPrompt?: string;
}

export interface ChatCompletionConfig {
  model: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  max_tokens: number;
  temperature: number;
  top_p: number;
  top_k: number;
  stream: boolean;
  stop?: string[];
}

export interface StreamingResponse {
  id: string;
  choices: Array<{
    delta: {
      content?: string;
      role?: string;
    };
    finish_reason?: 'stop' | 'length' | 'content_filter';
    index: number;
  }>;
  model: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface ChatError {
  type: 'rate_limit' | 'invalid_request' | 'server_error' | 'network_error';
  message: string;
  code?: string;
  retryAfter?: number;
}
```

## File Structure
```
/lib
  /fireworks
    chatClient.ts
    chatTypes.ts
    chatService.ts
    streamHandler.ts
/app
  /api
    /chat
      route.ts
      /stream
        route.ts
/services
  chat-ai-service.ts
  conversation-service.ts
/utils
  token-counter.ts
  retry-handler.ts
```

## Implementation Details

### 1. API Integration

#### Core Chat Service
```typescript
// services/chat-ai-service.ts
import { fireworksAI, MODELS } from '@/lib/fireworks/chatClient';
import type { ChatMessage, ChatSettings, ChatError } from '@/lib/fireworks/chatTypes';

export class ChatAIService {
  private defaultSettings: ChatSettings = {
    model: MODELS.CHAT_PRIMARY,
    temperature: 0.7,
    maxTokens: 4096,
    topP: 1,
    topK: 40,
    stream: true
  };

  async sendMessage(
    messages: ChatMessage[],
    settings: Partial<ChatSettings> = {}
  ): Promise<ChatMessage> {
    const config = { ...this.defaultSettings, ...settings };
    
    try {
      const response = await fireworksAI.chat.completions.create({
        model: config.model,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        top_p: config.topP,
        top_k: config.topK,
        stream: false
      });

      return {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: response.choices[0]?.message?.content || '',
        timestamp: new Date(),
        model: config.model,
        tokens: {
          input: response.usage?.prompt_tokens || 0,
          output: response.usage?.completion_tokens || 0
        }
      };
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async *streamMessage(
    messages: ChatMessage[],
    settings: Partial<ChatSettings> = {}
  ): AsyncGenerator<string, void, unknown> {
    const config = { ...this.defaultSettings, ...settings };
    
    try {
      const stream = await fireworksAI.chat.completions.create({
        model: config.model,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content
        })),
        max_tokens: config.maxTokens,
        temperature: config.temperature,
        top_p: config.topP,
        top_k: config.topK,
        stream: true
      });

      for await (const chunk of stream) {
        const content = chunk.choices[0]?.delta?.content;
        if (content) {
          yield content;
        }
      }
    } catch (error) {
      throw this.handleError(error);
    }
  }

  private handleError(error: any): ChatError {
    if (error.status === 429) {
      return {
        type: 'rate_limit',
        message: 'Rate limit exceeded',
        retryAfter: parseInt(error.headers?.['retry-after'] || '60')
      };
    }
    
    if (error.status >= 400 && error.status < 500) {
      return {
        type: 'invalid_request',
        message: error.message || 'Invalid request'
      };
    }
    
    if (error.status >= 500) {
      return {
        type: 'server_error',
        message: 'Server error occurred'
      };
    }
    
    return {
      type: 'network_error',
      message: 'Network connection failed'
    };
  }
}
```

#### API Routes
```typescript
// app/api/chat/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { ChatAIService } from '@/services/chat-ai-service';
import type { ChatMessage } from '@/lib/fireworks/chatTypes';

const chatService = new ChatAIService();

export async function POST(request: NextRequest) {
  try {
    const { messages, settings } = await request.json();
    
    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: 'Messages array is required' },
        { status: 400 }
      );
    }

    const response = await chatService.sendMessage(messages, settings);
    
    return NextResponse.json({ message: response });
  } catch (error: any) {
    console.error('Chat API error:', error);
    
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: error.type === 'rate_limit' ? 429 : 500 }
    );
  }
}
```

```typescript
// app/api/chat/stream/route.ts
import { NextRequest } from 'next/server';
import { ChatAIService } from '@/services/chat-ai-service';

const chatService = new ChatAIService();

export async function POST(request: NextRequest) {
  try {
    const { messages, settings } = await request.json();
    
    if (!messages || !Array.isArray(messages)) {
      return new Response('Messages array is required', { status: 400 });
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of chatService.streamMessage(messages, settings)) {
            const data = `data: ${JSON.stringify({ content: chunk })}\n\n`;
            controller.enqueue(encoder.encode(data));
          }
          
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      }
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive'
      }
    });
  } catch (error: any) {
    console.error('Streaming API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
```

### 2. Error Handling and Retry Logic

```typescript
// utils/retry-handler.ts
export class RetryHandler {
  private maxRetries: number;
  private baseDelay: number;

  constructor(maxRetries = 3, baseDelay = 1000) {
    this.maxRetries = maxRetries;
    this.baseDelay = baseDelay;
  }

  async execute<T>(
    operation: () => Promise<T>,
    shouldRetry: (error: any) => boolean = () => true
  ): Promise<T> {
    let lastError: any;
    
    for (let attempt = 0; attempt <= this.maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error;
        
        if (attempt === this.maxRetries || !shouldRetry(error)) {
          throw error;
        }
        
        const delay = this.baseDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
    
    throw lastError;
  }
}

export const chatRetryHandler = new RetryHandler(3, 1000);
```

### 3. Streaming Support

```typescript
// lib/fireworks/streamHandler.ts
export class StreamHandler {
  static async processStream(
    response: Response,
    onChunk: (content: string) => void,
    onComplete: () => void,
    onError: (error: Error) => void
  ): Promise<void> {
    if (!response.body) {
      throw new Error('No response body');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) {
          onComplete();
          break;
        }

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            
            if (data === '[DONE]') {
              onComplete();
              return;
            }

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                onChunk(parsed.content);
              }
            } catch (e) {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      onError(error as Error);
    } finally {
      reader.releaseLock();
    }
  }
}
```

### 4. Rate Limiting and Token Management

```typescript
// utils/token-counter.ts
export class TokenCounter {
  // Approximate token counting (1 token ≈ 4 characters for English)
  static estimate(text: string): number {
    return Math.ceil(text.length / 4);
  }

  static estimateMessages(messages: ChatMessage[]): number {
    return messages.reduce((total, msg) => {
      return total + this.estimate(msg.content) + 4; // +4 for role and formatting
    }, 0);
  }

  static validateTokenLimit(messages: ChatMessage[], maxTokens: number): boolean {
    const estimated = this.estimateMessages(messages);
    return estimated <= maxTokens * 0.8; // Leave 20% for response
  }
}

// Rate limiting utility
export class RateLimiter {
  private requests: number[] = [];
  private maxRequests: number;
  private windowMs: number;

  constructor(maxRequests = 60, windowMs = 60000) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  canMakeRequest(): boolean {
    const now = Date.now();
    this.requests = this.requests.filter(time => now - time < this.windowMs);
    
    if (this.requests.length >= this.maxRequests) {
      return false;
    }
    
    this.requests.push(now);
    return true;
  }

  getResetTime(): number {
    if (this.requests.length === 0) return 0;
    return this.requests[0] + this.windowMs;
  }
}
```

## Configuration Parameters
```typescript
const chatGptReplicaConfig = {
  models: {
    primary: "accounts/fireworks/models/llama-v3p3-70b-instruct",
    fast: "accounts/fireworks/models/llama-v3p1-8b-instruct",
    code: "accounts/fireworks/models/deepseek-coder-v2-lite-instruct"
  },
  defaults: {
    max_tokens: 4096,
    temperature: 0.7,
    top_p: 1,
    top_k: 40,
    stream: true
  },
  limits: {
    maxMessagesPerConversation: 50,
    maxTokensPerRequest: 8192,
    rateLimitPerMinute: 60
  }
}
```

## Cost Analysis
- **Llama 3.3 70B**: ~$0.0009/1K input tokens, ~$0.0009/1K output tokens
- **Llama 3.1 8B**: ~$0.0002/1K input tokens, ~$0.0002/1K output tokens
- **DeepSeek Coder**: ~$0.00014/1K input tokens, ~$0.00028/1K output tokens

**Estimated cost per conversation (10 exchanges):**
- Primary model: ~$0.05-0.10
- Fast model: ~$0.01-0.02
- Code model: ~$0.008-0.015

## Environment Variables
```env
# Fireworks AI Configuration
FIREWORKS_API_KEY=your_fireworks_api_key_here
FIREWORKS_BASE_URL=https://api.fireworks.ai/inference/v1

# Model Configuration
FIREWORKS_CHAT_MODEL=accounts/fireworks/models/llama-v3p3-70b-instruct
FIREWORKS_FAST_MODEL=accounts/fireworks/models/llama-v3p1-8b-instruct
FIREWORKS_CODE_MODEL=accounts/fireworks/models/deepseek-coder-v2-lite-instruct

# Rate Limiting
FIREWORKS_MAX_RETRIES=3
FIREWORKS_RATE_LIMIT_PER_MINUTE=60
FIREWORKS_REQUEST_TIMEOUT=30000

# Token Limits
FIREWORKS_MAX_TOKENS=4096
FIREWORKS_MAX_CONTEXT_TOKENS=8192
```

## Performance Optimizations

### 1. Caching Strategy
- Cache conversation context in browser localStorage
- Implement server-side caching for frequently used prompts
- Cache model responses for identical inputs (with TTL)

### 2. Request Batching
- Queue multiple rapid requests to prevent rate limiting
- Implement request deduplication for identical messages
- Use WebSocket connections for real-time streaming

### 3. Model Selection Logic
```typescript
// Auto-select model based on query type and load
export function selectOptimalModel(
  content: string,
  isCodeRelated: boolean,
  urgency: 'low' | 'medium' | 'high'
): string {
  if (isCodeRelated) {
    return MODELS.CODE_GEN;
  }
  
  if (urgency === 'high' || content.length < 100) {
    return MODELS.CHAT_FAST;
  }
  
  return MODELS.CHAT_PRIMARY;
}
```

### 4. Connection Management
- Implement connection pooling for API requests
- Use keep-alive connections for streaming
- Graceful degradation when primary model is unavailable

## Security Considerations

### 1. API Key Management
- Store API keys in environment variables only
- Use different keys for development/staging/production
- Implement key rotation strategy

### 2. Input Validation
- Sanitize user inputs before sending to API
- Implement content filtering for inappropriate requests
- Rate limit per user/session to prevent abuse

### 3. Response Filtering
- Monitor and filter AI responses for harmful content
- Implement safety checks for generated code
- Log suspicious activities for review

## Integration Notes
This specification is part of the implementation plan at:
`Memorybank/plan_20250818_chatGptReplica.md`

### Required Dependencies
```json
{
  "dependencies": {
    "openai": "^4.28.0"
  },
  "devDependencies": {
    "@types/node": "^20.11.17"
  }
}
```

### Installation Commands
```bash
pnpm add openai
pnpm add -D @types/node
```

This specification provides the complete AI integration architecture that can be seamlessly integrated once the UI components are ready. The streaming capabilities, error handling, and performance optimizations ensure a ChatGPT-like experience with Fireworks AI models.