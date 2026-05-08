import { useState } from 'react'
import { useSelector } from 'react-redux'
import { selectUser } from '../../store/authSlice'
import { useGetMyConsultationsQuery } from '../../services/dietitianApi'
import { useGetMyWithdrawalsQuery, useCreateWithdrawalMutation } from '../../services/withdrawalApi'
import { 
  DollarSign, TrendingUp, Calendar, Clock, 
  Download, Filter, ChevronDown, CheckCircle,
  User, ArrowUpRight, ArrowDownRight, Wallet,
  CreditCard, AlertCircle, X, Building2, Smartphone
} from 'lucide-react'
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import DietitianSidebar from '../../components/dietitian/DietitianSidebar'
import DietitianNavbar from '../../components/dietitian/DietitianNavbar'
import ProfileAvatar from '../../components/ProfileAvatar'
import Toast from '../../components/Toast'

export default function DietitianEarnings() {
  const user = useSelector(selectUser)
  const [dateRange, setDateRange] = useState('all')
  const [showFilters, setShowFilters] = useState(false)
  const [showWithdrawModal, setShowWithdrawModal] = useState(false)
  const [activeTab, setActiveTab] = useState('earnings') // earnings, withdrawals
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  
  // Withdrawal form state
  const [withdrawAmount, setWithdrawAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('bank_transfer')
  const [paymentDetails, setPaymentDetails] = useState({
    bankName: '',
    accountNumber: '',
    accountHolderName: '',
    phoneNumber: '',
    esewaId: '',
    khaltiId: ''
  })

  const showToast = (message, type = 'success') => {
    setToast({ show: true, message, type })
  }

  // Fetch consultations and withdrawals
  const { data: consultationsData, isLoading } = useGetMyConsultationsQuery({})
  const { data: withdrawalsData, isLoading: loadingWithdrawals, refetch: refetchWithdrawals } = useGetMyWithdrawalsQuery()
  const [createWithdrawal, { isLoading: isSubmitting }] = useCreateWithdrawalMutation()

  const consultations = consultationsData?.data || []
  const withdrawals = withdrawalsData?.data || []
  const withdrawalStats = withdrawalsData?.stats || {
    totalEarnings: 0,
    totalWithdrawn: 0,
    pendingWithdrawals: 0,
    availableBalance: 0
  }

  // Filter only completed consultations for earnings
  const completedConsultations = consultations.filter(c => c.status === 'completed')

  // Calculate date ranges
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const startOfWeek = new Date(today)
  startOfWeek.setDate(today.getDate() - today.getDay())
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfYear = new Date(now.getFullYear(), 0, 1)

  // Filter consultations by date range
  const filterByDate = (consultation) => {
    const consultDate = new Date(consultation.completedAt || consultation.updatedAt)
    switch (dateRange) {
      case 'today':
        return consultDate >= today
      case 'week':
        return consultDate >= startOfWeek
      case 'month':
        return consultDate >= startOfMonth
      case 'year':
        return consultDate >= startOfYear
      default:
        return true
    }
  }

  const filteredConsultations = completedConsultations.filter(filterByDate)

  // Calculate earnings stats
  const totalEarnings = completedConsultations.reduce((sum, c) => sum + (c.fee || user?.dietitianProfile?.consultationFee || 0), 0)
  const periodEarnings = filteredConsultations.reduce((sum, c) => sum + (c.fee || user?.dietitianProfile?.consultationFee || 0), 0)
  const totalSessions = completedConsultations.length
  const periodSessions = filteredConsultations.length

  // Calculate previous period for comparison
  const getPreviousPeriodConsultations = () => {
    const consultDate = (c) => new Date(c.completedAt || c.updatedAt)
    switch (dateRange) {
      case 'today': {
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)
        return completedConsultations.filter(c => {
          const d = consultDate(c)
          return d >= yesterday && d < today
        })
      }
      case 'week': {
        const prevWeekStart = new Date(startOfWeek)
        prevWeekStart.setDate(prevWeekStart.getDate() - 7)
        return completedConsultations.filter(c => {
          const d = consultDate(c)
          return d >= prevWeekStart && d < startOfWeek
        })
      }
      case 'month': {
        const prevMonthStart = new Date(startOfMonth)
        prevMonthStart.setMonth(prevMonthStart.getMonth() - 1)
        return completedConsultations.filter(c => {
          const d = consultDate(c)
          return d >= prevMonthStart && d < startOfMonth
        })
      }
      default:
        return []
    }
  }

  const prevPeriodConsultations = getPreviousPeriodConsultations()
  const prevPeriodEarnings = prevPeriodConsultations.reduce((sum, c) => sum + (c.fee || user?.dietitianProfile?.consultationFee || 0), 0)
  
  // Calculate percentage change
  const earningsChange = prevPeriodEarnings > 0 
    ? ((periodEarnings - prevPeriodEarnings) / prevPeriodEarnings * 100).toFixed(1)
    : periodEarnings > 0 ? 100 : 0

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-NP', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount)
  }

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    })
  }

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const handleExport = () => {
    // Create CSV content
    const headers = ['Date', 'Client', 'Amount (Rs.)', 'Status']
    const rows = filteredConsultations.map(c => [
      formatDate(c.completedAt || c.updatedAt),
      c.user?.name || 'Unknown',
      (c.fee || user?.dietitianProfile?.consultationFee || 0).toFixed(2),
      c.status
    ])
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n')
    
    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)
    link.setAttribute('href', url)
    link.setAttribute('download', `earnings_${dateRange}_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    
    showToast('Earnings report exported successfully!', 'success')
  }

  const dateRangeOptions = [
    { value: 'all', label: 'All Time' },
    { value: 'today', label: 'Today' },
    { value: 'week', label: 'This Week' },
    { value: 'month', label: 'This Month' },
    { value: 'year', label: 'This Year' }
  ]

  const paymentMethods = [
    { value: 'bank_transfer', label: 'Bank Transfer', icon: Building2 },
    { value: 'esewa', label: 'eSewa', icon: Smartphone },
    { value: 'khalti', label: 'Khalti', icon: CreditCard },
    { value: 'ime_pay', label: 'IME Pay', icon: Smartphone }
  ]

  const getStatusBadge = (status) => {
    const variants = {
      pending: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400',
      processing: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400',
      completed: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400',
      rejected: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400'
    }
    return `px-2 py-1 rounded-full text-xs font-medium ${variants[status] || variants.pending}`
  }

  const handleWithdrawSubmit = async (e) => {
    e.preventDefault()
    
    const amount = parseFloat(withdrawAmount)
    if (isNaN(amount) || amount < 100) {
      showToast('Minimum withdrawal amount is Rs. 100', 'error')
      return
    }

    if (amount > withdrawalStats.availableBalance) {
      showToast(`Insufficient balance. Available: Rs. ${formatCurrency(withdrawalStats.availableBalance)}`, 'error')
      return
    }

    try {
      await createWithdrawal({
        amount,
        paymentMethod,
        paymentDetails
      }).unwrap()

      setShowWithdrawModal(false)
      setWithdrawAmount('')
      setPaymentDetails({
        bankName: '',
        accountNumber: '',
        accountHolderName: '',
        phoneNumber: '',
        esewaId: '',
        khaltiId: ''
      })
      refetchWithdrawals()
      showToast('Withdrawal request submitted successfully!', 'success')
    } catch (error) {
      showToast(error.data?.message || 'Failed to submit withdrawal request', 'error')
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <DietitianNavbar />
      <div className="flex">
        <DietitianSidebar />
        <main className="flex-1 ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <Link to="/dietitian/dashboard" className="hover:underline">Dashboard</Link>
              <span>/</span>
              <span>Earnings</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">Earnings</h1>
                <p className="text-muted-foreground">
                  Track your consultation earnings and payment history.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {/* Date Range Filter */}
                <div className="relative">
                  <button
                    onClick={() => setShowFilters(!showFilters)}
                    className="flex items-center gap-2 px-4 py-2 bg-card border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                  >
                    <Filter className="w-4 h-4" />
                    {dateRangeOptions.find(o => o.value === dateRange)?.label}
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {showFilters && (
                    <div className="absolute right-0 mt-2 w-48 bg-card border border-border rounded-lg shadow-lg z-10">
                      {dateRangeOptions.map((option) => (
                        <button
                          key={option.value}
                          onClick={() => {
                            setDateRange(option.value)
                            setShowFilters(false)
                          }}
                          className={`w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors first:rounded-t-lg last:rounded-b-lg ${
                            dateRange === option.value ? 'bg-primary/10 text-primary font-medium' : 'text-foreground'
                          }`}
                        >
                          {option.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Export Button */}
                <button 
                  onClick={handleExport}
                  className="flex items-center gap-2 px-4 py-2 bg-muted text-muted-foreground rounded-lg text-sm font-medium hover:bg-muted/80 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Export
                </button>

                {/* Withdraw Button */}
                <button 
                  onClick={() => setShowWithdrawModal(true)}
                  disabled={withdrawalStats.availableBalance < 100}
                  className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Wallet className="w-4 h-4" />
                  Withdraw
                </button>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-4 mb-6 border-b border-border">
            <button
              onClick={() => setActiveTab('earnings')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'earnings' 
                  ? 'border-primary text-primary' 
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Earnings History
            </button>
            <button
              onClick={() => setActiveTab('withdrawals')}
              className={`pb-3 px-1 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'withdrawals' 
                  ? 'border-primary text-primary' 
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              Withdrawals
              {withdrawals.filter(w => w.status === 'pending').length > 0 && (
                <span className="ml-2 px-1.5 py-0.5 bg-yellow-100 text-yellow-800 text-xs rounded-full">
                  {withdrawals.filter(w => w.status === 'pending').length}
                </span>
              )}
            </button>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
            {/* Total Earnings */}
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-muted-foreground">Total Earnings</span>
                <div className="w-10 h-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <IconCurrencyRupeeNepalese className="w-5 h-5 text-green-600 dark:text-green-400" stroke={1.5} />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">Rs. {formatCurrency(totalEarnings)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                From {totalSessions} sessions
              </p>
            </div>

            {/* Available Balance */}
            <div className="bg-card border border-primary/50 rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-muted-foreground">Available Balance</span>
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-primary" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-primary">Rs. {formatCurrency(withdrawalStats.availableBalance)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Ready to withdraw
              </p>
            </div>

            {/* Total Withdrawn */}
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-muted-foreground">Total Withdrawn</span>
                <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">Rs. {formatCurrency(withdrawalStats.totalWithdrawn)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Successfully paid
              </p>
            </div>

            {/* Pending Withdrawals */}
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-muted-foreground">Pending</span>
                <div className="w-10 h-10 rounded-full bg-yellow-100 dark:bg-yellow-900/30 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">Rs. {formatCurrency(withdrawalStats.pendingWithdrawals)}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Being processed
              </p>
            </div>

            {/* Completed Sessions */}
            <div className="bg-card border border-border rounded-xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-medium text-muted-foreground">Sessions</span>
                <div className="w-10 h-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
                  <CheckCircle className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="text-2xl font-bold text-foreground">{periodSessions}</span>
              </div>
              <p className="text-sm text-muted-foreground mt-2">
                Completed
              </p>
            </div>
          </div>

          {/* Tab Content */}
          {activeTab === 'earnings' ? (
            /* Earnings History */
            <div className="bg-card border border-border rounded-xl">
              <div className="p-6 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">Earnings History</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Detailed breakdown of your completed consultations
                </p>
              </div>

              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : filteredConsultations.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                    <IconCurrencyRupeeNepalese className="w-8 h-8 text-muted-foreground" stroke={1.5} />
                  </div>
                  <p className="text-lg font-medium text-foreground mb-2">No completed sessions yet</p>
                  <p className="text-muted-foreground">
                    Complete consultations to start earning
                  </p>
                  <Link
                    to="/dietitian/consultations"
                    className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors"
                  >
                    View Consultations
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {filteredConsultations.map((consultation) => (
                    <div
                      key={consultation._id}
                      className="p-6 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <ProfileAvatar user={consultation.user} size="lg" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-foreground truncate">
                              {consultation.user?.name || 'Unknown Client'}
                            </h3>
                            <span className="px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 text-xs font-medium rounded-full">
                              Completed
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{formatDate(consultation.completedAt || consultation.updatedAt)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{formatTime(consultation.completedAt || consultation.updatedAt)}</span>
                            </div>
                          </div>
                          {consultation.reason && (
                            <p className="text-sm text-muted-foreground mt-1 truncate">
                              {consultation.reason}
                            </p>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-1 text-lg font-semibold text-green-600 dark:text-green-400">
                            <IconCurrencyRupeeNepalese className="w-5 h-5" stroke={1.5} />
                            <span>{formatCurrency(consultation.fee || user?.dietitianProfile?.consultationFee || 0)}</span>
                          </div>
                          <span className="text-xs text-muted-foreground">Consultation Fee</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {filteredConsultations.length > 0 && (
                <div className="p-6 bg-muted/50 border-t border-border">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Showing {filteredConsultations.length} completed sessions
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">Total:</span>
                      <span className="text-lg font-bold text-primary flex items-center gap-1">
                        <IconCurrencyRupeeNepalese className="w-5 h-5" stroke={1.5} />
                        {formatCurrency(periodEarnings)}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Withdrawals Tab */
            <div className="bg-card border border-border rounded-xl">
              <div className="p-6 border-b border-border">
                <h2 className="text-lg font-semibold text-foreground">Withdrawal Requests</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Track the status of your withdrawal requests
                </p>
              </div>

              {loadingWithdrawals ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                </div>
              ) : withdrawals.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                    <Wallet className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <p className="text-lg font-medium text-foreground mb-2">No withdrawal requests yet</p>
                  <p className="text-muted-foreground">
                    Request a withdrawal when you have earnings to collect
                  </p>
                  <button
                    onClick={() => setShowWithdrawModal(true)}
                    disabled={withdrawalStats.availableBalance < 100}
                    className="inline-flex items-center gap-2 mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                  >
                    <Wallet className="w-4 h-4" />
                    Request Withdrawal
                  </button>
                </div>
              ) : (
                <div className="divide-y divide-border">
                  {withdrawals.map((withdrawal) => (
                    <div
                      key={withdrawal._id}
                      className="p-6 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
                          withdrawal.status === 'completed' ? 'bg-green-100 dark:bg-green-900/30' :
                          withdrawal.status === 'rejected' ? 'bg-red-100 dark:bg-red-900/30' :
                          withdrawal.status === 'processing' ? 'bg-blue-100 dark:bg-blue-900/30' :
                          'bg-yellow-100 dark:bg-yellow-900/30'
                        }`}>
                          {withdrawal.status === 'completed' ? (
                            <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
                          ) : withdrawal.status === 'rejected' ? (
                            <X className="w-6 h-6 text-red-600 dark:text-red-400" />
                          ) : withdrawal.status === 'processing' ? (
                            <Clock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                          ) : (
                            <AlertCircle className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <h3 className="font-medium text-foreground">
                              Rs. {formatCurrency(withdrawal.amount)}
                            </h3>
                            <span className={getStatusBadge(withdrawal.status)}>
                              {withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1)}
                            </span>
                          </div>
                          <div className="flex items-center gap-4 text-sm text-muted-foreground">
                            <div className="flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5" />
                              <span>{formatDate(withdrawal.createdAt)}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {paymentMethods.find(m => m.value === withdrawal.paymentMethod)?.icon && (
                                (() => {
                                  const Icon = paymentMethods.find(m => m.value === withdrawal.paymentMethod)?.icon
                                  return <Icon className="w-3.5 h-3.5" />
                                })()
                              )}
                              <span>{paymentMethods.find(m => m.value === withdrawal.paymentMethod)?.label || withdrawal.paymentMethod}</span>
                            </div>
                          </div>
                          {withdrawal.rejectionReason && (
                            <p className="text-sm text-red-600 dark:text-red-400 mt-1">
                              Reason: {withdrawal.rejectionReason}
                            </p>
                          )}
                          {withdrawal.transactionId && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Transaction ID: {withdrawal.transactionId}
                            </p>
                          )}
                        </div>

                        <div className="text-right">
                          {withdrawal.processedAt && (
                            <p className="text-sm text-muted-foreground">
                              Processed: {formatDate(withdrawal.processedAt)}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Withdrawal Modal */}
      {showWithdrawModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-foreground">Request Withdrawal</h3>
              <button
                onClick={() => setShowWithdrawModal(false)}
                className="p-1 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="mb-6 p-4 bg-primary/10 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Available Balance</p>
              <p className="text-2xl font-bold text-primary flex items-center gap-1">
                <IconCurrencyRupeeNepalese className="w-6 h-6" stroke={1.5} />
                {formatCurrency(withdrawalStats.availableBalance)}
              </p>
            </div>

            <form onSubmit={handleWithdrawSubmit} className="space-y-4">
              {/* Amount */}
              <div>
                <label className="text-sm font-medium text-foreground block mb-2">
                  Amount (Rs.)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="Enter amount (min. 100)"
                  min="100"
                  max={withdrawalStats.availableBalance}
                  required
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="text-sm font-medium text-foreground block mb-2">
                  Payment Method
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {paymentMethods.map((method) => (
                    <button
                      key={method.value}
                      type="button"
                      onClick={() => setPaymentMethod(method.value)}
                      className={`p-3 rounded-lg border text-left transition-colors ${
                        paymentMethod === method.value
                          ? 'border-primary bg-primary/10'
                          : 'border-border hover:border-primary/50'
                      }`}
                    >
                      <method.icon className={`w-5 h-5 mb-1 ${paymentMethod === method.value ? 'text-primary' : 'text-muted-foreground'}`} />
                      <p className="text-sm font-medium text-foreground">{method.label}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Payment Details based on method */}
              {paymentMethod === 'bank_transfer' && (
                <>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-2">
                      Bank Name
                    </label>
                    <input
                      type="text"
                      value={paymentDetails.bankName}
                      onChange={(e) => setPaymentDetails({...paymentDetails, bankName: e.target.value})}
                      placeholder="e.g., Nepal Bank Limited"
                      required
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-2">
                      Account Number
                    </label>
                    <input
                      type="text"
                      value={paymentDetails.accountNumber}
                      onChange={(e) => setPaymentDetails({...paymentDetails, accountNumber: e.target.value})}
                      placeholder="Enter account number"
                      required
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground block mb-2">
                      Account Holder Name
                    </label>
                    <input
                      type="text"
                      value={paymentDetails.accountHolderName}
                      onChange={(e) => setPaymentDetails({...paymentDetails, accountHolderName: e.target.value})}
                      placeholder="Name as on bank account"
                      required
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                  </div>
                </>
              )}

              {(paymentMethod === 'esewa' || paymentMethod === 'ime_pay') && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    value={paymentDetails.phoneNumber}
                    onChange={(e) => setPaymentDetails({...paymentDetails, phoneNumber: e.target.value})}
                    placeholder="98XXXXXXXX"
                    required
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              )}

              {paymentMethod === 'khalti' && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Khalti ID / Phone Number
                  </label>
                  <input
                    type="text"
                    value={paymentDetails.khaltiId}
                    onChange={(e) => setPaymentDetails({...paymentDetails, khaltiId: e.target.value})}
                    placeholder="Khalti ID or phone number"
                    required
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              )}

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => setShowWithdrawModal(false)}
                  className="flex-1 px-4 py-2 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast({ ...toast, show: false })}
      />
    </div>
  )
}
