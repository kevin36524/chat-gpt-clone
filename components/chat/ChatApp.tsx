'use client'

import { useState, useEffect } from 'react'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { ChatSidebar } from './ChatSidebar'
import { ChatHeader } from './ChatHeader'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { Conversation, Message } from '@/lib/types'

export function ChatApp() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)

  const createNewConversation = (): string => {
    const newConversation: Conversation = {
      id: crypto.randomUUID(),
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date()
    }
    
    setConversations(prev => [newConversation, ...prev])
    setActiveConversationId(newConversation.id)
    return newConversation.id
  }

  const addMessageToConversation = (conversationId: string, message: Message) => {
    setConversations(prev => prev.map(conv => 
      conv.id === conversationId 
        ? { 
            ...conv, 
            messages: [...conv.messages, message],
            updatedAt: new Date(),
            title: conv.messages.length === 0 ? message.content.slice(0, 50) : conv.title
          }
        : conv
    ))
  }

  const handleSendMessage = async (content: string) => {
    let targetConversationId = activeConversationId
    
    if (!targetConversationId) {
      targetConversationId = createNewConversation()
    }
    
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
      status: 'sent'
    }
    
    addMessageToConversation(targetConversationId, userMessage)
    setIsStreaming(true)
    
    try {
      const response = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...getActiveMessages(), userMessage].map(msg => ({
            role: msg.role,
            content: msg.content
          }))
        })
      })

      if (!response.body) throw new Error('No response body')

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let assistantContent = ''

      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        status: 'sending'
      }

      addMessageToConversation(targetConversationId, assistantMessage)

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value, { stream: true })
        const lines = chunk.split('\n')

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6)
            if (data === '[DONE]') break
            
            try {
              const parsed = JSON.parse(data)
              if (parsed.content) {
                assistantContent += parsed.content
                setConversations(prev => prev.map(conv =>
                  conv.id === targetConversationId
                    ? {
                        ...conv,
                        messages: conv.messages.map(msg =>
                          msg.id === assistantMessage.id
                            ? { ...msg, content: assistantContent, status: 'sent' }
                            : msg
                        )
                      }
                    : conv
                ))
              }
            } catch {
              // Skip invalid JSON
            }
          }
        }
      }
    } catch (error) {
      console.error('Error streaming message:', error)
    } finally {
      setIsStreaming(false)
    }
  }

  const getActiveConversation = (): Conversation | undefined => {
    return conversations.find(conv => conv.id === activeConversationId)
  }

  const getActiveMessages = (): Message[] => {
    return getActiveConversation()?.messages || []
  }

  const deleteConversation = (conversationId: string) => {
    setConversations(prev => prev.filter(conv => conv.id !== conversationId))
    if (activeConversationId === conversationId) {
      setActiveConversationId(null)
    }
  }

  useEffect(() => {
    if (conversations.length === 0) {
      createNewConversation()
    }
  }, [conversations.length])

  return (
    <SidebarProvider>
      <ChatSidebar 
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={setActiveConversationId}
        onNewConversation={createNewConversation}
        onDeleteConversation={deleteConversation}
      />
      <SidebarInset className="flex flex-col">
        <ChatHeader 
          activeConversation={getActiveConversation()}
        />
        <ChatMessages 
          messages={getActiveMessages()}
          isStreaming={isStreaming}
        />
        <ChatInput 
          onSendMessage={handleSendMessage}
          disabled={isStreaming}
        />
      </SidebarInset>
    </SidebarProvider>
  )
}