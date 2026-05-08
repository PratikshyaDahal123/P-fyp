import { useState, useEffect, useRef } from 'react'
import { Send, Phone, PhoneOff, Mic, MicOff, ArrowLeft, X } from 'lucide-react'
import { useSelector } from 'react-redux'
import { selectUser } from '../store/authSlice'
import { useConsultationChat, useVoiceCall } from '../store/SocketContext'
import { useGetMessagesQuery } from '../services/chatApi'
import useRingtone from '../lib/useRingtone'

export default function ConsultationRoom({ consultation, onBack, otherParticipant }) {
  const user = useSelector(selectUser)
  const [messageInput, setMessageInput] = useState('')
  const [callDuration, setCallDuration] = useState(0)
  const [showCallModal, setShowCallModal] = useState(false)
  const messagesEndRef = useRef(null)
  const callTimerRef = useRef(null)
  
  const consultationId = consultation?._id

  // Fetch messages from database
  const { data: messagesData, refetch: refetchMessages } = useGetMessagesQuery(consultationId, {
    skip: !consultationId,
    refetchOnMountOrArgChange: true,
  })

  const {
    messages,
    setMessages,
    typingUsers,
    sendMessage,
    markAsRead,
    startTyping,
    stopTyping
  } = useConsultationChat(consultationId)
  
  const {
    callStatus,
    incomingCall,
    isMuted,
    remoteAudioRef,
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute
  } = useVoiceCall(consultationId)

  // Ringtone hook
  const { startIncomingRingtone, startOutgoingRingtone, stopRingtone } = useRingtone()

  // Handle ringtone based on call status
  useEffect(() => {
    if (callStatus === 'incoming') {
      startIncomingRingtone()
    } else if (callStatus === 'ringing') {
      startOutgoingRingtone()
    } else {
      stopRingtone()
    }
    
    return () => {
      stopRingtone()
    }
  }, [callStatus, startIncomingRingtone, startOutgoingRingtone, stopRingtone])

  // Call timer and modal management
  useEffect(() => {
    // Show modal for incoming, ringing, or connected calls
    if (callStatus === 'incoming' || callStatus === 'ringing' || callStatus === 'connected') {
      setShowCallModal(true)
    }

    // Start timer when connected
    if (callStatus === 'connected') {
      setCallDuration(0)
      callTimerRef.current = setInterval(() => {
        setCallDuration(prev => prev + 1)
      }, 1000)
    } else {
      // Stop timer when not connected
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current)
        callTimerRef.current = null
      }
    }

    // Hide modal when idle (call ended)
    if (callStatus === 'idle') {
      setShowCallModal(false)
      setCallDuration(0)
    }

    return () => {
      if (callTimerRef.current) {
        clearInterval(callTimerRef.current)
      }
    }
  }, [callStatus])

  // Load messages from API on mount
  useEffect(() => {
    if (messagesData?.data) {
      setMessages(messagesData.data)
    }
  }, [messagesData, setMessages])

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Mark messages as read
  useEffect(() => {
    const unreadMessages = messages
      .filter(m => !m.isRead && m.sender?._id !== user?._id)
      .map(m => m._id)
    
    if (unreadMessages.length > 0) {
      markAsRead(unreadMessages)
    }
  }, [messages, user?._id, markAsRead])

  const handleSendMessage = (e) => {
    e.preventDefault()
    if (!messageInput.trim()) return
    
    sendMessage(messageInput)
    setMessageInput('')
    stopTyping()
  }

  const handleInputChange = (e) => {
    setMessageInput(e.target.value)
    if (e.target.value) {
      startTyping()
    } else {
      stopTyping()
    }
  }

  const handleStartCall = () => {
    if (otherParticipant?._id) {
      initiateCall(otherParticipant._id)
      setShowCallModal(true)
    }
  }

  const handleEndCall = () => {
    endCall()
    setShowCallModal(false)
    setCallDuration(0)
  }

  const handleRejectCall = () => {
    rejectCall()
    setShowCallModal(false)
  }

  const formatCallDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const formatDate = (dateString) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    } else {
      return date.toLocaleDateString('en-US', { 
        month: 'short', 
        day: 'numeric',
        year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined
      })
    }
  }

  // Group messages by date
  const groupedMessages = messages.reduce((groups, message) => {
    const date = formatDate(message.createdAt)
    if (!groups[date]) groups[date] = []
    groups[date].push(message)
    return groups
  }, {})

  return (
    <div className="flex flex-col h-full bg-background">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-card flex-shrink-0">
        <div className="flex items-center gap-3">
          <button 
            onClick={onBack}
            className="p-2 hover:bg-muted rounded-lg transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <span className="text-sm font-bold text-primary">
              {otherParticipant?.name?.split(' ').map(n => n[0]).join('') || '?'}
            </span>
          </div>
          <div>
            <h3 className="font-semibold text-foreground">{otherParticipant?.name || 'Participant'}</h3>
            <p className="text-xs text-muted-foreground">
              {callStatus === 'connected' ? (
                <span className="text-green-500">● On call</span>
              ) : callStatus === 'ringing' ? (
                <span className="text-yellow-500">● Calling...</span>
              ) : (
                'Consultation'
              )}
            </p>
          </div>
        </div>

        {/* Call Controls */}
        <div className="flex items-center gap-2">
          {callStatus === 'idle' && (
            <button
              onClick={handleStartCall}
              className="p-2 rounded-full bg-green-500 text-white hover:bg-green-600 transition-colors"
              title="Start voice call"
            >
              <Phone className="w-5 h-5" />
            </button>
          )}
          
          {(callStatus === 'ringing' || callStatus === 'connected') && (
            <>
              <button
                onClick={toggleMute}
                className={`p-2 rounded-full transition-colors ${
                  isMuted ? 'bg-red-500 text-white' : 'bg-muted text-foreground hover:bg-muted/80'
                }`}
                title={isMuted ? 'Unmute' : 'Mute'}
              >
                {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>
              <button
                onClick={() => endCall()}
                className="p-2 rounded-full bg-red-500 text-white hover:bg-red-600 transition-colors"
                title="End call"
              >
                <PhoneOff className="w-5 h-5" />
              </button>
            </>
          )}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-muted/20">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <p className="text-muted-foreground text-sm">No messages yet. Start the conversation!</p>
          </div>
        ) : (
          Object.entries(groupedMessages).map(([date, dateMessages]) => (
            <div key={date}>
              {/* Date divider */}
              <div className="flex items-center gap-2 my-4">
                <div className="flex-1 border-t border-border"></div>
                <span className="text-xs text-muted-foreground px-2">{date}</span>
                <div className="flex-1 border-t border-border"></div>
              </div>

              {/* Messages for this date */}
              <div className="space-y-3">
                {dateMessages.map((message) => {
                  const isOwn = message.sender?._id === user?._id
                  
                  return (
                    <div
                      key={message._id}
                      className={`flex ${isOwn ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[70%] rounded-2xl px-4 py-2 ${
                          isOwn
                            ? 'bg-primary text-primary-foreground rounded-br-md'
                            : 'bg-card text-foreground rounded-bl-md border border-border'
                        }`}
                      >
                        {!isOwn && (
                          <p className="text-xs font-medium mb-1 opacity-70">
                            {message.sender?.name}
                          </p>
                        )}
                        <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
                        <p className={`text-xs mt-1 ${isOwn ? 'text-primary-foreground/70' : 'text-muted-foreground'}`}>
                          {formatTime(message.createdAt)}
                          {isOwn && message.isRead && ' ✓✓'}
                        </p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))
        )}
        
        {/* Typing indicator */}
        {typingUsers.length > 0 && (
          <div className="flex justify-start">
            <div className="bg-card border border-border rounded-2xl px-4 py-2 rounded-bl-md">
              <div className="flex items-center gap-1">
                <span className="text-xs text-muted-foreground">
                  {typingUsers.map(u => u.name).join(', ')} is typing
                </span>
                <span className="flex gap-1">
                  <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                  <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                </span>
              </div>
            </div>
          </div>
        )}
        
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <form onSubmit={handleSendMessage} className="p-4 border-t border-border bg-card flex-shrink-0">
        <div className="flex gap-2">
          <input
            type="text"
            value={messageInput}
            onChange={handleInputChange}
            placeholder="Type a message..."
            className="flex-1 h-10 rounded-full border border-input bg-background px-4 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
          />
          <button
            type="submit"
            disabled={!messageInput.trim()}
            className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
      </form>

      {/* Call Modal (WhatsApp-style) */}
      {showCallModal && (callStatus === 'ringing' || callStatus === 'connected' || callStatus === 'incoming') && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 backdrop-blur-sm">
          <div className="bg-card rounded-2xl shadow-2xl p-8 w-80 text-center border border-border relative overflow-hidden">
            {/* Animated background rings for incoming/ringing */}
            {(callStatus === 'incoming' || callStatus === 'ringing') && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <div className="absolute w-32 h-32 rounded-full border-2 border-primary/30 animate-ping" style={{ animationDuration: '1.5s' }}></div>
                <div className="absolute w-48 h-48 rounded-full border-2 border-primary/20 animate-ping" style={{ animationDuration: '2s', animationDelay: '0.3s' }}></div>
                <div className="absolute w-64 h-64 rounded-full border-2 border-primary/10 animate-ping" style={{ animationDuration: '2.5s', animationDelay: '0.6s' }}></div>
              </div>
            )}
            
            {/* Participant Avatar */}
            <div className={`relative w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto mb-4 shadow-lg ${callStatus === 'incoming' ? 'animate-pulse' : ''}`}>
              <span className="text-3xl font-bold text-white">
                {callStatus === 'incoming' && incomingCall?.callerName
                  ? incomingCall.callerName.split(' ').map(n => n[0]).join('')
                  : otherParticipant?.name?.split(' ').map(n => n[0]).join('') || '?'}
              </span>
            </div>

            {/* Participant Name */}
            <h3 className="text-xl font-semibold text-foreground mb-2">
              {callStatus === 'incoming' && incomingCall?.callerName
                ? incomingCall.callerName
                : otherParticipant?.name || 'Participant'}
            </h3>

            {/* Call Status */}
            <div className="mb-6">
              {callStatus === 'incoming' && (
                <div className="flex items-center justify-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
                  </span>
                  <p className="text-sm text-green-500 font-medium">Incoming voice call...</p>
                </div>
              )}
              {callStatus === 'ringing' && (
                <div className="flex items-center justify-center gap-2">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-yellow-500"></span>
                  </span>
                  <p className="text-sm text-yellow-500 font-medium">Ringing...</p>
                </div>
              )}
              {callStatus === 'connected' && (
                <div className="flex items-center justify-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                  <p className="text-lg font-mono text-green-600">
                    {formatCallDuration(callDuration)}
                  </p>
                </div>
              )}
            </div>

            {/* Call Controls */}
            <div className="flex items-center justify-center gap-6">
              {callStatus === 'incoming' && (
                <>
                  <button
                    onClick={handleRejectCall}
                    className="w-16 h-16 rounded-full bg-red-500 text-white hover:bg-red-600 transition-all flex items-center justify-center shadow-lg hover:scale-110 animate-bounce"
                    style={{ animationDuration: '1s' }}
                    title="Decline call"
                  >
                    <PhoneOff className="w-7 h-7" />
                  </button>
                  <button
                    onClick={acceptCall}
                    className="w-16 h-16 rounded-full bg-green-500 text-white hover:bg-green-600 transition-all flex items-center justify-center shadow-lg hover:scale-110 animate-bounce"
                    style={{ animationDuration: '1s', animationDelay: '0.1s' }}
                    title="Accept call"
                  >
                    <Phone className="w-7 h-7" />
                  </button>
                </>
              )}
              
              {(callStatus === 'ringing' || callStatus === 'connected') && (
                <>
                  <button
                    onClick={toggleMute}
                    className={`w-14 h-14 rounded-full transition-all flex items-center justify-center shadow-lg hover:scale-110 ${
                      isMuted 
                        ? 'bg-red-500 text-white hover:bg-red-600' 
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                    title={isMuted ? 'Unmute' : 'Mute'}
                  >
                    {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                  </button>
                  <button
                    onClick={handleEndCall}
                    className="w-14 h-14 rounded-full bg-red-500 text-white hover:bg-red-600 transition-all flex items-center justify-center shadow-lg hover:scale-110"
                    title="End call"
                  >
                    <PhoneOff className="w-6 h-6" />
                  </button>
                </>
              )}
            </div>

            {/* Minimize button (only when connected) */}
            {callStatus === 'connected' && (
              <button
                onClick={() => setShowCallModal(false)}
                className="mt-6 text-sm text-muted-foreground hover:text-foreground transition-colors"
              >
                Continue chatting →
              </button>
            )}
          </div>
        </div>
      )}

      {/* Hidden audio element for remote audio playback */}
      <audio ref={remoteAudioRef} autoPlay playsInline />
    </div>
  )
}
