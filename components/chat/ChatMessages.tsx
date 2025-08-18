'use client'

import { ScrollArea } from '@/components/ui/scroll-area'
import { MessageBubble } from './MessageBubble'
import { MessageSkeleton } from './MessageSkeleton'
import { Message } from '@/lib/types'

interface ChatMessagesProps {
  messages: Message[]
  isStreaming: boolean
}

export function ChatMessages({ messages, isStreaming }: ChatMessagesProps) {
  return (
    <ScrollArea className="flex-1 p-4">
      <div className="max-w-3xl mx-auto space-y-4">
        {messages.map((message) => (
          <MessageBubble 
            key={message.id} 
            message={message}
            isLoading={message.status === 'sending'}
          />
        ))}
        {isStreaming && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
          <MessageSkeleton />
        )}
      </div>
    </ScrollArea>
  )
}