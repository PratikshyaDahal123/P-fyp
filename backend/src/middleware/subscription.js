import Subscription from '../models/Subscription.js';

/**
 * Middleware to check if user has an active subscription with specific feature
 * @param {string} feature - Feature to check: 'foodScan', 'aiRecommendations', 'advancedAnalytics', 'prioritySupport', 'unlimitedConsultations'
 */
export const requireFeature = (feature) => {
  return async (req, res, next) => {
    try {
      const userId = req.user._id;

      // Find active subscription
      const subscription = await Subscription.findOne({
        user: userId,
        status: 'active',
        endDate: { $gte: new Date() }
      });

      // No subscription or basic plan
      if (!subscription) {
        return res.status(403).json({
          success: false,
          requiresUpgrade: true,
          feature,
          message: `This feature requires a premium subscription`,
          currentPlan: 'basic',
          requiredPlan: feature === 'unlimitedConsultations' || feature === 'prioritySupport' ? 'pro' : 'premium'
        });
      }

      // Check if subscription has the feature
      if (!subscription.features[feature]) {
        return res.status(403).json({
          success: false,
          requiresUpgrade: true,
          feature,
          message: `Your current plan doesn't include this feature`,
          currentPlan: subscription.plan,
          requiredPlan: feature === 'unlimitedConsultations' || feature === 'prioritySupport' ? 'pro' : 'premium'
        });
      }

      // Feature available - proceed
      req.subscription = subscription;
      next();
    } catch (error) {
      console.error('Subscription check error:', error);
      next(error);
    }
  };
};

/**
 * Middleware to attach subscription info to request (doesn't block)
 */
export const attachSubscription = async (req, res, next) => {
  try {
    if (!req.user) {
      return next();
    }

    const subscription = await Subscription.findOne({
      user: req.user._id,
      status: 'active',
      endDate: { $gte: new Date() }
    });

    req.subscription = subscription || {
      plan: 'basic',
      features: {
        foodScan: false,
        aiRecommendations: false,
        unlimitedConsultations: false,
        advancedAnalytics: false,
        prioritySupport: false
      }
    };

    next();
  } catch (error) {
    console.error('Attach subscription error:', error);
    next();
  }
};

/**
 * Check consultation limit for basic users
 */
export const checkConsultationLimit = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const subscription = await Subscription.findOne({
      user: userId,
      status: 'active',
      endDate: { $gte: new Date() }
    });

    // Unlimited consultations for pro plan
    if (subscription?.features?.unlimitedConsultations) {
      return next();
    }

    // Get consultation count for current month
    const Consultation = (await import('../models/Consultation.js')).default;
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const consultationCount = await Consultation.countDocuments({
      user: userId,
      createdAt: { $gte: startOfMonth },
      status: { $nin: ['cancelled'] }
    });

    // Limits: Basic = 3, Premium = 10, Pro = unlimited
    const limit = subscription?.plan === 'premium' ? 10 : 3;

    if (consultationCount >= limit) {
      return res.status(403).json({
        success: false,
        requiresUpgrade: true,
        feature: 'consultations',
        message: `You've reached your monthly consultation limit (${limit}). Upgrade for more consultations.`,
        currentPlan: subscription?.plan || 'basic',
        requiredPlan: subscription?.plan === 'premium' ? 'pro' : 'premium',
        used: consultationCount,
        limit
      });
    }

    req.consultationsRemaining = limit - consultationCount;
    next();
  } catch (error) {
    console.error('Consultation limit check error:', error);
    next(error);
  }
};
