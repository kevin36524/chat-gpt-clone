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
  } catch (error: unknown) {
    console.error('Streaming API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}