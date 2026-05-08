import User from '../models/User.js';
import Consultation from '../models/Consultation.js';
import FoodLog from '../models/FoodLog.js';
import Notification from '../models/Notification.js';
import DemoRequest from '../models/DemoRequest.js';
import Subscription from '../models/Subscription.js';
import { getActiveUsers } from '../config/socketServer.js';

// @desc  Get all users (with role filter)
// @route GET /api/admin/users?role=user|dietitian
const getUsers = async (req, res, next) => {
  try {
    const { role, isActive, search } = req.query;
    const query = {};
    if (role)     query.role = role;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search)   query.name = { $regex: search, $options: 'i' };

    const users = await User.find(query).select('-password').sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (err) { next(err); }
};

// @desc  Get single user
// @route GET /api/admin/users/:id
const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

// @desc  Approve or reject a dietitian
// @route PUT /api/admin/dietitians/:id/approve
const approveDietitian = async (req, res, next) => {
  try {
    const { approve } = req.body; // true | false
    const user = await User.findOne({ _id: req.params.id, role: 'dietitian' });
    if (!user) return res.status(404).json({ success: false, message: 'Dietitian not found' });

    const wasApproved = Boolean(user.dietitianProfile?.isApproved);

    user.dietitianProfile.isApproved = approve;
    await user.save();

    // Notify dietitian only on pending -> approved transition.
    if (!wasApproved && approve) {
      const notification = await Notification.create({
        user: user._id,
        type: 'system',
        title: 'Profile Approved',
        message: 'Congratulations! Your dietitian profile has been approved by admin. You can now receive consultations.',
        icon: 'check-circle',
        actionUrl: '/dietitian/dashboard',
        metadata: {
          event: 'dietitian_approved',
          approvedBy: req.user._id,
        },
      });

      const io = req.app.get('io');
      const activeUsers = getActiveUsers();
      const dietitianSocketId = activeUsers.get(user._id.toString());
      if (io && dietitianSocketId) {
        io.to(dietitianSocketId).emit('notification:new', notification);
      }
    }

    res.json({
      success: true,
      message: approve ? 'Dietitian approved' : 'Dietitian approval revoked',
      data: user,
    });
  } catch (err) { next(err); }
};

// @desc  Activate / deactivate any user
// @route PUT /api/admin/users/:id/status
const setUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot change your own status' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true }
    ).select('-password');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

// @desc  Change a user's role (e.g. promote to dietitian or admin)
// @route PUT /api/admin/users/:id/role
const setUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!['user', 'dietitian', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-password');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

// @desc  Get pending dietitian approval requests
// @route GET /api/admin/dietitians/pending
const getPendingDietitians = async (req, res, next) => {
  try {
    const dietitians = await User.find({ role: 'dietitian', 'dietitianProfile.isApproved': false })
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: dietitians.length, data: dietitians });
  } catch (err) { next(err); }
};

// @desc  Get all dietitians (both approved and pending)
// @route GET /api/admin/dietitians
const getAllDietitians = async (req, res, next) => {
  try {
    const { isApproved } = req.query;
    const query = { role: 'dietitian' };
    if (isApproved !== undefined) {
      query['dietitianProfile.isApproved'] = isApproved === 'true';
    }
    const dietitians = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 });
    res.json({ success: true, count: dietitians.length, data: dietitians });
  } catch (err) { next(err); }
};

// @desc  Get all consultations (admin overview)
// @route GET /api/admin/consultations
const getAllConsultations = async (req, res, next) => {
  try {
    const { status, date } = req.query;
    const query = {};
    if (status) query.status = status;
    if (date)   query.date   = date;

    const consultations = await Consultation.find(query)
      .populate('user',      'name email')
      .populate('dietitian', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: consultations.length, data: consultations });
  } catch (err) { next(err); }
};

// @desc  Platform statistics dashboard
// @route GET /api/admin/stats
const getStats = async (req, res, next) => {
  try {
    // Import Withdrawal model
    const Withdrawal = (await import('../models/Withdrawal.js')).default;
    
    const [
      totalUsers,
      totalDietitians,
      pendingApprovals,
      totalConsultations,
      completedConsultations,
      activeUsers,
      completedConsultationsList,
      withdrawalsData,
    ] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'dietitian', 'dietitianProfile.isApproved': true }),
      User.countDocuments({ role: 'dietitian', 'dietitianProfile.isApproved': false }),
      Consultation.countDocuments(),
      Consultation.countDocuments({ status: 'completed' }),
      User.countDocuments({ isActive: true }),
      Consultation.find({ status: 'completed' }).populate('dietitian', 'dietitianProfile'),
      Withdrawal.find({}),
    ]);

    // Calculate total revenue from completed consultations
    const totalRevenue = completedConsultationsList.reduce((sum, c) => {
      return sum + (c.fee || c.dietitian?.dietitianProfile?.consultationFee || 0);
    }, 0);

    // Platform commission is 30%
    const platformCommission = 0.30;
    const platformEarnings = totalRevenue * platformCommission;
    const dietitianPayouts = totalRevenue * (1 - platformCommission);

    // Withdrawal stats
    const pendingWithdrawals = withdrawalsData
      .filter(w => ['pending', 'processing'].includes(w.status))
      .reduce((sum, w) => sum + w.amount, 0);
    
    const completedWithdrawals = withdrawalsData
      .filter(w => w.status === 'completed')
      .reduce((sum, w) => sum + w.amount, 0);

    res.json({
      success: true,
      data: { 
        totalUsers, 
        totalDietitians, 
        pendingApprovals, 
        totalConsultations, 
        completedConsultations, 
        activeUsers,
        // Revenue stats
        totalRevenue,
        platformEarnings,
        dietitianPayouts,
        pendingWithdrawals,
        completedWithdrawals,
        netPlatformRevenue: platformEarnings,
      },
    });
  } catch (err) { next(err); }
};

// @desc  Delete a user (cannot delete self)
// @route DELETE /api/admin/users/:id
const deleteUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Cannot delete your own account' });
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    res.json({ success: true, message: 'User deleted successfully' });
  } catch (err) { next(err); }
};

// @desc  Update a user's core fields (admin override)
// @route PUT /api/admin/users/:id
const updateUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ success: false, message: 'Use /api/auth/me to update your own profile' });
    }

    const allowed = ['name', 'email', 'age', 'gender', 'height', 'weight', 'goal',
      'activityLevel', 'dietaryPreferences', 'dailyCalorieGoal', 'dailyWaterGoal',
      'role', 'isActive'];

    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([k]) => allowed.includes(k))
    );

    if (updates.role && !['user', 'dietitian', 'admin'].includes(updates.role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      updates,
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

// @desc  Get demo trial requests
// @route GET /api/admin/demo-requests?status=pending|approved|rejected
const getDemoRequests = async (req, res, next) => {
  try {
    const { status = 'pending' } = req.query;
    const query = {};

    if (status && ['pending', 'approved', 'rejected'].includes(status)) {
      query.status = status;
    }

    const requests = await DemoRequest.find(query)
      .populate('user', 'name email role isActive createdAt')
      .populate('reviewedBy', 'name email')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: requests.length, data: requests });
  } catch (err) {
    next(err);
  }
};

// @desc  Approve/reject demo trial request
// @route PUT /api/admin/demo-requests/:id/review
const reviewDemoRequest = async (req, res, next) => {
  try {
    const { action, rejectionReason = '' } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Invalid action. Use approve or reject.' });
    }

    const request = await DemoRequest.findById(req.params.id).populate('user', 'name email');
    if (!request) {
      return res.status(404).json({ success: false, message: 'Demo request not found' });
    }

    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: `Request is already ${request.status}` });
    }

    const now = new Date();
    request.reviewedBy = req.user._id;
    request.reviewedAt = now;

    if (action === 'reject') {
      request.status = 'rejected';
      request.rejectionReason = String(rejectionReason || '').slice(0, 500);
      await request.save();

      const notification = await Notification.create({
        user: request.user._id,
        type: 'subscription',
        title: 'Demo Request Rejected',
        message: request.rejectionReason
          ? `Your premium demo request was rejected. Reason: ${request.rejectionReason}`
          : 'Your premium demo request was rejected.',
        icon: 'x-circle',
        actionUrl: '/food-scanner',
        metadata: {
          event: 'demo_request_rejected',
          demoRequestId: request._id,
        },
      });

      const io = req.app.get('io');
      const activeUsers = getActiveUsers();
      const userSocketId = activeUsers.get(request.user._id.toString());
      if (io && userSocketId) {
        io.to(userSocketId).emit('notification:new', notification);
      }

      return res.json({
        success: true,
        message: 'Demo request rejected.',
        data: request,
      });
    }

    const premiumPlan = Subscription.getPlanDetails('premium');
    const trialStartDate = now;
    const trialEndDate = new Date(now);
    trialEndDate.setDate(trialEndDate.getDate() + 7);

    // Cancel existing active subscriptions so the demo trial becomes the active plan.
    await Subscription.updateMany(
      { user: request.user._id, status: 'active' },
      { status: 'cancelled' }
    );

    const trialSubscription = await Subscription.create({
      user: request.user._id,
      plan: 'premium',
      status: 'active',
      price: 0,
      currency: 'NPR',
      startDate: trialStartDate,
      endDate: trialEndDate,
      paymentMethod: 'free',
      paymentId: `DEMO-${Date.now()}`,
      transactionId: `DEMO-${Date.now()}-${request.user._id.toString().slice(-6)}`,
      features: premiumPlan.features,
      autoRenew: false,
    });

    request.status = 'approved';
    request.trialStartDate = trialStartDate;
    request.trialEndDate = trialEndDate;
    request.rejectionReason = '';
    await request.save();

    const notification = await Notification.create({
      user: request.user._id,
      type: 'subscription',
      title: 'Demo Approved',
      message: `Your 7-day Premium demo is active until ${trialEndDate.toLocaleDateString()}.`,
      icon: 'crown',
      actionUrl: '/food-scanner',
      metadata: {
        event: 'demo_request_approved',
        demoRequestId: request._id,
        subscriptionId: trialSubscription._id,
      },
    });

    const io = req.app.get('io');
    const activeUsers = getActiveUsers();
    const userSocketId = activeUsers.get(request.user._id.toString());
    if (io && userSocketId) {
      io.to(userSocketId).emit('notification:new', notification);
    }

    res.json({
      success: true,
      message: 'Demo request approved. 7-day premium trial activated.',
      data: {
        request,
        trialSubscription,
      },
    });
  } catch (err) {
    next(err);
  }
};

export {
  getUsers,
  getUser,
  approveDietitian,
  setUserStatus,
  setUserRole,
  getPendingDietitians,
  getAllDietitians,
  getAllConsultations,
  getStats,
  deleteUser,
  updateUser,
  getDemoRequests,
  reviewDemoRequest,
};
