import express from 'express';
import Withdrawal from '../models/Withdrawal.js';
import Consultation from '../models/Consultation.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/withdrawals
// @desc    Create a withdrawal request (Dietitian only)
// @access  Private (Dietitian)
router.post('/', protect, authorize('dietitian'), async (req, res) => {
  try {
    const { amount, paymentMethod, paymentDetails, notes } = req.body;

    // Calculate available balance
    const completedConsultations = await Consultation.find({
      dietitian: req.user._id,
      status: 'completed'
    });
    
    const totalEarnings = completedConsultations.reduce((sum, c) => {
      return sum + (c.fee || req.user.dietitianProfile?.consultationFee || 0);
    }, 0);

    // Get total withdrawn/pending withdrawals
    const withdrawals = await Withdrawal.find({
      dietitian: req.user._id,
      status: { $in: ['pending', 'processing', 'completed'] }
    });
    
    const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);
    const availableBalance = totalEarnings - totalWithdrawn;

    if (amount > availableBalance) {
      return res.status(400).json({
        success: false,
        message: `Insufficient balance. Available: Rs. ${availableBalance.toFixed(2)}`
      });
    }

    if (amount < 100) {
      return res.status(400).json({
        success: false,
        message: 'Minimum withdrawal amount is Rs. 100'
      });
    }

    const withdrawal = await Withdrawal.create({
      dietitian: req.user._id,
      amount,
      paymentMethod,
      paymentDetails,
      notes
    });

    await withdrawal.populate('dietitian', 'name email');

    res.status(201).json({
      success: true,
      data: withdrawal
    });
  } catch (error) {
    console.error('Create withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/withdrawals/my-withdrawals
// @desc    Get dietitian's withdrawal requests
// @access  Private (Dietitian)
router.get('/my-withdrawals', protect, authorize('dietitian'), async (req, res) => {
  try {
    const withdrawals = await Withdrawal.find({ dietitian: req.user._id })
      .sort({ createdAt: -1 });

    // Calculate stats
    const completedConsultations = await Consultation.find({
      dietitian: req.user._id,
      status: 'completed'
    });
    
    const totalEarnings = completedConsultations.reduce((sum, c) => {
      return sum + (c.fee || req.user.dietitianProfile?.consultationFee || 0);
    }, 0);

    const totalWithdrawn = withdrawals
      .filter(w => w.status === 'completed')
      .reduce((sum, w) => sum + w.amount, 0);

    const pendingWithdrawals = withdrawals
      .filter(w => ['pending', 'processing'].includes(w.status))
      .reduce((sum, w) => sum + w.amount, 0);

    const availableBalance = totalEarnings - totalWithdrawn - pendingWithdrawals;

    res.json({
      success: true,
      data: withdrawals,
      stats: {
        totalEarnings,
        totalWithdrawn,
        pendingWithdrawals,
        availableBalance
      }
    });
  } catch (error) {
    console.error('Get my withdrawals error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/withdrawals
// @desc    Get all withdrawal requests (Admin only)
// @access  Private (Admin)
router.get('/', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    const query = {};
    if (status && status !== 'all') {
      query.status = status;
    }

    const total = await Withdrawal.countDocuments(query);
    const withdrawals = await Withdrawal.find(query)
      .populate('dietitian', 'name email profilePicture dietitianProfile')
      .populate('processedBy', 'name email')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    // Calculate overall stats
    const allWithdrawals = await Withdrawal.find({});
    const stats = {
      total: allWithdrawals.length,
      pending: allWithdrawals.filter(w => w.status === 'pending').length,
      processing: allWithdrawals.filter(w => w.status === 'processing').length,
      completed: allWithdrawals.filter(w => w.status === 'completed').length,
      rejected: allWithdrawals.filter(w => w.status === 'rejected').length,
      totalAmount: allWithdrawals
        .filter(w => w.status === 'completed')
        .reduce((sum, w) => sum + w.amount, 0),
      pendingAmount: allWithdrawals
        .filter(w => ['pending', 'processing'].includes(w.status))
        .reduce((sum, w) => sum + w.amount, 0)
    };

    res.json({
      success: true,
      data: withdrawals,
      stats,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get all withdrawals error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   PUT /api/withdrawals/:id/status
// @desc    Update withdrawal status (Admin only)
// @access  Private (Admin)
router.put('/:id/status', protect, authorize('admin'), async (req, res) => {
  try {
    const { status, rejectionReason, transactionId, notes } = req.body;

    const withdrawal = await Withdrawal.findById(req.params.id);
    
    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal request not found'
      });
    }

    // Validate status transition
    const validTransitions = {
      pending: ['processing', 'completed', 'rejected'],
      processing: ['completed', 'rejected'],
      completed: [],
      rejected: []
    };

    if (!validTransitions[withdrawal.status].includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${withdrawal.status} to ${status}`
      });
    }

    // Require rejection reason for rejected status
    if (status === 'rejected' && !rejectionReason) {
      return res.status(400).json({
        success: false,
        message: 'Rejection reason is required'
      });
    }

    withdrawal.status = status;
    withdrawal.processedBy = req.user._id;
    withdrawal.processedAt = new Date();
    
    if (rejectionReason) withdrawal.rejectionReason = rejectionReason;
    if (transactionId) withdrawal.transactionId = transactionId;
    if (notes) withdrawal.notes = notes;

    await withdrawal.save();

    await withdrawal.populate('dietitian', 'name email');
    await withdrawal.populate('processedBy', 'name email');

    res.json({
      success: true,
      data: withdrawal
    });
  } catch (error) {
    console.error('Update withdrawal status error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

// @route   GET /api/withdrawals/:id
// @desc    Get single withdrawal
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const withdrawal = await Withdrawal.findById(req.params.id)
      .populate('dietitian', 'name email profilePicture')
      .populate('processedBy', 'name email');

    if (!withdrawal) {
      return res.status(404).json({
        success: false,
        message: 'Withdrawal request not found'
      });
    }

    // Check authorization
    if (req.user.role !== 'admin' && withdrawal.dietitian._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this withdrawal'
      });
    }

    res.json({
      success: true,
      data: withdrawal
    });
  } catch (error) {
    console.error('Get withdrawal error:', error);
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
});

export default router;
