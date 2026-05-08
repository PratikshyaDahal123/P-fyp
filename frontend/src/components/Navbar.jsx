import { useState, useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { Shield, Bell, Sun, Moon, Check, X, MessageSquare, Calendar, Trophy, CreditCard, AlertCircle } from 'lucide-react'
import { selectUser, selectIsLoggedIn, selectIsAdmin } from '../store/authSlice'
import nutriLogo from '../assets/NutriTrack_Logo.png'
import DietitianNavbar from './dietitian/DietitianNavbar'
import { useGetUnreadCountQuery, useGetNotificationsQuery, useMarkAsReadMutation, useMarkAllAsReadMutation } from '../services/notificationApi'
import { useTheme } from '../store/ThemeContext'
import { useSocket } from '../store/SocketContext'

const notificationIcons = {
  message: MessageSquare,
  consultation: Calendar,
  achievement: Trophy,
  subscription: CreditCard,
  system: AlertCircle,
  reminder: Bell,
  goal: Trophy,
}

export default function Navbar() {
  const user = useSelector(selectUser)
  const isLoggedIn = useSelector(selectIsLoggedIn)
  const isAdmin = useSelector(selectIsAdmin)
  const { isDark, toggleTheme } = useTheme()
  const { socket } = useSocket()
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)
  const navigate = useNavigate()
  
  const { data: unreadData, refetch: refetchUnread } = useGetUnreadCountQuery(undefined, {
    skip: !isLoggedIn || user?.role !== 'user',
    refetchOnMountOrArgChange: true,
  })
  
  const { data: notifData, refetch: refetchNotifs } = useGetNotificationsQuery(
    { limit: 10 },
    {
      skip: !isLoggedIn || user?.role !== 'user',
      refetchOnMountOrArgChange: true,
    }
  )
  
  const [markAsRead] = useMarkAsReadMutation()
  const [markAllAsRead] = useMarkAllAsReadMutation()
  
  const unreadCount = unreadData?.data?.unreadCount || 0
  const notifications = notifData?.data?.notifications || []

  // Listen for real-time notifications
  useEffect(() => {
    if (socket) {
      const handleNewNotification = () => {
        refetchUnread()
        refetchNotifs()
      }
      socket.on('notification:new', handleNewNotification)
      return () => socket.off('notification:new', handleNewNotification)
    }
  }, [socket, refetchUnread, refetchNotifs])

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) await markAsRead(notif._id)
    setShowDropdown(false)
    if (notif.actionUrl) navigate(notif.actionUrl)
  }

  const handleMarkAllRead = async () => {
    await markAllAsRead()
    refetchNotifs()
    refetchUnread()
  }

  const formatTime = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  return (
    <>
      <header className="border-b border-border bg-card/80 sticky top-0 z-10 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo */}
            <Link 
              to={isLoggedIn 
                ? (user?.role === 'dietitian' ? '/dietitian/dashboard' : '/dashboard') 
                : '/'
              } 
              className="hover:opacity-85 transition-opacity"
            >
              <img src={nutriLogo} alt="NutriTrack" className="h-9 w-auto" />
            </Link>

          {/* Right side */}
          {isLoggedIn ? (
            <div className="flex items-center gap-3">
              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-muted/60 transition-colors"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-yellow-500" />
                ) : (
                  <Moon className="w-5 h-5 text-foreground/80" />
                )}
              </button>

              {user?.role === 'user' && (
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setShowDropdown(!showDropdown)}
                    className="relative p-2 rounded-full hover:bg-muted/60 transition-colors"
                    aria-label="Notifications"
                  >
                    <Bell className="w-5 h-5 text-foreground/80" />
                    {unreadCount > 0 && (
                      <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center">
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </span>
                    )}
                  </button>
                  
                  {showDropdown && (
                    <div className="absolute right-0 mt-2 w-80 bg-card border border-border rounded-xl shadow-lg overflow-hidden z-50">
                      <div className="p-3 border-b border-border flex items-center justify-between">
                        <h3 className="font-semibold">Notifications</h3>
                        {unreadCount > 0 && (
                          <button 
                            onClick={handleMarkAllRead}
                            className="text-xs text-primary hover:underline"
                          >
                            Mark all read
                          </button>
                        )}
                      </div>
                      
                      <div className="max-h-80 overflow-y-auto">
                        {notifications.length === 0 ? (
                          <div className="p-6 text-center text-muted-foreground">
                            <Bell className="w-8 h-8 mx-auto mb-2 opacity-50" />
                            <p className="text-sm">No notifications</p>
                          </div>
                        ) : (
                          notifications.map((notif) => {
                            const Icon = notificationIcons[notif.type] || Bell
                            return (
                              <div
                                key={notif._id}
                                onClick={() => handleNotificationClick(notif)}
                                className={`p-3 border-b border-border/50 cursor-pointer hover:bg-muted/50 transition-colors ${
                                  !notif.isRead ? 'bg-primary/5' : ''
                                }`}
                              >
                                <div className="flex items-start gap-3">
                                  <Icon className="w-5 h-5 text-primary mt-0.5" />
                                  <div className="flex-1 min-w-0">
                                    <p className={`text-sm font-medium ${!notif.isRead ? '' : 'text-muted-foreground'}`}>
                                      {notif.title}
                                    </p>
                                    <p className="text-xs text-muted-foreground truncate">{notif.message}</p>
                                    <p className="text-xs text-muted-foreground mt-1">{formatTime(notif.createdAt)}</p>
                                  </div>
                                  {!notif.isRead && (
                                    <div className="w-2 h-2 rounded-full bg-primary" />
                                  )}
                                </div>
                              </div>
                            )
                          })
                        )}
                      </div>
                      
                      <Link
                        to="/notifications"
                        onClick={() => setShowDropdown(false)}
                        className="block p-3 text-center text-sm text-primary hover:bg-muted/50 transition-colors"
                      >
                        View all notifications
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* Admin Dashboard Link */}
              {isAdmin && (
                <>
                  <Link
                    to="/admin/dashboard"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm font-medium bg-purple-100 text-purple-700 hover:bg-purple-200 transition-colors"
                  >
                    <Shield className="w-4 h-4" />
                    <span className="hidden sm:inline">Admin</span>
                  </Link>
                  <div className="w-px h-5 bg-border" />
                </>
              )}
             

            </div>
          ) : (
            <div className="flex items-center gap-4">
              {/* Theme Toggle for non-logged in users */}
              <button
                onClick={toggleTheme}
                className="p-2 rounded-full hover:bg-muted/60 transition-colors"
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              >
                {isDark ? (
                  <Sun className="w-5 h-5 text-yellow-500" />
                ) : (
                  <Moon className="w-5 h-5 text-foreground/80" />
                )}
              </button>
              <Link
                to="/login"
                className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                Sign in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 bg-primary text-primary-foreground text-sm font-medium rounded-full hover:opacity-90 transition-all active:scale-95"
              >
                Get Started
              </Link>
            </div>
          )}
        </div>
      </div>
      </header>
      <DietitianNavbar />
    </>
  )
}
