import { useEffect, useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import { CheckCircle, Loader2 } from 'lucide-react'
import { useVerifyPaymentMutation } from '../services/subscriptionApi'

export default function PaymentSuccess() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [status, setStatus] = useState('verifying') // verifying, success, error
  const [message, setMessage] = useState('')
  
  const [verifyPayment] = useVerifyPaymentMutation()
  
  useEffect(() => {
    const verifyTransaction = async () => {
      try {
        const subscriptionId = searchParams.get('subscription_id')
        const paymentMethod = searchParams.get('payment_method')
        
        if (!subscriptionId) {
          setStatus('error')
          setMessage('Missing subscription ID')
          return
        }
        
        // Handle Khalti payment verification
        if (paymentMethod === 'khalti') {
          const pidx = searchParams.get('pidx')
          
          if (!pidx) {
            setStatus('error')
            setMessage('Missing Khalti payment ID')
            return
          }
          
          const result = await verifyPayment({ 
            subscription_id: subscriptionId,
            payment_method: 'khalti',
            pidx 
          }).unwrap()
          
          if (result.success) {
            setStatus('success')
            setMessage('Your subscription is now active!')
          } else {
            setStatus('error')
            setMessage(result.message || 'Payment verification failed')
          }
          return
        }
        
        // Handle eSewa payment verification
        const data = searchParams.get('data')
        
        if (!data) {
          setStatus('error')
          setMessage('Missing payment verification data')
          return
        }
        
        const result = await verifyPayment({ 
          data, 
          subscription_id: subscriptionId,
          payment_method: 'esewa'
        }).unwrap()
        
        if (result.success) {
          setStatus('success')
          setMessage('Your subscription is now active!')
        } else {
          setStatus('error')
          setMessage(result.message || 'Payment verification failed')
        }
      } catch (error) {
        setStatus('error')
        setMessage(error.data?.message || 'Failed to verify payment')
      }
    }
    
    verifyTransaction()
  }, [searchParams, verifyPayment])
  
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full text-center">
        {status === 'verifying' && (
          <>
            <Loader2 className="w-16 h-16 text-primary mx-auto mb-4 animate-spin" />
            <h1 className="text-2xl font-bold text-foreground mb-2">Verifying Payment</h1>
            <p className="text-muted-foreground">Please wait while we confirm your payment...</p>
          </>
        )}
        
        {status === 'success' && (
          <>
            <div className="w-20 h-20 bg-green-100 dark:bg-green-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="w-10 h-10 text-green-600 dark:text-green-400" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Payment Successful!</h1>
            <p className="text-muted-foreground mb-6">{message}</p>
            <button
              onClick={() => navigate('/dashboard')}
              className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
            >
              Go to Dashboard
            </button>
          </>
        )}
        
        {status === 'error' && (
          <>
            <div className="w-20 h-20 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-4xl">❌</span>
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-2">Payment Failed</h1>
            <p className="text-muted-foreground mb-6">{message}</p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 bg-muted text-foreground rounded-lg font-medium hover:bg-muted/80 transition-colors"
              >
                Go to Dashboard
              </button>
              <button
                onClick={() => navigate('/dashboard')}
                className="px-6 py-3 bg-primary text-primary-foreground rounded-lg font-medium hover:bg-primary/90 transition-colors"
              >
                Try Again
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
