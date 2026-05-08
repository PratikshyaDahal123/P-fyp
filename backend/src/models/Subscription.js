import mongoose from 'mongoose';

const subscriptionSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  plan: {
    type: String,
    enum: ['basic', 'premium', 'pro'],
    default: 'basic'
  },
  status: {
    type: String,
    enum: ['active', 'expired', 'cancelled', 'pending'],
    default: 'active'
  },
  price: {
    type: Number,
    default: 0
  },
  currency: {
    type: String,
    default: 'NPR'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date
  },
  // Payment info
  paymentMethod: {
    type: String,
    enum: ['esewa', 'khalti', 'free'],
    default: 'free'
  },
  paymentId: String,
  transactionId: String,
  // Features
  features: {
    foodScan: { type: Boolean, default: false },
    aiRecommendations: { type: Boolean, default: false },
    unlimitedConsultations: { type: Boolean, default: false },
    advancedAnalytics: { type: Boolean, default: false },
    prioritySupport: { type: Boolean, default: false }
  },
  autoRenew: {
    type: Boolean,
    default: false
  }
}, {
  timestamps: true
});

// Index for faster queries
subscriptionSchema.index({ user: 1, status: 1 });
subscriptionSchema.index({ endDate: 1, status: 1 });

// Static method to get plan details
subscriptionSchema.statics.getPlanDetails = function(planName) {
  const plans = {
    basic: {
      name: 'Basic',
      price: 0,
      duration: null, // Forever free
      features: {
        foodScan: false,
        aiRecommendations: false,
        unlimitedConsultations: false,
        advancedAnalytics: false,
        prioritySupport: false
      },
      description: 'Free plan with basic features',
      highlights: [
        'Track daily meals',
        'Basic nutrition info',
        'Water tracking',
        '3 consultations/month'
      ]
    },
    premium: {
      name: 'Premium',
      price: 299,
      duration: 30, // days
      features: {
        foodScan: true,
        aiRecommendations: true,
        unlimitedConsultations: false,
        advancedAnalytics: true,
        prioritySupport: false
      },
      description: 'For serious health enthusiasts',
      highlights: [
        'Everything in Basic',
        'AI Food Scanner',
        'AI Meal Recommendations',
        'Advanced Analytics',
        '10 consultations/month'
      ]
    },
    pro: {
      name: 'Pro',
      price: 599,
      duration: 30, // days
      features: {
        foodScan: true,
        aiRecommendations: true,
        unlimitedConsultations: true,
        advancedAnalytics: true,
        prioritySupport: true
      },
      description: 'Complete nutrition management',
      highlights: [
        'Everything in Premium',
        'Unlimited Consultations',
        'Priority Support',
        'Custom Meal Plans',
        'Detailed Reports'
      ]
    }
  };
  return plans[planName] || plans.basic;
};

export default mongoose.model('Subscription', subscriptionSchema);
