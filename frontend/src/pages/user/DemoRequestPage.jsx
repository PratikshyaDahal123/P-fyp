import { useState } from 'react'
import { Crown, Clock3, CheckCircle2, XCircle, Send } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import Toast from '../../components/Toast'
import { useGetMyDemoRequestQuery, useRequestDemoMutation } from '../../services/subscriptionApi'

export default function DemoRequestPage() {
  const [message, setMessage] = useState('I want to try premium features before purchasing.')
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })

  const { data: demoRequestData, isLoading, refetch } = useGetMyDemoRequestQuery()
  const [requestDemo, { isLoading: isSubmitting }] = useRequestDemoMutation()

  const demoRequest = demoRequestData?.data
  const status = demoRequest?.status || null

  const statusConfig = {
    pending: {
      label: 'Pending Review',
      color: 'text-blue-700 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30',
      icon: Clock3,
      text: 'Your demo request is pending admin approval.',
    },
    approved: {
      label: 'Approved',
      color: 'text-green-700 dark:text-green-400 bg-green-100 dark:bg-green-900/30',
      icon: CheckCircle2,
      text: demoRequest?.trialEndDate
        ? `Your 7-day premium demo is active until ${new Date(demoRequest.trialEndDate).toLocaleDateString()}.`
        : 'Your demo request has been approved.',
    },
    rejected: {
      label: 'Rejected',
      color: 'text-red-700 dark:text-red-400 bg-red-100 dark:bg-red-900/30',
      icon: XCircle,
      text: demoRequest?.rejectionReason || 'Your previous demo request was rejected.',
    },
  }

  const handleSubmit = async () => {
    try {
      await requestDemo({ message: message.trim() }).unwrap()
      await refetch()
      setToast({ show: true, message: 'Demo request sent to admin successfully.', type: 'success' })
    } catch (err) {
      setToast({
        show: true,
        message: err?.data?.message || 'Failed to send demo request. Please try again.',
        type: 'error',
      })
    }
  }

  const canRequest = !status || status === 'rejected'

  return (
    <UserLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <Toast
          show={toast.show}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast((prev) => ({ ...prev, show: false }))}
        />

        <div>
          <h1 className="text-2xl font-bold text-foreground">Premium Demo Request</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Request a 7-day Premium demo. Admin will review and approve your request.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/30 flex items-center justify-center">
              <Crown className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-foreground">7-Day Premium Trial</h2>
              <p className="text-xs text-muted-foreground">Includes AI Food Scanner and premium insights</p>
            </div>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading your request status...</p>
          ) : status ? (
            <div className="space-y-2">
              <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium ${statusConfig[status].color}`}>
                {(() => {
                  const Icon = statusConfig[status].icon
                  return <Icon className="w-3.5 h-3.5" />
                })()}
                {statusConfig[status].label}
              </div>
              <p className="text-sm text-muted-foreground">{statusConfig[status].text}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">You have not requested a demo yet.</p>
          )}

          <div className="pt-2">
            <label className="text-sm font-medium text-foreground block mb-2">Message to admin (optional)</label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={4}
              maxLength={500}
              disabled={!canRequest}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              placeholder="Write why you want demo access..."
            />
            <p className="text-xs text-muted-foreground mt-1">{message.length}/500</p>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!canRequest || isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <Send className="w-4 h-4" />
            {isSubmitting ? 'Submitting...' : 'Submit Demo Request'}
          </button>
        </div>
      </div>
    </UserLayout>
  )
}
