import { useState } from 'react'
import { Crown, CheckCircle2, XCircle, Clock3, AlertCircle } from 'lucide-react'
import { useGetDemoRequestsQuery, useReviewDemoRequestMutation } from '../../services/adminApi'
import { Card } from '../../components/ui/card'
import ConfirmationModal from '../../components/ConfirmationModal'
import Toast from '../../components/Toast'

const STATUS_TABS = ['pending', 'approved', 'rejected']

export default function AdminDemoRequestsPage() {
  const [activeTab, setActiveTab] = useState('pending')
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    type: 'warning',
    confirmButtonStyle: 'primary',
    onConfirm: () => {},
  })

  const { data: requests, isLoading, error, refetch } = useGetDemoRequestsQuery({ status: activeTab })
  const { data: approvedRequests, isLoading: isLoadingApproved } = useGetDemoRequestsQuery({ status: 'approved' })
  const [reviewDemoRequest, { isLoading: isReviewing }] = useReviewDemoRequestMutation()

  const activeDemoUsers = Array.isArray(approvedRequests)
    ? approvedRequests.filter((request) => request.trialEndDate && new Date(request.trialEndDate) >= new Date())
    : []

  const closeConfirmationModal = () => {
    setConfirmationModal((prev) => ({ ...prev, isOpen: false }))
  }

  const handleReview = (request, action) => {
    const isApprove = action === 'approve'
    setConfirmationModal({
      isOpen: true,
      title: isApprove ? 'Approve Demo Request' : 'Reject Demo Request',
      message: isApprove
        ? `Approve 7-day Premium demo for ${request.user?.name || 'this user'}?`
        : `Reject demo request from ${request.user?.name || 'this user'}?`,
      confirmText: isApprove ? 'Approve Demo' : 'Reject Demo',
      type: isApprove ? 'info' : 'warning',
      confirmButtonStyle: isApprove ? 'primary' : 'destructive',
      onConfirm: async () => {
        try {
          await reviewDemoRequest({ id: request._id, action }).unwrap()
          await refetch()
          setToast({
            show: true,
            message: isApprove ? 'Demo request approved successfully.' : 'Demo request rejected.',
            type: 'success',
          })
        } catch (err) {
          setToast({
            show: true,
            message: err?.data?.message || 'Failed to review demo request.',
            type: 'error',
          })
        }
      },
    })
  }

  return (
    <div className="space-y-6">
      <Toast
        show={toast.show}
        message={toast.message}
        type={toast.type}
        onClose={() => setToast((prev) => ({ ...prev, show: false }))}
      />

      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Demo Requests</h1>
        <p className="text-muted-foreground mt-1">Review and manage 7-day Premium demo requests from users</p>
      </div>

      <Card className="border-border/50 p-3">
        <div className="flex flex-wrap gap-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </Card>

      <Card className="border-border/50 overflow-hidden">
        <div className="px-6 py-4 border-b border-border bg-secondary/20">
          <h2 className="text-sm font-semibold text-foreground">Active Demo Users</h2>
        </div>

        {isLoadingApproved ? (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">Loading active demo users...</p>
          </div>
        ) : activeDemoUsers.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-3">User</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-3">Approved On</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-3">Expires On</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {activeDemoUsers.map((request) => (
                  <tr key={request._id} className="hover:bg-secondary/20 transition-colors">
                    <td className="px-6 py-3">
                      <div className="text-sm font-medium text-foreground">{request.user?.name || 'Unknown User'}</div>
                      <div className="text-xs text-muted-foreground">{request.user?.email || '-'}</div>
                    </td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {request.reviewedAt ? new Date(request.reviewedAt).toLocaleDateString() : '-'}
                    </td>
                    <td className="px-6 py-3 text-sm text-muted-foreground">
                      {request.trialEndDate ? new Date(request.trialEndDate).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-10 text-center">
            <p className="text-sm text-muted-foreground">No active demo users</p>
          </div>
        )}
      </Card>

      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl">
          <AlertCircle className="w-5 h-5 text-destructive" />
          <p className="text-sm text-destructive">{error.data?.message || 'Failed to load demo requests'}</p>
        </div>
      )}

      <Card className="border-border/50 overflow-hidden">
        {isLoading ? (
          <div className="py-14 text-center">
            <p className="text-sm text-muted-foreground">Loading demo requests...</p>
          </div>
        ) : Array.isArray(requests) && requests.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">User</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Message</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Requested</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Status</th>
                  <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requests.map((request) => {
                  const isPending = request.status === 'pending'
                  return (
                    <tr key={request._id} className="hover:bg-secondary/20 transition-colors">
                      <td className="px-6 py-4">
                        <div className="text-sm font-medium text-foreground">{request.user?.name || 'Unknown User'}</div>
                        <div className="text-xs text-muted-foreground">{request.user?.email || '-'}</div>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-muted-foreground max-w-md truncate">{request.message || 'No message provided'}</p>
                      </td>
                      <td className="px-6 py-4 text-sm text-muted-foreground">
                        {new Date(request.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${
                          request.status === 'approved'
                            ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
                            : request.status === 'rejected'
                              ? 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                              : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400'
                        }`}>
                          {request.status === 'approved' ? <CheckCircle2 className="w-3.5 h-3.5" /> : null}
                          {request.status === 'rejected' ? <XCircle className="w-3.5 h-3.5" /> : null}
                          {request.status === 'pending' ? <Clock3 className="w-3.5 h-3.5" /> : null}
                          {request.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {isPending ? (
                            <>
                              <button
                                onClick={() => handleReview(request, 'approve')}
                                disabled={isReviewing}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors disabled:opacity-60"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleReview(request, 'reject')}
                                disabled={isReviewing}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-destructive/30 text-destructive text-xs font-medium hover:bg-destructive/10 transition-colors disabled:opacity-60"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          ) : (
                            <span className="text-xs text-muted-foreground">No actions</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="py-14 text-center">
            <Crown className="w-10 h-10 text-muted-foreground/30 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No {activeTab} demo requests</p>
          </div>
        )}
      </Card>

      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        onClose={closeConfirmationModal}
        onConfirm={confirmationModal.onConfirm}
        title={confirmationModal.title}
        message={confirmationModal.message}
        confirmText={confirmationModal.confirmText}
        cancelText="Cancel"
        type={confirmationModal.type}
        confirmButtonStyle={confirmationModal.confirmButtonStyle}
      />
    </div>
  )
}
