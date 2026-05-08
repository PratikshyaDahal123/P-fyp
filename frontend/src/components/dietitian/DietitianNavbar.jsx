import { useEffect, useRef, useState } from 'react'
import { Bell, Calendar, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { selectUser, updateUser } from '../../store/authSlice'
import ThemeToggle from '../ThemeToggle'
import {
  useGetNotificationsQuery,
  useGetUnreadCountQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
} from '../../services/notificationApi'
import { useSocket } from '../../store/SocketContext'
import { useGetMeQuery } from '../../services/authApi'

export default function DietitianNavbar() {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const [showDropdown, setShowDropdown] = useState(false)
  const dropdownRef = useRef(null)
  const { socket } = useSocket()

  const { data: meData, refetch: refetchMe } = useGetMeQuery(undefined, {
    skip: user?.role !== 'dietitian',
    refetchOnMountOrArgChange: true,
  })

  const { data: unreadData, refetch: refetchUnread } = useGetUnreadCountQuery(undefined, {
    skip: user?.role !== 'dietitian',
    refetchOnMountOrArgChange: true,
  })

  const { data: notifData, refetch: refetchNotifs } = useGetNotificationsQuery(
    { limit: 10 },
    {
      skip: user?.role !== 'dietitian',
      refetchOnMountOrArgChange: true,
    }
  )

  const [markAsRead] = useMarkAsReadMutation()
  const [markAllAsRead] = useMarkAllAsReadMutation()

  const unreadCount = unreadData?.data?.unreadCount || 0
  const notifications = notifData?.data?.notifications || []

  useEffect(() => {
    const latestUser = meData?.user || meData?.data
    if (!latestUser) return

    if (latestUser?.dietitianProfile?.isApproved !== user?.dietitianProfile?.isApproved) {
      dispatch(updateUser(latestUser))
    }
  }, [meData, user?.dietitianProfile?.isApproved, dispatch])

  useEffect(() => {
    if (!socket) return

    const handleNewNotification = (notification) => {
      refetchUnread()
      refetchNotifs()

      if (notification?.metadata?.event === 'dietitian_approved') {
        refetchMe()
      }
    }

    socket.on('notification:new', handleNewNotification)
    return () => socket.off('notification:new', handleNewNotification)
  }, [socket, refetchUnread, refetchNotifs, refetchMe])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const formatTime = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date

    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    return date.toLocaleDateString()
  }

  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id)
      refetchUnread()
      refetchNotifs()
    }
    setShowDropdown(false)
  }

  const handleMarkAllRead = async () => {
    await markAllAsRead()
    refetchUnread()
    refetchNotifs()
  }
  
  if (user?.role !== 'dietitian') return null

  return (
    <div className="bg-card border-b border-border px-4 py-2">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-foreground">Dietitian Portal</span>
          <div className="flex items-center gap-2">
            {!user?.dietitianProfile?.isApproved && (
              <span className="px-2 py-1 bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 text-xs rounded-full">
                Pending Approval
              </span>
            )}
          </div>
        </div>
        
        <nav className="flex items-center gap-4">
          <Link
            to="/dietitian/dashboard"
            className="text-sm text-muted-foreground hover:text-foreground font-medium transition-colors"
          >
            Dashboard
          </Link>
          <Link
            to="/dietitian/consultations"
            className="text-sm text-muted-foreground hover:text-foreground font-medium flex items-center gap-1 transition-colors"
          >
            <Calendar className="w-4 h-4" />
            Consultations
          </Link>
          <Link
            to="/dietitian/profile"
            className="text-sm text-muted-foreground hover:text-foreground font-medium flex items-center gap-1 transition-colors"
          >
            <Settings className="w-4 h-4" />
            Profile
          </Link>

          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setShowDropdown((prev) => !prev)}
              className="relative p-2 rounded-full hover:bg-muted/60 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-foreground/80" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4.5 h-4.5 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-semibold flex items-center justify-center">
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
                    notifications.map((notification) => (
                      <button
                        key={notification._id}
                        onClick={() => handleNotificationClick(notification)}
                        className={`w-full text-left p-3 border-b border-border/50 hover:bg-muted/50 transition-colors ${
                          !notification.isRead ? 'bg-primary/5' : ''
                        }`}
                      >
                        <p className={`text-sm font-medium ${!notification.isRead ? '' : 'text-muted-foreground'}`}>
                          {notification.title}
                        </p>
                        <p className="text-xs text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">{formatTime(notification.createdAt)}</p>
                      </button>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
          
          {/* Theme Toggle */}
          <div className="ml-2">
            <ThemeToggle />
          </div>
        </nav>
      </div>
    </div>
  )
}