export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: Date
  status?: 'sending' | 'sent' | 'error'
}

export interface Conversation {
  id: string
  title: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

export interface ChatAppProps {
  initialConversations?: Conversation[]
  onSendMessage?: (message: string, conversationId?: string) => Promise<void>
  onNewConversation?: () => string
  onDeleteConversation?: (conversationId: string) => void
}

export interface MessageBubbleProps {
  message: Message
  isLoading?: boolean
}

export interface ChatInputProps {
  onSendMessage: (content: string) => void
  disabled?: boolean
  placeholder?: string
}

export interface ConversationListProps {
  conversations: Conversation[]
  activeConversationId?: string
  onSelectConversation: (conversationId: string) => void
  onDeleteConversation: (conversationId: string) => void
  onNewConversation: () => void
}