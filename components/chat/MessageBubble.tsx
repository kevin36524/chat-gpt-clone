'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import { Message } from '@/lib/types'
import { User, Bot } from 'lucide-react'

interface MessageBubbleProps {
  message: Message
  isLoading?: boolean
}

export function MessageBubble({ message, isLoading }: MessageBubbleProps) {
  const isUser = message.role === 'user'
  
  return (
    <div className={cn(
      "flex gap-3 max-w-[70%]",
      isUser ? "ml-auto flex-row-reverse" : "mr-auto"
    )}>
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className={cn(
          isUser ? "bg-blue-500 text-white" : "bg-gray-500 text-white"
        )}>
          {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
        </AvatarFallback>
      </Avatar>
      
      <div className={cn(
        "rounded-lg px-4 py-2 text-sm",
        isUser 
          ? "bg-blue-500 text-white" 
          : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100"
      )}>
        <div className="whitespace-pre-wrap break-words">
          {message.content}
          {isLoading && <span className="animate-pulse">▍</span>}
        </div>
      </div>
    </div>
  )
}