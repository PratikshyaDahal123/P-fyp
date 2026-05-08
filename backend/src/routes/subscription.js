import express from 'express';
import crypto from 'crypto';
import Subscription from '../models/Subscription.js';
import DemoRequest from '../models/DemoRequest.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getActiveUsers } from '../config/socketServer.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

const getBasicSubscriptionPayload = () => {
  const basicPlan = Subscription.getPlanDetails('basic');
  return {
    plan: 'basic',
    status: 'active',
    features: basicPlan.features,
    price: 0,
  };
};

// Get subscription plans
router.get('/plans', async (req, res) => {
  try {
    const plans = {
      basic: Subscription.getPlanDetails('basic'),
      premium: Subscription.getPlanDetails('premium'),
      pro: Subscription.getPlanDetails('pro')
    };
    
    res.json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get current user's subscription
router.get('/my-subscription', protect, async (req, res) => {
  try {
    const now = new Date();

    // Only active and non-expired subscriptions should unlock premium access.
    let activeSubscription = await Subscription.findOne({
      user: req.user._id,
      status: 'active',
      $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }],
    }).sort({ createdAt: -1 });

    if (!activeSubscription) {
      const expiredActive = await Subscription.findOne({
        user: req.user._id,
        status: 'active',
        endDate: { $lt: now },
      }).sort({ createdAt: -1 });

      if (expiredActive) {
        await Subscription.findByIdAndUpdate(expiredActive._id, { status: 'expired' });
      }
    }

    if (activeSubscription) {
      return res.json({ success: true, data: activeSubscription });
    }

    const pendingPayment = await Subscription.findOne({
      user: req.user._id,
      status: 'pending',
    }).sort({ createdAt: -1 });

    const data = {
      ...getBasicSubscriptionPayload(),
      paymentPending: pendingPayment
        ? {
            subscriptionId: pendingPayment._id,
            plan: pendingPayment.plan,
            paymentMethod: pendingPayment.paymentMethod,
            createdAt: pendingPayment.createdAt,
          }
        : null,
    };

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Direct upgrade (bypasses payment for testing)
router.post('/direct-upgrade', protect, async (req, res) => {
  try {
    const { plan } = req.body;
    
    if (!['premium', 'pro'].includes(plan)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid plan. Choose premium or pro' 
      });
    }

    const planDetails = Subscription.getPlanDetails(plan);
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (planDetails.duration || 30));

    // Cancel any existing active subscriptions
    await Subscription.updateMany(
      { user: req.user._id, status: 'active' },
      { status: 'cancelled' }
    );

    // Create new active subscription
    const subscription = await Subscription.create({
      user: req.user._id,
      plan,
      status: 'active',
      price: planDetails.price,
      paymentMethod: 'free',
      transactionId: `FREE-${Date.now()}-${req.user._id.toString().slice(-6)}`,
      paymentId: `DIRECT-${Date.now()}`,
      features: planDetails.features,
      startDate,
      endDate
    });

    res.json({
      success: true,
      message: `Successfully upgraded to ${planDetails.name}!`,
      data: subscription
    });
  } catch (error) {
    console.error('Direct upgrade error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Initiate payment (eSewa or Khalti)
router.post('/initiate-payment', protect, async (req, res) => {
  try {
    const { plan, paymentMethod = 'esewa' } = req.body;
    
    if (!['premium', 'pro'].includes(plan)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid plan. Choose premium or pro' 
      });
    }

    if (!['esewa', 'khalti'].includes(paymentMethod)) {
      return res.status(400).json({ 
        success: false, 
        message: 'Invalid payment method. Choose esewa or khalti' 
      });
    }

    const planDetails = Subscription.getPlanDetails(plan);
    const basicFeatures = Subscription.getPlanDetails('basic').features;
    const transactionUuid = `NT-${Date.now()}-${req.user._id.toString().slice(-6)}`;
    const amount = planDetails.price;
    const taxAmount = 0;
    const totalAmount = amount + taxAmount;

    // Close previous unfinished attempts so stale pending rows don't affect UX.
    await Subscription.updateMany(
      { user: req.user._id, status: 'pending' },
      { status: 'cancelled' }
    );

    if (paymentMethod === 'khalti') {
      // Create pending subscription for Khalti
      const subscription = await Subscription.create({
        user: req.user._id,
        plan,
        status: 'pending',
        price: totalAmount,
        paymentMethod: 'khalti',
        transactionId: transactionUuid,
        features: basicFeatures
      });

      // Khalti expects amount in paisa (1 rupee = 100 paisa)
      const amountInPaisa = totalAmount * 100;

      // Initiate Khalti payment
      const khaltiPayload = {
        return_url: `${process.env.SUCCESS_URL}?subscription_id=${subscription._id}&payment_method=khalti`,
        website_url: process.env.CLIENT_URL || 'http://localhost:5173',
        amount: amountInPaisa,
        purchase_order_id: transactionUuid,
        purchase_order_name: `NutriTrack ${planDetails.name} Subscription`,
        customer_info: {
          name: req.user.name || 'Customer',
          email: req.user.email || '',
          phone: req.user.phone || '9800000000'
        }
      };

      try {
        const khaltiResponse = await fetch(process.env.KHALTI_PAYMENT_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Key ${process.env.KHALTI_SECRET_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(khaltiPayload)
        });

        const khaltiData = await khaltiResponse.json();

        if (!khaltiResponse.ok) {
          // Cleanup subscription on failure
          await Subscription.findByIdAndDelete(subscription._id);
          return res.status(400).json({ 
            success: false, 
            message: khaltiData.detail || 'Failed to initiate Khalti payment'
          });
        }

        // Khalti returns pidx (payment ID) and payment_url
        subscription.paymentId = khaltiData.pidx;
        await subscription.save();

        return res.json({
          success: true,
          data: {
            paymentMethod: 'khalti',
            paymentUrl: khaltiData.payment_url,
            pidx: khaltiData.pidx,
            subscriptionId: subscription._id
          }
        });
      } catch (khaltiError) {
        console.error('Khalti API error:', khaltiError);
        await Subscription.findByIdAndDelete(subscription._id);
        return res.status(500).json({ success: false, message: 'Failed to connect to Khalti' });
      }
    }

    // eSewa payment flow
    const productCode = process.env.ESEWA_PRODUCT_CODE || 'EPAYTEST';

    // Create signature for eSewa
    const signatureString = `total_amount=${totalAmount},transaction_uuid=${transactionUuid},product_code=${productCode}`;
    const signature = crypto
      .createHmac('sha256', process.env.ESEWA_SECRET_KEY || '8gBm/:&EnhH.1/q')
      .update(signatureString)
      .digest('base64');

    // Create pending subscription
    const subscription = await Subscription.create({
      user: req.user._id,
      plan,
      status: 'pending',
      price: totalAmount,
      paymentMethod: 'esewa',
      transactionId: transactionUuid,
      features: basicFeatures
    });

    const paymentData = {
      amount: amount.toString(),
      tax_amount: taxAmount.toString(),
      total_amount: totalAmount.toString(),
      transaction_uuid: transactionUuid,
      product_code: productCode,
      product_service_charge: '0',
      product_delivery_charge: '0',
      success_url: `${process.env.SUCCESS_URL}?subscription_id=${subscription._id}&payment_method=esewa`,
      failure_url: `${process.env.FAILURE_URL}?subscription_id=${subscription._id}&payment_method=esewa`,
      signed_field_names: 'total_amount,transaction_uuid,product_code',
      signature
    };

    res.json({
      success: true,
      data: {
        paymentMethod: 'esewa',
        paymentUrl: process.env.ESEWA_PAYMENT_URL,
        paymentData,
        subscriptionId: subscription._id
      }
    });
  } catch (error) {
    console.error('Payment initiation error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Verify payment (eSewa or Khalti)
router.post('/verify-payment', protect, async (req, res) => {
  try {
    const { data, subscription_id, pidx, payment_method } = req.body;
    
    if (!subscription_id) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing subscription ID' 
      });
    }

    const subscription = await Subscription.findById(subscription_id);
    if (!subscription) {
      return res.status(404).json({ success: false, message: 'Subscription not found' });
    }

    if (subscription.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Unauthorized subscription verification attempt' });
    }

    // Handle Khalti verification
    if (payment_method === 'khalti' || subscription.paymentMethod === 'khalti') {
      if (!pidx) {
        return res.status(400).json({ 
          success: false, 
          message: 'Missing Khalti payment ID (pidx)' 
        });
      }

      try {
        const verifyResponse = await fetch(process.env.KHALTI_VERIFICATION_URL, {
          method: 'POST',
          headers: {
            'Authorization': `Key ${process.env.KHALTI_SECRET_KEY}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ pidx })
        });

        const verifyData = await verifyResponse.json();

        if (!verifyResponse.ok || verifyData.status !== 'Completed') {
          subscription.status = 'cancelled';
          await subscription.save();
          return res.status(400).json({ 
            success: false, 
            message: verifyData.detail || 'Khalti payment verification failed' 
          });
        }

        // Activate subscription
        const planDetails = Subscription.getPlanDetails(subscription.plan);
        const startDate = new Date();
        const endDate = new Date();
        endDate.setDate(endDate.getDate() + (planDetails.duration || 30));

        subscription.status = 'active';
        subscription.paymentId = verifyData.transaction_id || pidx;
        subscription.features = planDetails.features;
        subscription.startDate = startDate;
        subscription.endDate = endDate;
        await subscription.save();

        // Cancel any other active subscriptions for this user
        await Subscription.updateMany(
          { 
            user: req.user._id, 
            _id: { $ne: subscription._id },
            status: 'active'
          },
          { status: 'cancelled' }
        );

        return res.json({
          success: true,
          message: 'Khalti payment verified successfully',
          data: subscription
        });
      } catch (khaltiError) {
        console.error('Khalti verification error:', khaltiError);
        return res.status(500).json({ success: false, message: 'Failed to verify Khalti payment' });
      }
    }

    // eSewa verification flow
    if (!data) {
      return res.status(400).json({ 
        success: false, 
        message: 'Missing payment data' 
      });
    }

    // Decode base64 data from eSewa
    const decodedData = JSON.parse(Buffer.from(data, 'base64').toString('utf-8'));

    // Verify transaction
    if (decodedData.status !== 'COMPLETE') {
      subscription.status = 'cancelled';
      await subscription.save();
      return res.status(400).json({ success: false, message: 'Payment was not completed' });
    }

    // Verify signature
    const signatureString = `total_amount=${decodedData.total_amount},transaction_uuid=${decodedData.transaction_uuid},product_code=${decodedData.product_code}`;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.ESEWA_SECRET_KEY || '8gBm/:&EnhH.1/q')
      .update(signatureString)
      .digest('base64');

    if (decodedData.signature !== expectedSignature) {
      subscription.status = 'cancelled';
      await subscription.save();
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    if (decodedData.transaction_uuid !== subscription.transactionId) {
      subscription.status = 'cancelled';
      await subscription.save();
      return res.status(400).json({ success: false, message: 'Transaction mismatch' });
    }

    if (Number(decodedData.total_amount) !== Number(subscription.price)) {
      subscription.status = 'cancelled';
      await subscription.save();
      return res.status(400).json({ success: false, message: 'Amount mismatch' });
    }

    const statusUrl = process.env.ESEWA_STATUS_URL;
    if (!statusUrl) {
      subscription.status = 'cancelled';
      await subscription.save();
      return res.status(500).json({ success: false, message: 'eSewa status URL is not configured' });
    }

    const statusParams = new URLSearchParams({
      product_code: decodedData.product_code,
      total_amount: decodedData.total_amount,
      transaction_uuid: decodedData.transaction_uuid,
    });

    const statusResponse = await fetch(`${statusUrl}?${statusParams.toString()}`);
    const statusData = await statusResponse.json();

    if (!statusResponse.ok || statusData?.status !== 'COMPLETE') {
      subscription.status = 'cancelled';
      await subscription.save();
      return res.status(400).json({ success: false, message: 'Payment not completed in eSewa' });
    }

    // Activate subscription
    const planDetails = Subscription.getPlanDetails(subscription.plan);
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (planDetails.duration || 30));

    subscription.status = 'active';
    subscription.paymentId = decodedData.transaction_code || statusData.transaction_code || statusData.ref_id;
    subscription.features = planDetails.features;
    subscription.startDate = startDate;
    subscription.endDate = endDate;
    await subscription.save();

    // Cancel any other active subscriptions for this user
    await Subscription.updateMany(
      { 
        user: req.user._id, 
        _id: { $ne: subscription._id },
        status: 'active'
      },
      { status: 'cancelled' }
    );

    res.json({
      success: true,
      message: 'Payment verified successfully',
      data: subscription
    });
  } catch (error) {
    console.error('Payment verification error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// Cancel subscription
router.post('/cancel', protect, async (req, res) => {
  try {
    const subscription = await Subscription.findOne({
      user: req.user._id,
      status: 'active'
    });

    if (!subscription) {
      return res.status(404).json({ success: false, message: 'No active subscription found' });
    }

    subscription.status = 'cancelled';
    subscription.autoRenew = false;
    await subscription.save();

    res.json({
      success: true,
      message: 'Subscription cancelled. You can use premium features until ' + subscription.endDate,
      data: subscription
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Check if user has access to a feature
router.get('/check-feature/:feature', protect, async (req, res) => {
  try {
    const { feature } = req.params;
    
    const subscription = await Subscription.findOne({
      user: req.user._id,
      status: 'active'
    }).sort({ createdAt: -1 });

    let hasAccess = false;
    
    if (subscription && subscription.endDate && new Date() <= new Date(subscription.endDate)) {
      hasAccess = subscription.features[feature] || false;
    }

    res.json({
      success: true,
      data: {
        feature,
        hasAccess,
        currentPlan: subscription?.plan || 'basic'
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Request a 7-day premium demo trial (admin approval required)
router.post('/request-demo', protect, async (req, res) => {
  try {
    const { message = '' } = req.body || {};
    const now = new Date();

    const activeSubscription = await Subscription.findOne({
      user: req.user._id,
      status: 'active',
      $or: [{ endDate: { $exists: false } }, { endDate: null }, { endDate: { $gte: now } }],
    }).sort({ createdAt: -1 });

    if (activeSubscription && ['premium', 'pro'].includes(activeSubscription.plan)) {
      return res.status(400).json({
        success: false,
        message: 'You already have an active premium subscription.',
      });
    }

    const existingPending = await DemoRequest.findOne({ user: req.user._id, status: 'pending' });
    if (existingPending) {
      return res.status(409).json({
        success: false,
        message: 'You already have a pending demo request.',
        data: existingPending,
      });
    }

    const request = await DemoRequest.create({
      user: req.user._id,
      status: 'pending',
      message: String(message || '').slice(0, 500),
    });

    const io = req.app.get('io');
    const activeUsers = getActiveUsers();

    // Notify requesting user so the update appears in user-side notifications.
    const userNotification = await Notification.create({
      user: req.user._id,
      type: 'subscription',
      title: 'Demo Request Submitted',
      message: 'Your 7-day premium demo request was sent successfully. Admin will review it soon.',
      icon: 'clock',
      actionUrl: '/food-scanner',
      metadata: {
        event: 'demo_request_submitted',
        demoRequestId: request._id,
      },
    });

    const requesterSocketId = activeUsers.get(req.user._id.toString());
    if (io && requesterSocketId) {
      io.to(requesterSocketId).emit('notification:new', userNotification);
    }

    // Notify all admins about the new demo request.
    const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
    if (admins.length > 0) {
      const notificationsPayload = admins.map((admin) => ({
        user: admin._id,
        type: 'subscription',
        title: 'New Demo Request',
        message: `${req.user.name || req.user.email || 'A user'} requested a 7-day premium demo.`,
        icon: 'crown',
        actionUrl: '/admin/demo-requests',
        metadata: {
          event: 'demo_request_created',
          demoRequestId: request._id,
          requestedBy: req.user._id,
        },
      }));

      const createdNotifications = await Notification.insertMany(notificationsPayload);
      if (io) {
        createdNotifications.forEach((notification) => {
          const adminSocketId = activeUsers.get(notification.user.toString());
          if (adminSocketId) {
            io.to(adminSocketId).emit('notification:new', notification);
          }
        });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Demo request submitted. Admin will review it soon.',
      data: request,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Get current user's latest demo request
router.get('/my-demo-request', protect, async (req, res) => {
  try {
    const request = await DemoRequest.findOne({ user: req.user._id }).sort({ createdAt: -1 });

    res.json({
      success: true,
      data: request || null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

export default router;
