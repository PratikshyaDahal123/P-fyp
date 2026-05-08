import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectUser, updateUser } from '../../store/authSlice'
import { useGetMyConsultationsQuery } from '../../services/dietitianApi'
import { useGetMeQuery } from '../../services/authApi'
import { useRespondToBookingMutation, useCompleteConsultationMutation } from '../../services/consultationApi'
import { 
  Calendar, Clock, User, MapPin, Phone, MessageSquare, 
  CheckCircle, XCircle, AlertCircle, Search, Eye 
} from 'lucide-react'
import { Link } from 'react-router-dom'
import DietitianSidebar from '../../components/dietitian/DietitianSidebar'
import DietitianNavbar from '../../components/dietitian/DietitianNavbar'
import ConsultationRoom from '../../components/ConsultationRoom'

export default function DietitianConsultations() {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const [statusFilter, setStatusFilter] = useState('all')
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedConsultation, setSelectedConsultation] = useState(null)
  const [actionNotes, setActionNotes] = useState('')
  const [activeConsultation, setActiveConsultation] = useState(null)

  // Fetch latest user data to check approval status
  const { data: meData } = useGetMeQuery(undefined, {
    pollingInterval: 10000, // Poll every 10 seconds for approval status updates
  })

  // Update Redux state when user data changes
  useEffect(() => {
    const newUser = meData?.user || meData?.data
    if (newUser && newUser.dietitianProfile?.isApproved !== user?.dietitianProfile?.isApproved) {
      console.log('Approval status changed! Updating user...', newUser.dietitianProfile?.isApproved)
      dispatch(updateUser(newUser))
    }
  }, [meData, user?.dietitianProfile?.isApproved, dispatch])

  const { data: consultationsData, isLoading, refetch } = useGetMyConsultationsQuery({ 
    status: statusFilter === 'all' ? undefined : statusFilter 
  })
  const [respondToBooking] = useRespondToBookingMutation()
  const [completeConsultation] = useCompleteConsultationMutation()

  const consultations = consultationsData?.data || []

  // Filter consultations based on search term
  const filteredConsultations = consultations.filter(consultation =>
    consultation.user?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    consultation.reason?.toLowerCase().includes(searchTerm.toLowerCase())
  )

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
      case 'phone': return <Phone className="w-4 h-4" />
      case 'in-person': return <MapPin className="w-4 h-4" />
      default: return <MessageSquare className="w-4 h-4" />
    }
  }

  const handleRespond = async (consultationId, status) => {
    try {
      console.log('Responding to booking:', consultationId, 'with status:', status)
      const result = await respondToBooking({
        id: consultationId,
        status,
        notes: actionNotes
      }).unwrap()
      console.log('Response result:', result)
      setSelectedConsultation(null)
      setActionNotes('')
      refetch()
    } catch (error) {
      console.error('Failed to respond to booking:', error)
      alert('Failed to respond: ' + (error.data?.message || error.message))
    }
  }

  const handleComplete = async (consultationId) => {
    try {
      await completeConsultation({
        id: consultationId,
        notes: actionNotes
      }).unwrap()
      setSelectedConsultation(null)
      setActionNotes('')
      refetch()
    } catch (error) {
      console.error('Failed to complete consultation:', error)
    }
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    })
  }

  const formatTime = (timeString) => {
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  // If active consultation, show the chat room
  if (activeConsultation) {
    return (
      <div className="h-screen bg-background flex overflow-hidden">
        <DietitianSidebar />
        <main className="flex-1 ml-64 overflow-hidden">
          <ConsultationRoom
            consultation={activeConsultation}
            otherParticipant={activeConsultation.user}
            onBack={() => setActiveConsultation(null)}
          />
        </main>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <DietitianNavbar />
      <div className="flex">
        <DietitianSidebar />
        <main className="flex-1 ml-64 p-8">
        {/* Pending Approval Banner */}
        {!user?.dietitianProfile?.isApproved && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-yellow-600 flex-shrink-0" />
            <div>
              <h3 className="font-semibold text-yellow-800">Profile Pending Approval</h3>
              <p className="text-sm text-yellow-700">
                Your dietitian profile is awaiting admin approval. You won't receive new consultations until approved.
              </p>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
            <Link to="/dietitian/dashboard" className="hover:underline">Dashboard</Link>
            <span>/</span>
            <span>Consultations</span>
          </div>
          <h1 className="text-3xl font-bold text-foreground mb-2">My Consultations</h1>
          <p className="text-muted-foreground">
            Manage your client appointments and consultations.
          </p>
        </div>

        {/* Filters and Search */}
        <div className="bg-card border border-border rounded-lg p-6 mb-6">
          <div className="flex flex-col sm:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by client name or reason..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 w-full rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
              />
            </div>

            {/* Status Filter */}
            <div className="flex gap-2">
              {['all', 'pending', 'confirmed', 'completed'].map((status) => (
                <button
                  key={status}
                  onClick={() => setStatusFilter(status)}
                  className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    statusFilter === status
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Consultations List */}
        <div className="bg-card border border-border rounded-lg">
          <div className="p-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : filteredConsultations.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  {searchTerm ? 'No consultations match your search' : 'No consultations found'}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredConsultations.map((consultation) => (
                  <div
                    key={consultation._id}
                    className="border border-border rounded-lg p-6 hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                      {/* Client Info */}
                      <div className="flex items-center gap-4 flex-1">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center">
                            <User className="w-6 h-6 text-muted-foreground" />
                          </div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-foreground truncate">{consultation.user?.name}</h3>
                          <p className="text-sm text-muted-foreground truncate">{consultation.user?.email}</p>
                          <div className="flex items-center gap-4 mt-2 text-sm text-muted-foreground">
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
                              <span>{formatTime(consultation.startTime)} - {formatTime(consultation.endTime)}</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Consultation Details */}
                      <div className="flex-1">
                        <div className="text-sm">
                          <span className="font-medium text-foreground">Reason:</span>
                          <p className="text-muted-foreground mt-1">{consultation.reason || 'General consultation'}</p>
                        </div>
                        {consultation.notes && (
                          <div className="text-sm mt-2">
                            <span className="font-medium text-foreground">Notes:</span>
                            <p className="text-muted-foreground mt-1">{consultation.notes}</p>
                          </div>
                        )}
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
                          {consultation.status === 'pending' && (
                            <>
                              <button
                                onClick={() => setSelectedConsultation({ ...consultation, action: 'confirm' })}
                                className="px-3 py-1.5 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 transition-colors"
                              >
                                Accept
                              </button>
                              <button
                                onClick={() => setSelectedConsultation({ ...consultation, action: 'reject' })}
                                className="px-3 py-1.5 bg-red-600 text-white rounded-md text-sm hover:bg-red-700 transition-colors"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          
                          {consultation.status === 'confirmed' && (
                            <>
                              <button
                                onClick={() => setActiveConsultation(consultation)}
                                className="px-3 py-1.5 bg-primary text-white rounded-md text-sm hover:bg-primary/90 transition-colors inline-flex items-center gap-1"
                              >
                                <MessageSquare className="w-3 h-3" />
                                Start Session
                              </button>
                              <button
                                onClick={() => setSelectedConsultation({ ...consultation, action: 'complete' })}
                                className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
                              >
                                Complete
                              </button>
                            </>
                          )}

                          <Link
                            to={`/consultations/${consultation._id}`}
                            className="px-3 py-1.5 bg-muted text-muted-foreground rounded-md text-sm hover:bg-muted/80 transition-colors inline-flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            View
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Action Modal */}
        {selectedConsultation && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card border border-border rounded-lg max-w-md w-full p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                {selectedConsultation.action === 'confirm' && 'Accept Consultation'}
                {selectedConsultation.action === 'reject' && 'Reject Consultation'}
                {selectedConsultation.action === 'complete' && 'Complete Consultation'}
              </h3>
              
              <p className="text-muted-foreground mb-4">
                Client: {selectedConsultation.user?.name}
              </p>

              <div className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Notes {selectedConsultation.action === 'reject' ? '(Required)' : '(Optional)'}
                  </label>
                  <textarea
                    value={actionNotes}
                    onChange={(e) => setActionNotes(e.target.value)}
                    placeholder={
                      selectedConsultation.action === 'complete'
                        ? 'Summary of the consultation, recommendations, etc.'
                        : selectedConsultation.action === 'reject'
                        ? 'Please provide a reason for rejection'
                        : 'Any additional notes'
                    }
                    rows={3}
                    required={selectedConsultation.action === 'reject'}
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>

                <div className="flex gap-2 justify-end">
                  <button
                    onClick={() => {
                      setSelectedConsultation(null)
                      setActionNotes('')
                    }}
                    className="px-4 py-2 text-sm border border-border rounded-md hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      if (selectedConsultation.action === 'complete') {
                        handleComplete(selectedConsultation._id)
                      } else {
                        const status = selectedConsultation.action === 'confirm' ? 'confirmed' : 'rejected'
                        handleRespond(selectedConsultation._id, status)
                      }
                    }}
                    disabled={selectedConsultation.action === 'reject' && !actionNotes.trim()}
                    className={`px-4 py-2 text-sm rounded-md text-white transition-colors disabled:opacity-50 ${
                      selectedConsultation.action === 'reject' 
                        ? 'bg-red-600 hover:bg-red-700' 
                        : 'bg-primary hover:bg-primary/90'
                    }`}
                  >
                    {selectedConsultation.action === 'confirm' && 'Accept'}
                    {selectedConsultation.action === 'reject' && 'Reject'}
                    {selectedConsultation.action === 'complete' && 'Complete'}
                  </button>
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