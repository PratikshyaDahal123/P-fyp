import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react'
import { io } from 'socket.io-client'
import { useSelector } from 'react-redux'
import { selectToken, selectUser } from './authSlice'

const SocketContext = createContext(null)

// Get the base URL for socket connection (without /api)
const getSocketUrl = () => {
  const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
  return apiUrl.replace(/\/api\/?$/, '')
}

// ICE servers for WebRTC
const iceServers = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
}

export function SocketProvider({ children }) {
  const [socket, setSocket] = useState(null)
  const [isConnected, setIsConnected] = useState(false)
  const [onlineUsers, setOnlineUsers] = useState(new Set())
  const token = useSelector(selectToken)
  const user = useSelector(selectUser)

  // Global call state
  const [globalIncomingCall, setGlobalIncomingCall] = useState(null)
  const [activeCall, setActiveCall] = useState(null)
  const [callDuration, setCallDuration] = useState(0)
  const callTimerRef = useRef(null)
  const ringtoneRef = useRef(null)
  
  // Global WebRTC refs
  const globalPeerConnectionRef = useRef(null)
  const globalLocalStreamRef = useRef(null)
  const globalRemoteAudioRef = useRef(null)

  // Ringtone functions
  const playRingtone = useCallback(() => {
    if (ringtoneRef.current) return
    
    const audioContext = new (window.AudioContext || window.webkitAudioContext)()
    const oscillator1 = audioContext.createOscillator()
    const oscillator2 = audioContext.createOscillator()
    const gainNode = audioContext.createGain()
    
    oscillator1.type = 'sine'
    oscillator2.type = 'sine'
    oscillator1.frequency.setValueAtTime(440, audioContext.currentTime)
    oscillator2.frequency.setValueAtTime(480, audioContext.currentTime)
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
    
    oscillator1.connect(gainNode)
    oscillator2.connect(gainNode)
    gainNode.connect(audioContext.destination)
    
    oscillator1.start()
    oscillator2.start()
    
    // Ring pattern: 1s on, 2s off
    const ringPattern = () => {
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime)
      setTimeout(() => {
        gainNode.gain.setValueAtTime(0, audioContext.currentTime)
      }, 1000)
    }
    
    ringPattern()
    const interval = setInterval(ringPattern, 3000)
    
    ringtoneRef.current = { audioContext, oscillator1, oscillator2, interval }
  }, [])

  const stopRingtone = useCallback(() => {
    if (ringtoneRef.current) {
      const { audioContext, oscillator1, oscillator2, interval } = ringtoneRef.current
      clearInterval(interval)
      try {
        oscillator1.stop()
        oscillator2.stop()
        audioContext.close()
      } catch (e) {}
      ringtoneRef.current = null
    }
  }, [])

  // Start call duration timer
  const startCallTimer = useCallback(() => {
    setCallDuration(0)
    callTimerRef.current = setInterval(() => {
      setCallDuration(prev => prev + 1)
    }, 1000)
  }, [])

  // Stop call duration timer
  const stopCallTimer = useCallback(() => {
    if (callTimerRef.current) {
      clearInterval(callTimerRef.current)
      callTimerRef.current = null
    }
  }, [])

  // Cleanup WebRTC
  const cleanupWebRTC = useCallback(() => {
    if (globalLocalStreamRef.current) {
      globalLocalStreamRef.current.getTracks().forEach(track => track.stop())
      globalLocalStreamRef.current = null
    }
    if (globalPeerConnectionRef.current) {
      globalPeerConnectionRef.current.close()
      globalPeerConnectionRef.current = null
    }
  }, [])

  // Accept incoming call with WebRTC handling
  const acceptCall = useCallback(async () => {
    if (!socket || !globalIncomingCall) return
    
    stopRingtone()
    console.log('Accepting call, offer:', globalIncomingCall.offer ? 'present' : 'missing')
    
    try {
      // Get local audio stream
      console.log('Requesting microphone access...')
      globalLocalStreamRef.current = await navigator.mediaDevices.getUserMedia({ 
        audio: true, 
        video: false 
      })
      console.log('Microphone access granted')
      
      // Create peer connection
      globalPeerConnectionRef.current = new RTCPeerConnection(iceServers)
      console.log('Peer connection created')
      
      // Add local tracks
      globalLocalStreamRef.current.getTracks().forEach(track => {
        globalPeerConnectionRef.current.addTrack(track, globalLocalStreamRef.current)
        console.log('Added local track:', track.kind)
      })
      
      // Handle remote tracks - create audio element
      globalPeerConnectionRef.current.ontrack = (event) => {
        console.log('Remote track received!', event.streams[0])
        if (!globalRemoteAudioRef.current) {
          globalRemoteAudioRef.current = new Audio()
          globalRemoteAudioRef.current.autoplay = true
        }
        globalRemoteAudioRef.current.srcObject = event.streams[0]
        globalRemoteAudioRef.current.play()
          .then(() => console.log('Audio playback started'))
          .catch(e => console.error('Audio play error:', e))
      }
      
      // Handle ICE candidates
      globalPeerConnectionRef.current.onicecandidate = (event) => {
        if (event.candidate) {
          console.log('Sending ICE candidate to caller')
          socket.emit('webrtc:ice-candidate', {
            consultationId: globalIncomingCall.consultationId,
            candidate: event.candidate,
            targetUserId: globalIncomingCall.callerId
          })
        }
      }
      
      // Handle connection state
      globalPeerConnectionRef.current.onconnectionstatechange = () => {
        console.log('Connection state:', globalPeerConnectionRef.current?.connectionState)
      }
      
      globalPeerConnectionRef.current.oniceconnectionstatechange = () => {
        console.log('ICE connection state:', globalPeerConnectionRef.current?.iceConnectionState)
      }
      
      // Process the offer from the caller
      if (globalIncomingCall.offer) {
        console.log('Setting remote description from offer...')
        await globalPeerConnectionRef.current.setRemoteDescription(
          new RTCSessionDescription(globalIncomingCall.offer)
        )
        console.log('Remote description set')
        
        // Create and send answer
        console.log('Creating answer...')
        const answer = await globalPeerConnectionRef.current.createAnswer()
        await globalPeerConnectionRef.current.setLocalDescription(answer)
        console.log('Local description set, sending answer to caller')
        
        socket.emit('webrtc:answer', {
          consultationId: globalIncomingCall.consultationId,
          answer,
          targetUserId: globalIncomingCall.callerId
        })
      } else {
        console.error('No offer in incoming call data!')
      }
      
      // Signal call acceptance
      socket.emit('call:accept', { consultationId: globalIncomingCall.consultationId })
      
      setActiveCall({
        ...globalIncomingCall,
        status: 'connected',
        startTime: Date.now()
      })
      startCallTimer()
      setGlobalIncomingCall(null)
    } catch (error) {
      console.error('Error accepting call:', error)
      cleanupWebRTC()
    }
  }, [socket, globalIncomingCall, stopRingtone, startCallTimer, cleanupWebRTC])

  // Reject incoming call
  const rejectCall = useCallback(() => {
    if (!socket || !globalIncomingCall) return
    
    stopRingtone()
    socket.emit('call:end', { 
      consultationId: globalIncomingCall.consultationId,
      reason: 'rejected'
    })
    setGlobalIncomingCall(null)
  }, [socket, globalIncomingCall, stopRingtone])

  // End active call
  const endCall = useCallback(() => {
    if (!socket || !activeCall) return
    
    stopCallTimer()
    cleanupWebRTC()
    socket.emit('call:end', { 
      consultationId: activeCall.consultationId,
      reason: 'ended'
    })
    setActiveCall(null)
    setCallDuration(0)
  }, [socket, activeCall, stopCallTimer, cleanupWebRTC])

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect()
        setSocket(null)
        setIsConnected(false)
      }
      return
    }

    const socketUrl = getSocketUrl()
    console.log('Connecting to socket server:', socketUrl)
    
    const socketInstance = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    })

    socketInstance.on('connect', () => {
      console.log('Socket connected:', socketInstance.id)
      setIsConnected(true)
    })

    socketInstance.on('disconnect', (reason) => {
      console.log('Socket disconnected:', reason)
      setIsConnected(false)
    })

    socketInstance.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message)
      setIsConnected(false)
    })

    // Track online users
    socketInstance.on('user:online', ({ userId, online }) => {
      setOnlineUsers(prev => {
        const newSet = new Set(prev)
        if (online) {
          newSet.add(userId)
        } else {
          newSet.delete(userId)
        }
        return newSet
      })
    })

    // GLOBAL CALL LISTENERS - These work regardless of current page
    socketInstance.on('call:incoming', (data) => {
      console.log('Incoming call:', data)
      setGlobalIncomingCall(data)
      playRingtone()
    })

    socketInstance.on('call:accepted', (data) => {
      console.log('Call accepted:', data)
      stopRingtone()
    })

    socketInstance.on('call:ended', (data) => {
      console.log('Call ended:', data)
      stopRingtone()
      stopCallTimer()
      cleanupWebRTC()
      setGlobalIncomingCall(null)
      setActiveCall(null)
      setCallDuration(0)
    })

    // WebRTC signaling - Answer (for caller)
    socketInstance.on('webrtc:answer', async ({ answer }) => {
      console.log('Received WebRTC answer from callee')
      try {
        if (globalPeerConnectionRef.current) {
          console.log('Setting remote description from answer...')
          await globalPeerConnectionRef.current.setRemoteDescription(
            new RTCSessionDescription(answer)
          )
          console.log('Remote description set successfully')
        } else {
          console.error('No peer connection available to set answer!')
        }
      } catch (error) {
        console.error('Error handling answer:', error)
      }
    })

    // WebRTC signaling - ICE Candidate
    socketInstance.on('webrtc:ice-candidate', async ({ candidate }) => {
      console.log('Received ICE candidate')
      try {
        if (globalPeerConnectionRef.current && candidate) {
          await globalPeerConnectionRef.current.addIceCandidate(
            new RTCIceCandidate(candidate)
          )
          console.log('ICE candidate added')
        }
      } catch (error) {
        console.error('Error handling ICE candidate:', error)
      }
    })

    setSocket(socketInstance)

    return () => {
      stopRingtone()
      stopCallTimer()
      cleanupWebRTC()
      socketInstance.disconnect()
    }
  }, [token, user, playRingtone, stopRingtone, stopCallTimer, cleanupWebRTC])

  const value = {
    socket,
    isConnected,
    onlineUsers,
    isUserOnline: useCallback((userId) => onlineUsers.has(userId), [onlineUsers]),
    // Global call state
    globalIncomingCall,
    setGlobalIncomingCall,
    activeCall,
    callDuration,
    acceptCall,
    rejectCall,
    endCall,
    setActiveCall,
    startCallTimer,
    stopCallTimer,
    // Global WebRTC refs for calls initiated from ConsultationRoom
    globalPeerConnectionRef,
    globalLocalStreamRef,
    globalRemoteAudioRef,
    cleanupWebRTC,
  }

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  )
}

export function useSocket() {
  const context = useContext(SocketContext)
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider')
  }
  return context
}

// Custom hook for consultation chat
export function useConsultationChat(consultationId) {
  const { socket, isConnected } = useSocket()
  const [messages, setMessages] = useState([])
  const [typingUsers, setTypingUsers] = useState([])
  const [participants, setParticipants] = useState([])
  const typingTimeoutRef = useRef(null)

  useEffect(() => {
    if (!socket || !isConnected || !consultationId) return

    // Join consultation room
    socket.emit('consultation:join', consultationId)

    // Message handlers
    const handleNewMessage = (message) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.some(m => m._id === message._id)) return prev
        return [...prev, message]
      })
    }

    const handleReadReceipt = ({ messageIds }) => {
      setMessages(prev => prev.map(msg => 
        messageIds.includes(msg._id) ? { ...msg, isRead: true } : msg
      ))
    }

    const handleTypingUpdate = ({ userId, name, isTyping }) => {
      setTypingUsers(prev => {
        if (isTyping) {
          return prev.some(u => u.userId === userId) ? prev : [...prev, { userId, name }]
        } else {
          return prev.filter(u => u.userId !== userId)
        }
      })
    }

    const handleUserJoined = ({ userId, name, role }) => {
      setParticipants(prev => {
        if (prev.some(p => p.userId === userId)) return prev
        return [...prev, { userId, name, role }]
      })
    }

    const handleUserLeft = ({ userId }) => {
      setParticipants(prev => prev.filter(p => p.userId !== userId))
      setTypingUsers(prev => prev.filter(u => u.userId !== userId))
    }

    socket.on('message:received', handleNewMessage)
    socket.on('message:readReceipt', handleReadReceipt)
    socket.on('typing:update', handleTypingUpdate)
    socket.on('user:joined', handleUserJoined)
    socket.on('user:left', handleUserLeft)

    return () => {
      socket.emit('consultation:leave', consultationId)
      socket.off('message:received', handleNewMessage)
      socket.off('message:readReceipt', handleReadReceipt)
      socket.off('typing:update', handleTypingUpdate)
      socket.off('user:joined', handleUserJoined)
      socket.off('user:left', handleUserLeft)
    }
  }, [socket, isConnected, consultationId])

  const sendMessage = useCallback((content, messageType = 'text') => {
    if (!socket || !consultationId || !content.trim()) return
    
    socket.emit('message:send', {
      consultationId,
      content: content.trim(),
      messageType
    })
  }, [socket, consultationId])

  const markAsRead = useCallback((messageIds) => {
    if (!socket || !consultationId || !messageIds.length) return
    
    socket.emit('message:read', {
      consultationId,
      messageIds
    })
  }, [socket, consultationId])

  const startTyping = useCallback(() => {
    if (!socket || !consultationId) return
    
    socket.emit('typing:start', consultationId)
    
    // Auto-stop typing after 2 seconds
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing:stop', consultationId)
    }, 2000)
  }, [socket, consultationId])

  const stopTyping = useCallback(() => {
    if (!socket || !consultationId) return
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current)
    }
    socket.emit('typing:stop', consultationId)
  }, [socket, consultationId])

  return {
    messages,
    setMessages,
    typingUsers,
    participants,
    sendMessage,
    markAsRead,
    startTyping,
    stopTyping
  }
}

// Custom hook for voice calls
export function useVoiceCall(consultationId) {
  const { 
    socket, 
    isConnected, 
    globalIncomingCall, 
    setActiveCall, 
    startCallTimer, 
    stopCallTimer,
    globalPeerConnectionRef,
    globalLocalStreamRef,
    globalRemoteAudioRef,
    cleanupWebRTC
  } = useSocket()
  const [callStatus, setCallStatus] = useState('idle') // idle, ringing, incoming, connected, ended
  const [incomingCall, setIncomingCall] = useState(null)
  const [remoteUserId, setRemoteUserId] = useState(null)
  const [isMuted, setIsMuted] = useState(false)
  
  // Use a local ref for the remote audio element in ConsultationRoom
  const remoteAudioRef = useRef(null)
  
  // Sync with global incoming call state
  useEffect(() => {
    if (globalIncomingCall && globalIncomingCall.consultationId === consultationId) {
      setIncomingCall(globalIncomingCall)
      setRemoteUserId(globalIncomingCall.callerId)
      setCallStatus('incoming')
    }
  }, [globalIncomingCall, consultationId])

  const createPeerConnection = useCallback(async (targetUserId) => {
    // Get local audio stream
    if (!globalLocalStreamRef.current) {
      globalLocalStreamRef.current = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
    }

    // Create peer connection
    globalPeerConnectionRef.current = new RTCPeerConnection(iceServers)

    // Add local tracks
    globalLocalStreamRef.current.getTracks().forEach(track => {
      globalPeerConnectionRef.current.addTrack(track, globalLocalStreamRef.current)
    })

    // Handle remote tracks
    globalPeerConnectionRef.current.ontrack = (event) => {
      console.log('Remote track received in useVoiceCall')
      // Create audio element if doesn't exist
      if (!globalRemoteAudioRef.current) {
        globalRemoteAudioRef.current = new Audio()
        globalRemoteAudioRef.current.autoplay = true
      }
      globalRemoteAudioRef.current.srcObject = event.streams[0]
      globalRemoteAudioRef.current.play().catch(e => console.error('Audio play error:', e))
      
      // Also set on local ref if available
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0]
        remoteAudioRef.current.play().catch(console.error)
      }
    }

    // Handle ICE candidates
    globalPeerConnectionRef.current.onicecandidate = (event) => {
      if (event.candidate && targetUserId && socket) {
        socket.emit('webrtc:ice-candidate', {
          consultationId,
          candidate: event.candidate,
          targetUserId
        })
      }
    }

    // Handle connection state
    globalPeerConnectionRef.current.onconnectionstatechange = () => {
      const state = globalPeerConnectionRef.current?.connectionState
      console.log('Connection state:', state)
      if (state === 'disconnected' || state === 'failed') {
        endCall('disconnected')
      } else if (state === 'connected') {
        setCallStatus('connected')
      }
    }
  }, [consultationId, socket, globalPeerConnectionRef, globalLocalStreamRef, globalRemoteAudioRef])

  const endCall = useCallback((reason = 'ended') => {
    if (socket && consultationId) {
      socket.emit('call:end', {
        consultationId,
        reason
      })
    }
    
    cleanupWebRTC()
    setCallStatus('idle')
    setIncomingCall(null)
    setRemoteUserId(null)
    setIsMuted(false)
  }, [socket, consultationId, cleanupWebRTC])

  useEffect(() => {
    if (!socket || !isConnected) return

    // Call status handlers
    const handleCallRinging = () => {
      setCallStatus('ringing')
    }

    const handleCallAccepted = ({ acceptedBy }) => {
      setCallStatus('connected')
      setRemoteUserId(acceptedBy)
    }

    const handleCallEnded = () => {
      cleanupWebRTC()
      setCallStatus('ended')
      setIncomingCall(null)
      setRemoteUserId(null)
      setTimeout(() => setCallStatus('idle'), 2000)
    }

    socket.on('call:ringing', handleCallRinging)
    socket.on('call:accepted', handleCallAccepted)
    socket.on('call:ended', handleCallEnded)

    return () => {
      socket.off('call:ringing', handleCallRinging)
      socket.off('call:accepted', handleCallAccepted)
      socket.off('call:ended', handleCallEnded)
    }
  }, [socket, isConnected, cleanupWebRTC])

  const initiateCall = useCallback(async (targetUserId) => {
    if (!socket || !consultationId) return
    
    try {
      console.log('Initiating call to:', targetUserId)
      setRemoteUserId(targetUserId)
      setCallStatus('ringing')
      
      await createPeerConnection(targetUserId)
      console.log('Peer connection created for call')
      
      const offer = await globalPeerConnectionRef.current.createOffer()
      await globalPeerConnectionRef.current.setLocalDescription(offer)
      console.log('Offer created, sending call:initiate')
      
      // Send call initiate with the offer included
      socket.emit('call:initiate', {
        consultationId,
        calleeId: targetUserId,
        offer // Include offer so it arrives with call:incoming
      })
    } catch (error) {
      console.error('Error initiating call:', error)
      setCallStatus('idle')
    }
  }, [socket, consultationId, createPeerConnection, globalPeerConnectionRef])

  const acceptCall = useCallback(async () => {
    // This hook's acceptCall is for local use in ConsultationRoom
    // The global acceptCall in SocketProvider handles WebRTC
    const callData = incomingCall || globalIncomingCall
    if (!socket || !consultationId || !callData) return
    
    try {
      // If we have an offer, set up WebRTC
      if (callData.offer && !globalPeerConnectionRef.current) {
        await createPeerConnection(callData.callerId)
        await globalPeerConnectionRef.current.setRemoteDescription(
          new RTCSessionDescription(callData.offer)
        )
        
        const answer = await globalPeerConnectionRef.current.createAnswer()
        await globalPeerConnectionRef.current.setLocalDescription(answer)
        
        socket.emit('webrtc:answer', {
          consultationId,
          answer,
          targetUserId: callData.callerId
        })
      }
      
      socket.emit('call:accept', { consultationId })
      setCallStatus('connected')
      setIncomingCall(null)
    } catch (error) {
      console.error('Error accepting call:', error)
    }
  }, [socket, consultationId, incomingCall, globalIncomingCall, createPeerConnection, globalPeerConnectionRef])

  const rejectCall = useCallback(() => {
    if (!socket || !consultationId) return
    
    socket.emit('call:end', {
      consultationId,
      reason: 'rejected'
    })
    
    cleanupWebRTC()
    setCallStatus('idle')
    setIncomingCall(null)
  }, [socket, consultationId, cleanupWebRTC])

  const toggleMute = useCallback(() => {
    if (globalLocalStreamRef.current) {
      const audioTrack = globalLocalStreamRef.current.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled
        setIsMuted(!audioTrack.enabled)
        return !audioTrack.enabled
      }
    }
    return false
  }, [globalLocalStreamRef])

  return {
    callStatus,
    incomingCall,
    isMuted,
    remoteAudioRef,
    initiateCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute
  }
}

export default SocketContext
