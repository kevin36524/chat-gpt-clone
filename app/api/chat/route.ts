import { NextRequest, NextResponse } from 'next/server';
import { ChatAIService } from '@/services/chat-ai-service';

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
  } catch (error: unknown) {
    console.error('Chat API error:', error);
    
    const errorMessage = error instanceof Error ? error.message : 'Internal server error';
    const statusCode = (error as { type?: string })?.type === 'rate_limit' ? 429 : 500;
    
    return NextResponse.json(
      { error: errorMessage },
      { status: statusCode }
    );
  }
}