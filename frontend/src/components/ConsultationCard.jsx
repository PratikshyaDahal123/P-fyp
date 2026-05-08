import { Calendar, Clock, User, MapPin, Phone, Video, MessageSquare, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function ConsultationCard({ 
  consultation, 
  viewType = 'client', // 'client' or 'dietitian'
  onAction = null 
}) {
  const getStatusIcon = (status) => {
    switch (status) {
      case 'pending': return <AlertCircle className="w-4 h-4 text-yellow-500" />
      case 'confirmed': return <CheckCircle className="w-4 h-4 text-blue-500" />
      case 'completed': return <CheckCircle className="w-4 h-4 text-green-500" />
      case 'rejected': return <XCircle className="w-4 h-4 text-red-500" />
      case 'cancelled': return <XCircle className="w-4 h-4 text-gray-500" />
      default: return null
    }
  }

  const getStatusBadge = (status) => {
    const variants = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
      confirmed: 'bg-blue-100 text-blue-800 border-blue-200',
      completed: 'bg-green-100 text-green-800 border-green-200',
      rejected: 'bg-red-100 text-red-800 border-red-200',
      cancelled: 'bg-gray-100 text-gray-800 border-gray-200'
    }
    return `px-2 py-1 rounded-full text-xs font-medium border ${variants[status] || variants.pending}`
  }

  const getConsultationTypeIcon = (type) => {
    switch (type) {
      case 'video': return <Video className="w-4 h-4" />
      case 'phone': return <Phone className="w-4 h-4" />
      case 'in-person': return <MapPin className="w-4 h-4" />
      default: return <MessageSquare className="w-4 h-4" />
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatTime = (timeString) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const displayPerson = viewType === 'client' ? consultation.dietitian : consultation.user
  const displayTitle = viewType === 'client' ? 'Dietitian' : 'Client'

  return (
    <div className="border border-border rounded-lg p-4 hover:bg-muted/50 transition-colors">
      <div className="flex items-start justify-between gap-4">
        {/* Person Info and Details */}
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
              <User className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <h3 className="font-medium text-foreground">{displayPerson?.name}</h3>
              <p className="text-sm text-muted-foreground">{displayTitle}</p>
            </div>
          </div>

          {/* Consultation Details */}
          <div className="space-y-2 mb-3">
            <div className="flex items-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                {getConsultationTypeIcon(consultation.type)}
                <span className="capitalize">{consultation.type || 'chat'}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                <span>{formatDate(consultation.date)}</span>
              </div>
              <div className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                <span>{formatTime(consultation.startTime)}</span>
              </div>
            </div>
            
            {consultation.reason && (
              <p className="text-sm text-muted-foreground">
                <span className="font-medium">Reason:</span> {consultation.reason}
              </p>
            )}
          </div>
        </div>

        {/* Status and Actions */}
        <div className="flex flex-col items-end gap-3">
          <div className="flex items-center gap-2">
            <span className={getStatusBadge(consultation.status)}>
              {consultation.status.charAt(0).toUpperCase() + consultation.status.slice(1)}
            </span>
            {consultation.fee && (
              <span className="text-sm font-medium text-foreground">${consultation.fee}</span>
            )}
          </div>

          <div className="flex gap-2">
            {/* Dietitian-specific actions */}
            {viewType === 'dietitian' && consultation.status === 'pending' && onAction && (
              <>
                <button
                  onClick={() => onAction(consultation._id, 'confirm')}
                  className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
                >
                  Accept
                </button>
                <button
                  onClick={() => onAction(consultation._id, 'reject')}
                  className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors"
                >
                  Reject
                </button>
              </>
            )}

            {viewType === 'dietitian' && consultation.status === 'confirmed' && onAction && (
              <button
                onClick={() => onAction(consultation._id, 'complete')}
                className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
              >
                Complete
              </button>
            )}

            <Link
              to={`/consultations/${consultation._id}`}
              className="px-3 py-1 bg-muted text-muted-foreground text-xs rounded hover:bg-muted/80 transition-colors"
            >
              View
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}