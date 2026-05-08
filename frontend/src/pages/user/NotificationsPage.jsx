import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Bell, Check, CheckCheck, Trash2, MessageSquare, Calendar, Trophy, Crown, AlertCircle, Target, Clock } from 'lucide-react'
import {
  useGetNotificationsQuery,
  useMarkAsReadMutation,
  useMarkAllAsReadMutation,
  useDeleteNotificationMutation,
  useClearReadNotificationsMutation
} from '../../services/notificationApi'

const notificationIcons = {
  message: MessageSquare,
  consultation: Calendar,
  achievement: Trophy,
  subscription: Crown,
  system: AlertCircle,
  reminder: Clock,
  goal: Target
}

const notificationColors = {
  message: 'text-blue-500 bg-blue-500/10',
  consultation: 'text-purple-500 bg-purple-500/10',
  achievement: 'text-yellow-500 bg-yellow-500/10',
  subscription: 'text-emerald-500 bg-emerald-500/10',
  system: 'text-orange-500 bg-orange-500/10',
  reminder: 'text-cyan-500 bg-cyan-500/10',
  goal: 'text-green-500 bg-green-500/10'
}

export default function NotificationsPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const limit = 20
  
  const { data, isLoading, refetch } = useGetNotificationsQuery({ page, limit })
  const [markAsRead] = useMarkAsReadMutation()
  const [markAllAsRead] = useMarkAllAsReadMutation()
  const [deleteNotification] = useDeleteNotificationMutation()
  const [clearReadNotifications] = useClearReadNotificationsMutation()
  
  const notifications = data?.data?.notifications || []
  const pagination = data?.data?.pagination || {}
  
  const formatTime = (dateString) => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now - date
    
    if (diff < 60000) return 'Just now'
    if (diff < 3600000) return `${Math.floor(diff / 60000)}m ago`
    if (diff < 86400000) return `${Math.floor(diff / 3600000)}h ago`
    if (diff < 604800000) return `${Math.floor(diff / 86400000)}d ago`
    return date.toLocaleDateString()
  }
  
  const handleNotificationClick = async (notification) => {
    if (!notification.isRead) {
      await markAsRead(notification._id)
    }
    if (notification.actionUrl) {
      navigate(notification.actionUrl)
    }
  }
  
  const handleMarkAllRead = async () => {
    await markAllAsRead()
    refetch()
  }
  
  const handleClearRead = async () => {
    await clearReadNotifications()
    refetch()
  }
  
  const handleDelete = async (e, id) => {
    e.stopPropagation()
    await deleteNotification(id)
    refetch()
  }
  
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    )
  }
  
  return (
    <div className="max-w-3xl mx-auto p-4 space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-primary/10">
            <Bell className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">Notifications</h1>
            <p className="text-sm text-muted-foreground">Stay updated with your activity</p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          <button
            onClick={handleMarkAllRead}
            className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-muted transition-colors"
          >
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </button>
          <button
            onClick={handleClearRead}
            className="flex items-center gap-2 px-3 py-2 text-sm rounded-lg hover:bg-muted transition-colors text-muted-foreground"
          >
            <Trash2 className="w-4 h-4" />
            Clear read
          </button>
        </div>
      </div>
      
      {notifications.length === 0 ? (
        <div className="text-center py-12">
          <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium">No notifications</h3>
          <p className="text-muted-foreground">You're all caught up!</p>
        </div>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification) => {
            const IconComponent = notificationIcons[notification.type] || Bell
            const colorClass = notificationColors[notification.type] || 'text-gray-500 bg-gray-500/10'
            
            return (
              <div
                key={notification._id}
                onClick={() => handleNotificationClick(notification)}
                className={`flex items-start gap-4 p-4 rounded-xl cursor-pointer transition-all hover:scale-[1.01] ${
                  notification.isRead 
                    ? 'bg-card/50' 
                    : 'bg-card border-l-4 border-primary shadow-sm'
                }`}
              >
                <div className={`p-2 rounded-lg ${colorClass}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className={`font-medium ${notification.isRead ? 'text-muted-foreground' : ''}`}>
                      {notification.title}
                    </h3>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatTime(notification.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                    {notification.message}
                  </p>
                </div>
                
                <div className="flex items-center gap-2">
                  {!notification.isRead && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        markAsRead(notification._id)
                      }}
                      className="p-1.5 rounded-lg hover:bg-muted transition-colors"
                      title="Mark as read"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    onClick={(e) => handleDelete(e, notification._id)}
                    className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
            className="px-4 py-2 rounded-lg bg-muted hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-muted-foreground">
            Page {page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setPage(p => Math.min(pagination.totalPages, p + 1))}
            disabled={page === pagination.totalPages}
            className="px-4 py-2 rounded-lg bg-muted hover:bg-muted/80 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
