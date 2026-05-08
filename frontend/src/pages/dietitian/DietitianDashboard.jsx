import { useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectUser, updateUser } from '../../store/authSlice'
import { useGetMyConsultationsQuery } from '../../services/dietitianApi'
import { useGetMeQuery } from '../../services/authApi'
import { Calendar, Clock, User, CheckCircle, XCircle, AlertCircle, Wallet } from 'lucide-react'
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import DietitianSidebar from '../../components/dietitian/DietitianSidebar'
import DietitianNavbar from '../../components/dietitian/DietitianNavbar'

export default function DietitianDashboard() {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const [statusFilter, setStatusFilter] = useState('all')
  
  // Fetch latest user data to check approval status
  const { data: meData } = useGetMeQuery(undefined, {
    pollingInterval: 10000, // Poll every 10 seconds for approval status updates
  })

  // Update Redux state when user data changes (e.g., after admin approval)
  useEffect(() => {
    const newUser = meData?.user || meData?.data
    if (newUser && newUser.dietitianProfile?.isApproved !== user?.dietitianProfile?.isApproved) {
      console.log('Approval status changed! Updating user...', newUser.dietitianProfile?.isApproved)
      dispatch(updateUser(newUser))
    }
  }, [meData, user?.dietitianProfile?.isApproved, dispatch])
  
  const { data: consultationsData, isLoading } = useGetMyConsultationsQuery({ 
    status: statusFilter === 'all' ? undefined : statusFilter 
  })
  
  const consultations = consultationsData?.data || []

  const dietitianProfile = user?.dietitianProfile || {}

  const requiredProfileFields = [
    {
      label: 'Qualifications',
      isFilled: Array.isArray(dietitianProfile.qualifications)
        ? dietitianProfile.qualifications.length > 0
        : Boolean(String(dietitianProfile.qualifications || '').trim()),
    },
    {
      label: 'Specializations',
      isFilled: Array.isArray(dietitianProfile.specializations) && dietitianProfile.specializations.length > 0,
    },
    {
      label: 'Professional Bio',
      isFilled: Boolean(String(dietitianProfile.bio || '').trim()),
    },
    {
      label: 'Experience',
      isFilled: Number(dietitianProfile.experience || 0) > 0,
    },
    {
      label: 'Consultation Fee',
      isFilled: Number(dietitianProfile.consultationFee || 0) > 0,
    },
  ]

  const completedProfileFields = requiredProfileFields.filter((field) => field.isFilled).length
  const profileCompletionPercent = Math.round((completedProfileFields / requiredProfileFields.length) * 100)
  const missingProfileFields = requiredProfileFields.filter((field) => !field.isFilled).map((field) => field.label)
  const isProfileComplete = missingProfileFields.length === 0
  
  // Dashboard stats
  const completedConsultations = consultations.filter(c => c.status === 'completed')
  const totalEarnings = completedConsultations.reduce((sum, c) => sum + (c.fee || user?.dietitianProfile?.consultationFee || 0), 0)
  
  const stats = {
    pending: consultations.filter(c => c.status === 'pending').length,
    confirmed: consultations.filter(c => c.status === 'confirmed').length,
    completed: completedConsultations.length,
    totalClients: new Set(consultations.map(c => c.user?._id)).size,
    totalEarnings
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-NP', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount)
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

  return (
    <div className="min-h-screen bg-background">
      <DietitianNavbar />
      <div className="flex">
        <DietitianSidebar />
        <main className="flex-1 ml-64 p-8">
        {/* Pending Approval Banner */}
        {!user?.dietitianProfile?.isApproved && (
          <div className="mb-6 bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-center gap-3">
            <AlertCircle className="w-6 h-6 text-yellow-600 shrink-0" />
            <div>
              <h3 className="font-semibold text-yellow-800">Profile Pending Approval</h3>
              <p className="text-sm text-yellow-700">
                Your dietitian profile is awaiting admin approval. You'll be able to receive consultations once approved.
              </p>
            </div>
          </div>
        )}

        {/* Complete Profile Banner */}
        {!isProfileComplete && (
          <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="font-semibold text-blue-900">Complete Your Profile</h3>
                <p className="text-sm text-blue-800 mt-1">
                  Your profile is {profileCompletionPercent}% complete. Fill the remaining details to appear professional to clients.
                </p>
                <p className="text-xs text-blue-700 mt-2">
                  Missing: {missingProfileFields.join(', ')}
                </p>
              </div>
              <Link
                to="/dietitian/profile"
                className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Complete Profile
              </Link>
            </div>
          </div>
        )}

        {/* Welcome Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">
            Welcome back, Dr. {user?.name}
          </h1>
          <p className="text-muted-foreground">
            {user?.dietitianProfile?.isApproved 
              ? 'Manage your consultations and help your clients achieve their nutrition goals.'
              : 'Complete your profile while waiting for approval.'}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Pending</p>
                <p className="text-2xl font-bold text-foreground">{stats.pending}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-yellow-500" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Confirmed</p>
                <p className="text-2xl font-bold text-foreground">{stats.confirmed}</p>
              </div>
              <Calendar className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Completed</p>
                <p className="text-2xl font-bold text-foreground">{stats.completed}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className="bg-card border border-border rounded-lg p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Clients</p>
                <p className="text-2xl font-bold text-foreground">{stats.totalClients}</p>
              </div>
              <User className="w-8 h-8 text-purple-500" />
            </div>
          </div>

          <Link to="/dietitian/earnings" className="bg-card border border-border rounded-lg p-6 hover:bg-muted/30 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Earnings</p>
                <p className="text-2xl font-bold text-foreground">Rs. {formatCurrency(stats.totalEarnings)}</p>
              </div>
              <IconCurrencyRupeeNepalese className="w-8 h-8 text-green-600" stroke={1.5} />
            </div>
          </Link>
        </div>

        {/* Consultations Section */}
        <div className="bg-card border border-border rounded-lg">
          <div className="p-6 border-b border-border">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <h2 className="text-xl font-semibold text-foreground">Recent Consultations</h2>
              
              {/* Status Filter */}
              <div className="flex gap-2">
                {['all', 'pending', 'confirmed', 'completed'].map((status) => (
                  <button
                    key={status}
                    onClick={() => setStatusFilter(status)}
                    className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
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

          <div className="p-6">
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : consultations.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No consultations found</p>
              </div>
            ) : (
              <div className="space-y-4">
                {consultations.slice(0, 10).map((consultation) => (
                  <div
                    key={consultation._id}
                    className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                  >
                    <div className="flex items-center gap-4">
                      <div className="shrink-0">
                        <User className="w-8 h-8 text-muted-foreground" />
                      </div>
                      
                      <div>
                        <h3 className="font-medium text-foreground">{consultation.user?.name}</h3>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Calendar className="w-3 h-3" />
                          <span>{new Date(consultation.date).toLocaleDateString()}</span>
                          <Clock className="w-3 h-3 ml-2" />
                          <span>{consultation.startTime}</span>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{consultation.reason}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={getStatusBadge(consultation.status)}>
                        {consultation.status.charAt(0).toUpperCase() + consultation.status.slice(1)}
                      </span>
                      
                      <Link
                        to={`/dietitian/consultations/${consultation._id}`}
                        className="text-primary hover:underline text-sm font-medium"
                      >
                        View
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Link
            to="/dietitian/profile"
            className="bg-card border border-border rounded-lg p-6 hover:bg-muted/50 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <User className="w-8 h-8 text-primary" />
              <div>
                <h3 className="font-medium text-foreground group-hover:text-primary">Update Profile</h3>
                <p className="text-sm text-muted-foreground">Manage your professional information</p>
              </div>
            </div>
          </Link>

          <Link
            to="/dietitian/consultations"
            className="bg-card border border-border rounded-lg p-6 hover:bg-muted/50 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <Calendar className="w-8 h-8 text-primary" />
              <div>
                <h3 className="font-medium text-foreground group-hover:text-primary">All Consultations</h3>
                <p className="text-sm text-muted-foreground">View and manage all your appointments</p>
              </div>
            </div>
          </Link>

          <Link
            to="/dietitian/earnings"
            className="bg-card border border-border rounded-lg p-6 hover:bg-muted/50 transition-colors group"
          >
            <div className="flex items-center gap-4">
              <Wallet className="w-8 h-8 text-primary" />
              <div>
                <h3 className="font-medium text-foreground group-hover:text-primary">View Earnings</h3>
                <p className="text-sm text-muted-foreground">Track your income and payment history</p>
              </div>
            </div>
          </Link>
        </div>
        </main>
      </div>
    </div>
  )
}