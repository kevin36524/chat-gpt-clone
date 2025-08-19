# UI Technical Specification: ChatGPT Replica

**Feature ID:** chatGptReplica
**Master Plan:** Memorybank/plan_20250818_chatGptReplica.md
**Created:** 2025-08-18

## Component Architecture

```
ChatApp
├── SidebarProvider
│   ├── ChatSidebar (Conversation History)
│   │   ├── SidebarHeader
│   │   │   ├── NewChatButton
│   │   │   └── UserMenu
│   │   ├── SidebarContent
│   │   │   └── ConversationList
│   │   │       └── ConversationItem[]
│   │   └── SidebarFooter
│   └── SidebarInset (Main Chat Area)
│       ├── ChatHeader
│       │   ├── SidebarTrigger
│       │   ├── ConversationTitle
│       │   └── ModelSelector
│       ├── ChatMessages (ScrollArea)
│       │   └── MessageList
│       │       ├── UserMessage[]
│       │       ├── AssistantMessage[]
│       │       └── LoadingMessage
│       └── ChatInput
│           ├── MessageTextarea
│           ├── SendButton
│           └── AttachmentButton
```

## Required shadcn/ui Components

- **sidebar**: Main layout structure for conversation history
- **scroll-area**: Scrollable message container
- **button**: Send button, new chat, conversation items
- **textarea**: Message input field
- **avatar**: User and assistant profile images
- **skeleton**: Loading states for messages
- **separator**: Visual dividers between elements
- **dropdown-menu**: Model selector, user menu
- **tooltip**: Helpful hints and information
- **badge**: Message status indicators
- **card**: Optional message containers
- **input**: Search in conversations

## File Structure

```
/components
  /ui
    sidebar.tsx
    scroll-area.tsx
    button.tsx
    textarea.tsx
    avatar.tsx
    skeleton.tsx
    separator.tsx
    dropdown-menu.tsx
    tooltip.tsx
    badge.tsx
    card.tsx
    input.tsx
  /chat
    ChatApp.tsx
    ChatSidebar.tsx
    ChatHeader.tsx
    ChatMessages.tsx
    ChatInput.tsx
    MessageBubble.tsx
    ConversationList.tsx
    types.ts
    index.ts
```

## Implementation Details

### 1. Component Setup

Install required shadcn components:
```bash
pnpm dlx shadcn-ui@latest add sidebar scroll-area button textarea avatar skeleton separator dropdown-menu tooltip badge card input
```

### 2. TypeScript Interfaces

```typescript
// types.ts for chatGptReplica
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
```

### 3. Component Composition

**Main Layout**: Uses SidebarProvider from shadcn sidebar component to create responsive layout
**Sidebar**: Contains conversation history with search and new chat functionality
**Main Area**: Split into header (conversation info), messages (scrollable), and input

### 4. State Management

```typescript
// Local state structure
interface ChatState {
  conversations: Conversation[]
  activeConversationId: string | null
  isLoading: boolean
  isStreamingResponse: boolean
}

// Context for chat functionality
const ChatContext = createContext<{
  state: ChatState
  actions: {
    sendMessage: (content: string) => Promise<void>
    createConversation: () => string
    selectConversation: (id: string) => void
    deleteConversation: (id: string) => void
  }
}>()
```

### 5. Styling & Theming

**CSS Variables Needed:**
- `--sidebar-width`: 280px (default sidebar width)
- `--message-user-bg`: User message background
- `--message-assistant-bg`: Assistant message background
- `--chat-input-height`: 120px (max input height)

**Tailwind Classes Pattern:**
- Messages: `max-w-[70%]` for responsive bubble width
- Responsive: `hidden md:block` for sidebar on mobile
- Animations: `animate-in slide-in-from-bottom-2`

**Responsive Breakpoints:**
- Mobile: Single panel (messages only), hamburger menu for conversations
- Tablet: Collapsible sidebar
- Desktop: Full sidebar always visible

## Key Code Patterns

```typescript
// Example of main component structure
// components/chat/ChatApp.tsx
'use client'

import { useState, useEffect } from 'react'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { ChatSidebar } from './ChatSidebar'
import { ChatHeader } from './ChatHeader'
import { ChatMessages } from './ChatMessages'
import { ChatInput } from './ChatInput'
import { Conversation, Message } from './types'

export function ChatApp({ initialConversations = [] }: ChatAppProps) {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations)
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)

  const handleSendMessage = async (content: string) => {
    if (!activeConversationId) {
      // Create new conversation
      const newConversationId = createNewConversation()
      setActiveConversationId(newConversationId)
    }
    
    // Add user message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content,
      timestamp: new Date(),
      status: 'sent'
    }
    
    // Add to conversation and stream AI response
    addMessageToConversation(activeConversationId, userMessage)
    await streamAIResponse(content, activeConversationId)
  }

  return (
    <SidebarProvider>
      <ChatSidebar 
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={setActiveConversationId}
        onNewConversation={createNewConversation}
      />
      <SidebarInset>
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
```

## Accessibility Requirements

**ARIA Labels:**
- `aria-label="Send message"` on send button
- `aria-label="New conversation"` on new chat button
- `aria-describedby` for input hints and character limits
- `role="log"` for message container (live region)
- `aria-live="polite"` for streaming message updates

**Keyboard Navigation:**
- Tab through sidebar conversations
- Enter/Space to select conversation
- Ctrl+Enter to send message
- Escape to close dropdowns/menus
- Arrow keys for message navigation

**Screen Reader Considerations:**
- Message timestamps read with content
- Loading states announced
- Error states clearly communicated
- Conversation switching announced

## Performance Considerations

**React.memo for:**
- `MessageBubble` - prevents re-render of individual messages
- `ConversationItem` - prevents re-render of sidebar items
- `ChatInput` - prevents re-render during typing

**Lazy Load:**
- Conversation history (virtualized for 100+ conversations)
- Message attachments/images
- Older messages (pagination)

**Optimize:**
- Message list virtualization with react-window for 1000+ messages
- Debounced search in conversation list
- Memoized message content parsing
- Streaming response chunking

## Dependencies

```json
{
  "dependencies": {
    "lucide-react": "^0.263.1",
    "class-variance-authority": "^0.7.0",
    "clsx": "^2.0.0",
    "tailwind-merge": "^1.14.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.21",
    "@types/node": "^20.5.0"
  }
}
```

## Integration Notes

This specification is part of the implementation plan at:
`Memorybank/plan_20250818_chatGptReplica.md`

**Key Implementation Phases:**
1. **Layout Foundation**: Sidebar + main chat area structure
2. **Message System**: User/Assistant message bubbles with proper styling
3. **Input Interface**: Textarea with send functionality and loading states
4. **Conversation Management**: Sidebar with conversation list and search
5. **Responsive Design**: Mobile-first approach with collapsible sidebar
6. **Streaming Integration**: Real-time message updates for AI responses

**Integration Points with AI Service:**
- Message sending hook that connects to Fireworks AI
- Streaming response handler for real-time updates
- Error handling for failed requests
- Conversation persistence (localStorage initially, database later)

**Future Enhancements:**
- Message export functionality
- Conversation sharing
- Message editing/regeneration
- Theme customization
- File attachments support