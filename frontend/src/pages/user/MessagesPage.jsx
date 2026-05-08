/* eslint-disable no-unused-vars */
import { useState } from 'react'
import { useSelector } from 'react-redux'
import { selectUser } from '../../store/authSlice'
import { useGetUserConsultationsQuery } from '../../services/consultationApi'
import { 
  MessageSquare, Phone, Search, User, Clock, 
  ChevronRight, ArrowLeft, Video, Stethoscope
} from 'lucide-react'
import { Link } from 'react-router-dom'
import Navbar from '../../components/Navbar'
import UserSidebar from '../../components/UserSidebar'
import ConsultationRoom from '../../components/ConsultationRoom'

export default function MessagesPage() {
  const user = useSelector(selectUser)
  const [selectedChat, setSelectedChat] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  // Get all consultations that are confirmed or completed (have active chat history)
  const { data: consultationsData, isLoading } = useGetUserConsultationsQuery(
    {},
    {
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true,
      pollingInterval: 15000,
    }
  )
  
  const consultations = consultationsData?.data || []
  
  // Filter to only show consultations with chat capability (confirmed or completed)
  const chatableConsultations = consultations.filter(c => 
    ['confirmed', 'completed'].includes(c.status)
  )

  // Group consultations by dietitian to show unique conversations
  const conversationsMap = new Map()
  chatableConsultations.forEach(consultation => {
    const dietitianId = consultation.dietitian?._id
    if (!conversationsMap.has(dietitianId) || 
        new Date(consultation.updatedAt) > new Date(conversationsMap.get(dietitianId).updatedAt)) {
      conversationsMap.set(dietitianId, consultation)
    }
  })
  const conversations = Array.from(conversationsMap.values())

  // Filter conversations based on search
  const filteredConversations = conversations.filter(conv =>
    conv.dietitian?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    conv.dietitian?.email?.toLowerCase().includes(searchTerm.toLowerCase())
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

  return (
    <div className="h-screen bg-background flex flex-col">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <UserSidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
        <main className="flex-1 flex overflow-hidden">
          {/* Conversations List */}
          <div className="w-96 border-r border-border flex flex-col">
            {/* Header */}
            <div className="p-6 border-b border-border shrink-0">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <Link to="/consultations" className="hover:text-foreground flex items-center gap-1">
                <ArrowLeft className="w-4 h-4" />
                Back to Consultations
              </Link>
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-4">My Messages</h1>
            
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search dietitians..."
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
                  Book a consultation to start chatting with dietitians
                </p>
                <Link 
                  to="/consultations"
                  className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90"
                >
                  Browse Dietitians
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-border">
                {filteredConversations.map((conversation) => (
                  <button
                    key={conversation._id}
                    onClick={() => setSelectedChat(conversation)}
                    className="w-full p-4 flex items-start gap-3 hover:bg-muted/50 transition-colors text-left"
                  >
                    {/* Avatar */}
                    <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Stethoscope className="w-6 h-6 text-primary" />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-medium text-foreground truncate">
                          Dr. {conversation.dietitian?.name || 'Unknown'}
                        </span>
                        <span className="text-xs text-muted-foreground shrink-0">
                          {formatTime(conversation.updatedAt)}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {getConsultationTypeIcon(conversation.type)}
                        <span className="truncate">
                          {conversation.dietitian?.dietitianProfile?.specializations?.slice(0, 2).join(', ') || 'Nutrition Consultant'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 mt-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full ${
                          conversation.status === 'confirmed' 
                            ? 'bg-blue-100 text-blue-700' 
                            : 'bg-green-100 text-green-700'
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

                    <ChevronRight className="w-5 h-5 text-muted-foreground shrink-0" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Chat Panel / Empty State */}
        <div className="flex-1 bg-muted/20 overflow-hidden">
          {selectedChat ? (
            <ConsultationRoom
              consultation={selectedChat}
              otherParticipant={selectedChat.dietitian}
              onBack={() => setSelectedChat(null)}
            />
          ) : (
            <div className="h-full flex items-center justify-center">
              <div className="text-center max-w-md">
                <div className="w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-6">
                  <MessageSquare className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-xl font-semibold text-foreground mb-2">
                  Select a Conversation
                </h2>
                <p className="text-muted-foreground">
                  Choose a dietitian from the list to view your chat history and continue the conversation.
                </p>
                
                <div className="mt-8 grid grid-cols-2 gap-4 text-left">
                  <div className="p-4 bg-card rounded-lg border border-border">
                    <MessageSquare className="w-8 h-8 text-green-500 mb-2" />
                    <h3 className="font-medium text-foreground mb-1">Chat</h3>
                    <p className="text-sm text-muted-foreground">
                      Get nutrition advice and ask questions
                    </p>
                  </div>
                  <div className="p-4 bg-card rounded-lg border border-border">
                    <Phone className="w-8 h-8 text-blue-500 mb-2" />
                    <h3 className="font-medium text-foreground mb-1">Voice Call</h3>
                    <p className="text-sm text-muted-foreground">
                      Have a voice consultation with your dietitian
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
        </main>
      </div>
    </div>
  )
}
