import { useNavigate } from 'react-router-dom'
import { Phone, PhoneOff, User } from 'lucide-react'
import { useSocket } from '../store/SocketContext'

export default function IncomingCallModal() {
  const navigate = useNavigate()
  const { globalIncomingCall, acceptCall, rejectCall, activeCall, callDuration, endCall } = useSocket()

  // Format call duration
  const formatDuration = (seconds) => {
    const hrs = Math.floor(seconds / 3600)
    const mins = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    }
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const handleAccept = async () => {
    // Save consultationId before acceptCall clears globalIncomingCall
    const consultationId = globalIncomingCall?.consultationId
    await acceptCall()
    // Navigate to messages page with the consultation
    if (consultationId) {
      navigate(`/messages?consultation=${consultationId}`)
    }
  }

  const handleReject = () => {
    rejectCall()
  }

  const handleEndCall = () => {
    endCall()
  }

  // Show incoming call modal
  if (globalIncomingCall) {
    return (
      <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm">
        <div className="bg-card rounded-3xl p-8 max-w-sm w-full mx-4 shadow-2xl">
          {/* Animated rings */}
          <div className="relative w-32 h-32 mx-auto mb-6">
            <div className="absolute inset-0 rounded-full bg-primary/20 animate-ping" />
            <div className="absolute inset-2 rounded-full bg-primary/30 animate-ping animation-delay-200" />
            <div className="absolute inset-4 rounded-full bg-primary/40 animate-pulse" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center shadow-lg">
                <span className="text-3xl font-bold text-white">
                  {globalIncomingCall.callerName?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            </div>
          </div>

          {/* Caller info */}
          <div className="text-center mb-8">
            <h2 className="text-xl font-bold text-foreground mb-1">
              {globalIncomingCall.callerName || 'Unknown'}
            </h2>
            <p className="text-muted-foreground capitalize">
              {globalIncomingCall.callerRole === 'dietitian' ? 'Dietitian' : 'Patient'}
            </p>
            <p className="text-sm text-primary mt-2 animate-pulse">
              Incoming voice call...
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-center gap-8">
            {/* Reject */}
            <button
              onClick={handleReject}
              className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95"
            >
              <PhoneOff className="w-7 h-7 text-white" />
            </button>

            {/* Accept */}
            <button
              onClick={handleAccept}
              className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95 animate-bounce"
            >
              <Phone className="w-7 h-7 text-white" />
            </button>
          </div>

          {/* Swipe hint */}
          <p className="text-center text-xs text-muted-foreground mt-6">
            Tap to accept or reject
          </p>
        </div>
      </div>
    )
  }

  // Show active call overlay (mini version at top)
  if (activeCall) {
    return (
      <div className="fixed top-0 left-0 right-0 z-[100] bg-green-500 text-white py-2 px-4 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center">
            <Phone className="w-4 h-4" />
          </div>
          <div>
            <p className="font-medium text-sm">{activeCall.callerName || 'On Call'}</p>
            <p className="text-xs text-white/80">{formatDuration(callDuration)}</p>
          </div>
        </div>
        <button
          onClick={handleEndCall}
          className="px-4 py-1.5 bg-red-500 hover:bg-red-600 rounded-full text-sm font-medium transition-colors"
        >
          End
        </button>
      </div>
    )
  }

  return null
}
