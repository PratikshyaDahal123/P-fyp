import { useState } from 'react'
import { useGetAllWithdrawalsQuery, useUpdateWithdrawalStatusMutation } from '../../services/withdrawalApi'
import { 
  Wallet, Search, Filter, ChevronDown, CheckCircle, 
  XCircle, Clock, AlertCircle, X, Building2, Smartphone,
  CreditCard, Calendar, User
} from 'lucide-react'
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react'
import ProfileAvatar from '../../components/ProfileAvatar'

export default function AdminWithdrawalsPage() {
  const [statusFilter, setStatusFilter] = useState('all')
  const [showFilters, setShowFilters] = useState(false)
  const [selectedWithdrawal, setSelectedWithdrawal] = useState(null)
  const [actionType, setActionType] = useState(null) // 'approve', 'reject', 'process'
  const [rejectionReason, setRejectionReason] = useState('')
  const [transactionId, setTransactionId] = useState('')
  const [notes, setNotes] = useState('')

  const { data: withdrawalsData, isLoading, refetch } = useGetAllWithdrawalsQuery({ status: statusFilter })
  const [updateStatus, { isLoading: isUpdating }] = useUpdateWithdrawalStatusMutation()

  const withdrawals = withdrawalsData?.data || []
  const stats = withdrawalsData?.stats || {
    total: 0,
    pending: 0,
    processing: 0,
    completed: 0,
    rejected: 0,
    totalAmount: 0,
    pendingAmount: 0
  }

  const paymentMethods = [
    { value: 'bank_transfer', label: 'Bank Transfer', icon: Building2 },
    { value: 'esewa', label: 'eSewa', icon: Smartphone },
    { value: 'khalti', label: 'Khalti', icon: CreditCard },
    { value: 'ime_pay', label: 'IME Pay', icon: Smartphone }
  ]

  const statusOptions = [
    { value: 'all', label: 'All Requests' },
    { value: 'pending', label: 'Pending' },
    { value: 'processing', label: 'Processing' },
    { value: 'completed', label: 'Completed' },
    { value: 'rejected', label: 'Rejected' }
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
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    })
  }

  const handleStatusUpdate = async (status) => {
    if (!selectedWithdrawal) return

    if (status === 'rejected' && !rejectionReason.trim()) {
      alert('Please provide a rejection reason')
      return
    }

    try {
      await updateStatus({
        id: selectedWithdrawal._id,
        status,
        rejectionReason: status === 'rejected' ? rejectionReason : undefined,
        transactionId: status === 'completed' ? transactionId : undefined,
        notes
      }).unwrap()

      setSelectedWithdrawal(null)
      setActionType(null)
      setRejectionReason('')
      setTransactionId('')
      setNotes('')
      refetch()
    } catch (error) {
      alert(error.data?.message || 'Failed to update status')
    }
  }

  const openActionModal = (withdrawal, action) => {
    setSelectedWithdrawal(withdrawal)
    setActionType(action)
    setRejectionReason('')
    setTransactionId('')
    setNotes('')
  }

  return (
    <div className="p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Withdrawal Requests</h1>
        <p className="text-muted-foreground">
          Manage dietitian withdrawal requests and payments
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6 mb-8">
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-muted-foreground">Total Requests</span>
            <Wallet className="w-5 h-5 text-muted-foreground" />
          </div>
          <p className="text-2xl font-bold text-foreground">{stats.total}</p>
        </div>

        <div className="bg-card border border-yellow-200 dark:border-yellow-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-muted-foreground">Pending</span>
            <AlertCircle className="w-5 h-5 text-yellow-500" />
          </div>
          <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
          <p className="text-sm text-muted-foreground mt-1">Rs. {formatCurrency(stats.pendingAmount)}</p>
        </div>

        <div className="bg-card border border-blue-200 dark:border-blue-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-muted-foreground">Processing</span>
            <Clock className="w-5 h-5 text-blue-500" />
          </div>
          <p className="text-2xl font-bold text-blue-600">{stats.processing}</p>
        </div>

        <div className="bg-card border border-green-200 dark:border-green-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-muted-foreground">Completed</span>
            <CheckCircle className="w-5 h-5 text-green-500" />
          </div>
          <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
          <p className="text-sm text-muted-foreground mt-1">Rs. {formatCurrency(stats.totalAmount)}</p>
        </div>

        <div className="bg-card border border-red-200 dark:border-red-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <span className="text-sm font-medium text-muted-foreground">Rejected</span>
            <XCircle className="w-5 h-5 text-red-500" />
          </div>
          <p className="text-2xl font-bold text-red-600">{stats.rejected}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-card border border-border rounded-lg p-4 mb-6">
        <div className="flex items-center gap-4">
          <div className="relative">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 bg-muted rounded-lg text-sm font-medium hover:bg-muted/80 transition-colors"
            >
              <Filter className="w-4 h-4" />
              {statusOptions.find(o => o.value === statusFilter)?.label}
              <ChevronDown className="w-4 h-4" />
            </button>
            {showFilters && (
              <div className="absolute left-0 mt-2 w-48 bg-card border border-border rounded-lg shadow-lg z-10">
                {statusOptions.map((option) => (
                  <button
                    key={option.value}
                    onClick={() => {
                      setStatusFilter(option.value)
                      setShowFilters(false)
                    }}
                    className={`w-full px-4 py-2 text-left text-sm hover:bg-muted transition-colors first:rounded-t-lg last:rounded-b-lg ${
                      statusFilter === option.value ? 'bg-primary/10 text-primary font-medium' : 'text-foreground'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Withdrawals List */}
      <div className="bg-card border border-border rounded-xl">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : withdrawals.length === 0 ? (
          <div className="text-center py-12">
            <Wallet className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <p className="text-lg font-medium text-foreground mb-2">No withdrawal requests</p>
            <p className="text-muted-foreground">
              {statusFilter !== 'all' ? `No ${statusFilter} requests found` : 'No requests yet'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {withdrawals.map((withdrawal) => (
              <div
                key={withdrawal._id}
                className="p-6 hover:bg-muted/50 transition-colors"
              >
                <div className="flex items-start gap-4">
                  {/* Dietitian Info */}
                  <ProfileAvatar user={withdrawal.dietitian} size="lg" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground">
                        {withdrawal.dietitian?.name || 'Unknown Dietitian'}
                      </h3>
                      <span className={getStatusBadge(withdrawal.status)}>
                        {withdrawal.status.charAt(0).toUpperCase() + withdrawal.status.slice(1)}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">{withdrawal.dietitian?.email}</p>
                    
                    <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatDate(withdrawal.createdAt)}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        {(() => {
                          const method = paymentMethods.find(m => m.value === withdrawal.paymentMethod)
                          const Icon = method?.icon || CreditCard
                          return <Icon className="w-3.5 h-3.5" />
                        })()}
                        <span>{paymentMethods.find(m => m.value === withdrawal.paymentMethod)?.label}</span>
                      </div>
                    </div>

                    {/* Payment Details */}
                    {withdrawal.paymentDetails && (
                      <div className="mt-2 text-sm text-muted-foreground">
                        {withdrawal.paymentMethod === 'bank_transfer' && (
                          <p>
                            {withdrawal.paymentDetails.bankName} - {withdrawal.paymentDetails.accountNumber}
                            <br />
                            <span className="text-xs">Account: {withdrawal.paymentDetails.accountHolderName}</span>
                          </p>
                        )}
                        {withdrawal.paymentMethod === 'esewa' && (
                          <p>eSewa: {withdrawal.paymentDetails.phoneNumber}</p>
                        )}
                        {withdrawal.paymentMethod === 'khalti' && (
                          <p>Khalti: {withdrawal.paymentDetails.khaltiId || withdrawal.paymentDetails.phoneNumber}</p>
                        )}
                        {withdrawal.paymentMethod === 'ime_pay' && (
                          <p>IME Pay: {withdrawal.paymentDetails.phoneNumber}</p>
                        )}
                      </div>
                    )}

                    {withdrawal.rejectionReason && (
                      <p className="mt-2 text-sm text-red-600 dark:text-red-400">
                        <strong>Rejection Reason:</strong> {withdrawal.rejectionReason}
                      </p>
                    )}

                    {withdrawal.transactionId && (
                      <p className="mt-2 text-sm text-green-600 dark:text-green-400">
                        <strong>Transaction ID:</strong> {withdrawal.transactionId}
                      </p>
                    )}
                  </div>

                  {/* Amount & Actions */}
                  <div className="text-right">
                    <div className="flex items-center gap-1 text-xl font-bold text-foreground mb-2">
                      <IconCurrencyRupeeNepalese className="w-5 h-5" stroke={1.5} />
                      <span>{formatCurrency(withdrawal.amount)}</span>
                    </div>

                    {withdrawal.status === 'pending' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => openActionModal(withdrawal, 'process')}
                          className="px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 transition-colors"
                        >
                          Process
                        </button>
                        <button
                          onClick={() => openActionModal(withdrawal, 'approve')}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 transition-colors"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => openActionModal(withdrawal, 'reject')}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-md text-sm hover:bg-red-700 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {withdrawal.status === 'processing' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => openActionModal(withdrawal, 'approve')}
                          className="px-3 py-1.5 bg-green-600 text-white rounded-md text-sm hover:bg-green-700 transition-colors"
                        >
                          Complete
                        </button>
                        <button
                          onClick={() => openActionModal(withdrawal, 'reject')}
                          className="px-3 py-1.5 bg-red-600 text-white rounded-md text-sm hover:bg-red-700 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    )}

                    {withdrawal.processedAt && (
                      <p className="text-xs text-muted-foreground mt-2">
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

      {/* Action Modal */}
      {selectedWithdrawal && actionType && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-card border border-border rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-foreground">
                {actionType === 'process' && 'Mark as Processing'}
                {actionType === 'approve' && 'Complete Withdrawal'}
                {actionType === 'reject' && 'Reject Withdrawal'}
              </h3>
              <button
                onClick={() => {
                  setSelectedWithdrawal(null)
                  setActionType(null)
                }}
                className="p-1 hover:bg-muted rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            <div className="mb-4 p-4 bg-muted/50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-1">Withdrawal Request</p>
              <p className="text-lg font-bold text-foreground flex items-center gap-1">
                <IconCurrencyRupeeNepalese className="w-5 h-5" stroke={1.5} />
                {formatCurrency(selectedWithdrawal.amount)}
              </p>
              <p className="text-sm text-muted-foreground mt-1">
                by {selectedWithdrawal.dietitian?.name}
              </p>
            </div>

            <div className="space-y-4">
              {actionType === 'reject' && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Rejection Reason <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="Provide a reason for rejection..."
                    rows={3}
                    required
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              )}

              {actionType === 'approve' && (
                <div>
                  <label className="text-sm font-medium text-foreground block mb-2">
                    Transaction ID (Optional)
                  </label>
                  <input
                    type="text"
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="Enter transaction/reference ID"
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  />
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-foreground block mb-2">
                  Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes..."
                  rows={2}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                />
              </div>

              <div className="flex gap-2 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedWithdrawal(null)
                    setActionType(null)
                  }}
                  className="flex-1 px-4 py-2 border border-border rounded-lg text-sm font-medium hover:bg-muted transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    const status = actionType === 'process' ? 'processing' : 
                                  actionType === 'approve' ? 'completed' : 'rejected'
                    handleStatusUpdate(status)
                  }}
                  disabled={isUpdating || (actionType === 'reject' && !rejectionReason.trim())}
                  className={`flex-1 px-4 py-2 rounded-lg text-sm font-medium text-white transition-colors disabled:opacity-50 ${
                    actionType === 'reject' ? 'bg-red-600 hover:bg-red-700' :
                    actionType === 'process' ? 'bg-blue-600 hover:bg-blue-700' :
                    'bg-green-600 hover:bg-green-700'
                  }`}
                >
                  {isUpdating ? 'Updating...' : 
                   actionType === 'process' ? 'Mark Processing' :
                   actionType === 'approve' ? 'Complete' : 'Reject'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
