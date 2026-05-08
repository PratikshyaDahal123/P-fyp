import { useState, useEffect } from 'react'
import { useSelector } from 'react-redux'
import { selectUser } from '../../store/authSlice'
import { useGetMyConsultationsQuery } from '../../services/dietitianApi'
import { 
  MessageSquare, Phone, Search, User, Clock, 
  ChevronRight, Circle, Video
} from 'lucide-react'
import DietitianSidebar from '../../components/dietitian/DietitianSidebar'
import DietitianNavbar from '../../components/dietitian/DietitianNavbar'
import ConsultationRoom from '../../components/ConsultationRoom'
import ProfileAvatar from '../../components/ProfileAvatar'

export default function DietitianMessages() {
  const user = useSelector(selectUser)
  const [selectedChat, setSelectedChat] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')

  // Get all consultations that are confirmed or completed (have active chat history)
  const { data: consultationsData, isLoading } = useGetMyConsultationsQuery({})
  
  const consultations = consultationsData?.data || []
  
  // Filter to only show consultations with chat capability (confirmed or completed)
  const chatableConsultations = consultations.filter(c => 
    ['confirmed', 'completed'].includes(c.status)
  )

  // Group consultations by user to show unique conversations
  const conversationsMap = new Map()
  chatableConsultations.forEach(consultation => {
    const oderId = consultation.user?._id
    if (!conversationsMap.has(oderId) || 
        new Date(consultation.updatedAt) > new Date(conversationsMap.get(oderId).updatedAt)) {
      conversationsMap.set(oderId, consultation)
    }
  })
  const conversations = Array.from(conversationsMap.values())

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv =>
    conv.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.user?.email?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatTime = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    const days = Math.floor(diff / (1000 * 60 * 60 * 24))
    
    if (days === 0) {
      return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true })
    } else if (days === 1) {
      return 'Yesterday'
    } else if (days < 7) {
      return date.toLocaleDateString('en-US', { weekday: 'short' })
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }
  }

  const getConsultationTypeIcon = (type) => {
    switch (type) {
      case 'phone': return <Phone className="w-4 h-4 text-blue-500" />
      case 'video': return <Video className="w-4 h-4 text-purple-500" />
      default: return <MessageSquare className="w-4 h-4 text-green-500" />
    }
  }

  // Render conversation list component (reusable)
  const renderConversationsList = () => (
    <div className="w-80 border-r border-border flex flex-col bg-card">
      {/* Header */}
      <div className="p-4 border-b border-border flex-shrink-0">
        <h1 className="text-xl font-bold text-foreground mb-3">Messages</h1>
        
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search patients..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 pr-4 py-2 w-full rounded-lg border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {/* Conversations */}
      <div className="flex-1 overflow-y-auto">
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-primary border-t-transparent"></div>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-center p-6">
            <MessageSquare className="w-12 h-12 text-muted-foreground/30 mb-4" />
            <p className="text-muted-foreground">
              {searchTerm ? 'No conversations found' : 'No active conversations yet'}
            </p>
            <p className="text-sm text-muted-foreground/70 mt-1">
              Confirm consultations to start chatting with patients
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredConversations.map((conversation) => (
              <button
                key={conversation._id}
                onClick={() => setSelectedChat(conversation)}
                className={`w-full p-3 flex items-start gap-3 hover:bg-muted/50 transition-colors text-left ${
                  selectedChat?._id === conversation._id ? 'bg-primary/10 border-l-2 border-l-primary' : ''
                }`}
              >
                {/* Avatar */}
                <ProfileAvatar user={conversation.user} size="md" />

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-foreground truncate text-sm">
                      {conversation.user?.name || 'Unknown Patient'}
                    </span>
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      {formatTime(conversation.updatedAt)}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    {getConsultationTypeIcon(conversation.type)}
                    <span className="truncate">
                      {conversation.reason || 'Consultation'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mt-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      conversation.status === 'confirmed' 
                        ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400' 
                        : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                    }`}>
                      {conversation.status}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(conversation.date).toLocaleDateString('en-US', { 
                        month: 'short', 
                        day: 'numeric' 
                      })}
                    </span>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )

  return (
    <div className="h-screen bg-background">
      <DietitianNavbar />
      <div className="flex h-[calc(100vh-3.5rem)]">
        <DietitianSidebar />
        <main className="flex-1 ml-64 flex overflow-hidden">
          {/* Conversations List - Always visible */}
          {renderConversationsList()}

          {/* Chat Area */}
          {selectedChat ? (
            <div className="flex-1 overflow-hidden">
              <ConsultationRoom
                consultation={selectedChat}
                otherParticipant={selectedChat.user}
                onBack={() => setSelectedChat(null)}
              />
            </div>
          ) : (
            /* Empty State / Instructions */
            <div className="flex-1 flex items-center justify-center bg-muted/20">
              <div className="text-center max-w-md">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                  <MessageSquare className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  Select a Conversation
                </h2>
                <p className="text-muted-foreground">
                  Choose a patient from the list to view your chat history and continue the conversation.
                </p>
                
                <div className="mt-8 grid grid-cols-2 gap-4 text-left">
                  <div className="p-4 bg-card rounded-lg border border-border">
                    <MessageSquare className="w-8 h-8 text-green-500 mb-2" />
                    <h3 className="font-medium text-foreground mb-1">Chat</h3>
                    <p className="text-sm text-muted-foreground">
                      Send messages and share advice with your patients
                    </p>
                  </div>
                  <div className="p-4 bg-card rounded-lg border border-border">
                    <Phone className="w-8 h-8 text-blue-500 mb-2" />
                    <h3 className="font-medium text-foreground mb-1">Voice Call</h3>
                    <p className="text-sm text-muted-foreground">
                      Start a voice call for real-time consultation
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
