import { useState, useRef, useEffect } from 'react'
import { X, Check, Sparkles, Zap, Crown, Camera, Brain, MessageSquare, BarChart3, HeadphonesIcon } from 'lucide-react'
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react'
import { useGetPlansQuery, useInitiatePaymentMutation } from '../services/subscriptionApi'

// Payment method icons as inline SVGs
const EsewaIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
    <rect width="24" height="24" rx="4" fill="#60BB46"/>
    <path d="M6 12h12M12 6v12" stroke="white" strokeWidth="2" strokeLinecap="round"/>
  </svg>
)

const KhaltiIcon = () => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none">
    <rect width="24" height="24" rx="4" fill="#5C2D91"/>
    <path d="M7 12l3 3 7-7" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

export default function PremiumFeaturePopup({ 
  isOpen, 
  onClose, 
  feature = 'foodScan',
  featureTitle = 'Food Scanner' 
}) {
  const [selectedPlan, setSelectedPlan] = useState('premium')
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('esewa')
  const [isProcessing, setIsProcessing] = useState(false)
  const formRef = useRef(null)
  
  const { data: plansData } = useGetPlansQuery()
  const [initiatePayment] = useInitiatePaymentMutation()
  
  const plans = plansData?.data || {}

  const featureIcons = {
    foodScan: Camera,
    aiRecommendations: Brain,
    unlimitedConsultations: MessageSquare,
    advancedAnalytics: BarChart3,
    prioritySupport: HeadphonesIcon
  }

  const FeatureIcon = featureIcons[feature] || Sparkles

  const planIcons = {
    basic: Zap,
    premium: Sparkles,
    pro: Crown
  }

  const paymentMethods = [
    { id: 'esewa', name: 'eSewa', icon: EsewaIcon, color: 'bg-green-500' },
    { id: 'khalti', name: 'Khalti', icon: KhaltiIcon, color: 'bg-purple-600' }
  ]

  const handleSubscribe = async (plan) => {
    if (plan === 'basic') return
    
    setIsProcessing(true)
    try {
      const result = await initiatePayment({ 
        plan, 
        paymentMethod: selectedPaymentMethod 
      }).unwrap()
      
      if (result.success) {
        if (result.data.paymentMethod === 'khalti') {
          // Khalti redirects directly to payment URL
          window.location.href = result.data.paymentUrl
        } else {
          // eSewa needs form submission
          const form = document.createElement('form')
          form.method = 'POST'
          form.action = result.data.paymentUrl
          
          Object.entries(result.data.paymentData).forEach(([key, value]) => {
            const input = document.createElement('input')
            input.type = 'hidden'
            input.name = key
            input.value = value
            form.appendChild(input)
          })
          
          document.body.appendChild(form)
          form.submit()
        }
      }
    } catch (error) {
      console.error('Payment error:', error)
      alert(error.data?.message || 'Failed to initiate payment')
    } finally {
      setIsProcessing(false)
    }
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-background rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-muted transition-colors z-10"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="p-6 pb-0 text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary to-primary/60 mb-4">
            <FeatureIcon className="w-8 h-8 text-white" />
          </div>
          <h2 className="text-2xl font-bold text-foreground mb-2">
            Unlock {featureTitle}
          </h2>
          <p className="text-muted-foreground max-w-md mx-auto">
            Upgrade to a premium plan to access {featureTitle.toLowerCase()} and other advanced features
          </p>
        </div>

        {/* Plans Grid */}
        <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
          {['basic', 'premium', 'pro'].map((planKey) => {
            const plan = plans[planKey] || {}
            const PlanIcon = planIcons[planKey]
            const isSelected = selectedPlan === planKey
            const isPremium = planKey !== 'basic'
            const hasFeature = plan.features?.[feature]
            
            return (
              <div
                key={planKey}
                onClick={() => isPremium && setSelectedPlan(planKey)}
                className={`
                  relative rounded-xl border-2 p-5 transition-all cursor-pointer
                  ${isSelected && isPremium ? 'border-primary bg-primary/5 shadow-lg scale-[1.02]' : 'border-border hover:border-primary/50'}
                  ${!isPremium ? 'opacity-60 cursor-not-allowed' : ''}
                  ${planKey === 'pro' ? 'md:order-last' : ''}
                `}
              >
                {/* Popular badge */}
                {planKey === 'premium' && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="px-3 py-1 bg-primary text-primary-foreground text-xs font-semibold rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}

                {/* Plan header */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`
                    p-2 rounded-lg
                    ${planKey === 'basic' ? 'bg-gray-100 dark:bg-gray-800' : ''}
                    ${planKey === 'premium' ? 'bg-primary/10' : ''}
                    ${planKey === 'pro' ? 'bg-amber-100 dark:bg-amber-900/30' : ''}
                  `}>
                    <PlanIcon className={`w-5 h-5 
                      ${planKey === 'basic' ? 'text-gray-500' : ''}
                      ${planKey === 'premium' ? 'text-primary' : ''}
                      ${planKey === 'pro' ? 'text-amber-500' : ''}
                    `} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-foreground">{plan.name || planKey}</h3>
                    <p className="text-xs text-muted-foreground">{plan.description}</p>
                  </div>
                </div>

                {/* Price */}
                <div className="mb-4">
                  {plan.price === 0 ? (
                    <div className="text-2xl font-bold text-foreground">Free</div>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <IconCurrencyRupeeNepalese className="w-5 h-5 text-foreground" stroke={1.5} />
                      <span className="text-2xl font-bold text-foreground">{plan.price}</span>
                      <span className="text-sm text-muted-foreground">/month</span>
                    </div>
                  )}
                </div>

                {/* Features */}
                <ul className="space-y-2 mb-4">
                  {plan.highlights?.map((highlight, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-sm">
                      <Check className={`w-4 h-4 mt-0.5 shrink-0 ${
                        isPremium ? 'text-primary' : 'text-muted-foreground'
                      }`} />
                      <span className="text-muted-foreground">{highlight}</span>
                    </li>
                  ))}
                </ul>

                {/* Feature availability indicator */}
                <div className={`
                  p-2 rounded-lg text-center text-sm font-medium mb-4
                  ${hasFeature ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'}
                `}>
                  {hasFeature ? `✓ ${featureTitle} included` : `✗ ${featureTitle} not included`}
                </div>

                {/* CTA Button */}
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    handleSubscribe(planKey)
                  }}
                  disabled={!isPremium || isProcessing}
                  className={`
                    w-full py-2.5 px-4 rounded-lg font-medium text-sm transition-all
                    ${planKey === 'basic' 
                      ? 'bg-muted text-muted-foreground cursor-not-allowed' 
                      : isSelected 
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90' 
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }
                    disabled:opacity-50 disabled:cursor-not-allowed
                  `}
                >
                  {isProcessing && selectedPlan === planKey 
                    ? 'Processing...' 
                    : planKey === 'basic' 
                      ? 'Current Plan' 
                      : `Subscribe to ${plan.name}`
                  }
                </button>
              </div>
            )
          })}
        </div>

        {/* Payment Method Selection */}
        <div className="px-6 pb-4">
          <h3 className="text-sm font-medium text-foreground mb-3">Select Payment Method</h3>
          <div className="flex gap-3 justify-center">
            {paymentMethods.map((method) => {
              const IconComponent = method.icon
              const isSelected = selectedPaymentMethod === method.id
              return (
                <button
                  key={method.id}
                  onClick={() => setSelectedPaymentMethod(method.id)}
                  className={`
                    flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all
                    ${isSelected 
                      ? 'border-primary bg-primary/5 shadow-md' 
                      : 'border-border hover:border-primary/50 bg-background'
                    }
                  `}
                >
                  <IconComponent />
                  <span className={`font-medium ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                    {method.name}
                  </span>
                  {isSelected && (
                    <Check className="w-4 h-4 text-primary" />
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 pt-0 text-center">
          <p className="text-xs text-muted-foreground">
            Secure payment powered by {selectedPaymentMethod === 'khalti' ? 'Khalti' : 'eSewa'}. Cancel anytime.
          </p>
        </div>
      </div>
    </div>
  )
}
