import { useState } from 'react'
import { X, Crown, Check, Sparkles, Zap, Star, Loader2 } from 'lucide-react'
import { useInitiatePaymentMutation } from '../services/subscriptionApi'
import Toast from './Toast'

const PLAN_FEATURES = {
  basic: {
    name: 'Basic',
    price: 0,
    icon: Star,
    color: 'text-gray-500',
    bgColor: 'bg-gray-100',
    features: [
      '3 consultations per month',
      'Basic meal logging',
      'Water tracking',
      'Progress charts',
    ],
    limitations: [
      'No AI food scanner',
      'No AI recommendations',
      'Limited analytics',
    ]
  },
  premium: {
    name: 'Premium',
    price: 299,
    icon: Sparkles,
    color: 'text-primary',
    bgColor: 'bg-primary/10',
    popular: true,
    features: [
      '10 consultations per month',
      'AI Food Scanner',
      'AI Recommendations',
      'Advanced Analytics',
      'Priority email support',
    ],
  },
  pro: {
    name: 'Pro',
    price: 599,
    icon: Crown,
    color: 'text-amber-500',
    bgColor: 'bg-amber-100',
    features: [
      'Unlimited consultations',
      'Everything in Premium',
      'Custom meal plans',
      'Priority support',
      'Direct dietitian chat',
    ],
  }
}

export default function UpgradePopover({ isOpen, onClose, feature, currentPlan = 'basic', requiredPlan = 'premium' }) {
  const [initiatePayment, { isLoading }] = useInitiatePaymentMutation()
  const [selectedPlan, setSelectedPlan] = useState(requiredPlan)
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })

  if (!isOpen) return null

  const featureMessages = {
    foodScan: 'AI Food Scanner lets you instantly identify foods and get nutrition info by taking a photo.',
    aiRecommendations: 'Get personalized AI-powered diet recommendations based on your goals.',
    advancedAnalytics: 'Access detailed analytics about your nutrition patterns and progress.',
    unlimitedConsultations: 'Book unlimited consultations with certified dietitians.',
    prioritySupport: 'Get priority customer support with faster response times.',
  }

  const submitEsewaForm = (paymentUrl, paymentData) => {
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = paymentUrl

    Object.entries(paymentData).forEach(([key, value]) => {
      const input = document.createElement('input')
      input.type = 'hidden'
      input.name = key
      input.value = String(value)
      form.appendChild(input)
    })

    document.body.appendChild(form)
    form.submit()
    document.body.removeChild(form)
  }

  const handleUpgrade = async (plan) => {
    try {
      const res = await initiatePayment({ plan, paymentMethod: 'esewa' }).unwrap()

      if (!res?.success || !res?.data?.paymentUrl || !res?.data?.paymentData) {
        throw new Error('Unable to initialize eSewa payment')
      }

      setToast({
        show: true,
        message: 'Redirecting to eSewa for secure payment...',
        type: 'success'
      })

      setTimeout(() => {
        submitEsewaForm(res.data.paymentUrl, res.data.paymentData)
      }, 400)
    } catch (err) {
      console.error('Upgrade failed:', err)
      setToast({
        show: true,
        message: err?.data?.message || err?.message || 'Failed to start eSewa payment. Please try again.',
        type: 'error'
      })
    }
  }

  return (
    <>
      <Toast 
        show={toast.show} 
        message={toast.message} 
        type={toast.type} 
        onClose={() => setToast({ ...toast, show: false })} 
      />
      
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative bg-card rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-auto border border-border">
          {/* Close button */}
          <button
            onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-muted transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="p-6 pb-4 text-center border-b border-border bg-linear-to-b from-primary/5 to-transparent">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
            <Crown className="w-8 h-8 text-primary" />
          </div>
          <h2 className="text-2xl font-bold text-foreground">Upgrade to Unlock</h2>
          <p className="text-muted-foreground mt-2 max-w-md mx-auto">
            {featureMessages[feature] || 'Upgrade your plan to access premium features.'}
          </p>
        </div>

        {/* Plans */}
        <div className="p-6">
          <div className="grid md:grid-cols-2 gap-4">
            {['premium', 'pro'].map((planKey) => {
              const plan = PLAN_FEATURES[planKey]
              const Icon = plan.icon
              const isSelected = selectedPlan === planKey
              const isRequired = planKey === requiredPlan

              return (
                <div
                  key={planKey}
                  onClick={() => setSelectedPlan(planKey)}
                  className={`relative rounded-xl border-2 p-5 cursor-pointer transition-all ${
                    isSelected 
                      ? 'border-primary bg-primary/5 shadow-lg' 
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-primary text-primary-foreground text-xs font-semibold rounded-full">
                      Most Popular
                    </div>
                  )}
                  
                  {isRequired && !plan.popular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 bg-amber-500 text-white text-xs font-semibold rounded-full">
                      Recommended
                    </div>
                  )}

                  <div className="flex items-center gap-3 mb-4">
                    <div className={`w-10 h-10 rounded-lg ${plan.bgColor} flex items-center justify-center`}>
                      <Icon className={`w-5 h-5 ${plan.color}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">{plan.name}</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-foreground">Rs. {plan.price}</span>
                        <span className="text-sm text-muted-foreground">/month</span>
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-2">
                    {plan.features.map((feature, idx) => (
                      <li key={idx} className="flex items-center gap-2 text-sm">
                        <Check className="w-4 h-4 text-primary shrink-0" />
                        <span className="text-foreground">{feature}</span>
                      </li>
                    ))}
                  </ul>

                  {isSelected && (
                    <div className="absolute top-3 right-3">
                      <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                        <Check className="w-4 h-4 text-primary-foreground" />
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          {/* Current plan notice */}
          {currentPlan !== 'basic' && (
            <p className="text-sm text-muted-foreground text-center mt-4">
              You're currently on the <span className="font-semibold capitalize">{currentPlan}</span> plan.
            </p>
          )}

          {/* CTA */}
          <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => handleUpgrade(selectedPlan)}
              disabled={isLoading}
              className="inline-flex items-center justify-center gap-2 px-8 py-3 rounded-xl bg-primary text-primary-foreground font-semibold hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  Upgrade to {PLAN_FEATURES[selectedPlan].name} - Rs. {PLAN_FEATURES[selectedPlan].price}
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="px-6 py-3 rounded-xl border border-border text-foreground font-medium hover:bg-muted transition-colors"
            >
              Maybe Later
            </button>
          </div>

          {/* Payment info */}
          <div className="mt-6 flex items-center justify-center gap-4 text-sm text-muted-foreground">
            <span>Pay with eSewa</span>
            <span>•</span>
            <span>Instant activation</span>
            <span>•</span>
            <span>Cancel anytime</span>
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
