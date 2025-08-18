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