import { useState, useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { MessageCircle } from 'lucide-react'
import ChatPopover from './ChatPopover'

export default function FloatingChatButton() {
  const location = useLocation()
  const [isOpen, setIsOpen] = useState(false)
  
  // Listen for custom event to open chat from anywhere
  useEffect(() => {
    const handleToggle = () => setIsOpen(true)
    window.addEventListener('toggleChat', handleToggle)
    return () => window.removeEventListener('toggleChat', handleToggle)
  }, [])
  
  // Don't show on chat page, landing/auth pages, or admin pages
  if (location.pathname === '/chat' || 
      location.pathname === '/' || 
      location.pathname === '/login' || 
      location.pathname === '/register' ||
      location.pathname.startsWith('/admin')) {
    return null
  }

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-gradient-to-br from-primary to-accent text-white shadow-lg hover:shadow-xl hover:scale-110 transition-all duration-200 flex items-center justify-center z-50 group"
        title="AI Nutrition Assistant"
      >
        <MessageCircle className="w-5 h-5 sm:w-6 sm:h-6" />
        
        {/* Pulse animation */}
        {!isOpen && (
          <span className="absolute inset-0 rounded-full bg-primary animate-ping opacity-20" />
        )}
        
        {/* Tooltip */}
        {!isOpen && (
          <div className="absolute bottom-full right-0 mb-2 px-3 py-1.5 bg-card border border-border rounded-lg shadow-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
            <p className="text-xs font-medium text-foreground">AI Assistant</p>
          </div>
        )}
      </button>

      <ChatPopover isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  )
}
