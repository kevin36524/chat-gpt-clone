'use client'

import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Skeleton } from '@/components/ui/skeleton'
import { Bot } from 'lucide-react'

export function MessageSkeleton() {
  return (
    <div className="flex gap-3 max-w-[70%] mr-auto">
      <Avatar className="h-8 w-8 shrink-0">
        <AvatarFallback className="bg-gray-500 text-white">
          <Bot className="h-4 w-4" />
        </AvatarFallback>
      </Avatar>
      
      <div className="rounded-lg px-4 py-2 bg-gray-100 dark:bg-gray-800">
        <div className="space-y-2">
          <Skeleton className="h-4 w-[200px]" />
          <Skeleton className="h-4 w-[150px]" />
        </div>
      </div>
    </div>
  )
}