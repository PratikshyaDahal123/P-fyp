import Consultation from '../models/Consultation.js';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { getActiveUsers } from '../config/socketServer.js';

// @desc  Book a consultation
// @route POST /api/consultations
const bookConsultation = async (req, res, next) => {
  try {
    const { dietitianId, date, startTime, endTime, type, reason } = req.body;

    const dietitian = await User.findOne({
      _id: dietitianId,
      role: 'dietitian',
      isActive: true,
      'dietitianProfile.isApproved': true,
    });
    if (!dietitian) return res.status(404).json({ success: false, message: 'Dietitian not found or not approved' });

    // Check slot conflict
    const conflict = await Consultation.findOne({
      dietitian: dietitianId,
      date,
      startTime,
      status: { $in: ['pending', 'confirmed'] },
    });
    if (conflict) return res.status(409).json({ success: false, message: 'This time slot is already booked' });

    const consultation = await Consultation.create({
      user:      req.user._id,
      dietitian: dietitianId,
      date,
      startTime,
      endTime,
      type:      type || 'chat',
      reason,
      fee:       dietitian.dietitianProfile.consultationFee || 0,
    });

    const notification = await Notification.create({
      user: dietitianId,
      type: 'consultation',
      title: 'New Consultation Booking',
      message: `${req.user.name || 'A user'} booked a consultation on ${date} at ${startTime}.`,
      icon: 'calendar',
      actionUrl: '/dietitian/consultations',
      metadata: {
        event: 'consultation_booked',
        consultationId: consultation._id,
        bookedBy: req.user._id,
      },
    });

    const io = req.app.get('io');
    const activeUsers = getActiveUsers();
    const dietitianSocketId = activeUsers.get(String(dietitianId));
    if (io && dietitianSocketId) {
      io.to(dietitianSocketId).emit('notification:new', notification);
    }

    res.status(201).json({ success: true, data: consultation });
  } catch (err) { next(err); }
};

// @desc  Get user's own consultations
// @route GET /api/consultations
const getUserConsultations = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { user: req.user._id };
    if (status) query.status = status;

    const consultations = await Consultation.find(query)
      .populate('dietitian', 'name email dietitianProfile.specializations dietitianProfile.rating')
      .sort({ date: -1 });

    res.json({ success: true, count: consultations.length, data: consultations });
  } catch (err) { next(err); }
};

// @desc  Get single consultation
// @route GET /api/consultations/:id
const getConsultation = async (req, res, next) => {
  try {
    const consultation = await Consultation.findById(req.params.id)
      .populate('user',      'name email age gender')
      .populate('dietitian', 'name email dietitianProfile');

    if (!consultation) return res.status(404).json({ success: false, message: 'Consultation not found' });

    // Only involved parties can view
    const id = req.user._id.toString();
    if (id !== consultation.user._id.toString() && id !== consultation.dietitian._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Access denied' });
    }

    res.json({ success: true, data: consultation });
  } catch (err) { next(err); }
};

// @desc  Dietitian confirms or rejects a booking
// @route PUT /api/consultations/:id/respond
const respondToBooking = async (req, res, next) => {
  try {
    const { status, notes } = req.body; // 'confirmed' or 'rejected'

    if (!['confirmed', 'rejected'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be confirmed or rejected' });
    }

    const consultation = await Consultation.findOne({ _id: req.params.id, dietitian: req.user._id });
    if (!consultation) return res.status(404).json({ success: false, message: 'Consultation not found' });
    if (consultation.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Consultation already responded to' });
    }

    consultation.status = status;
    if (notes) consultation.notes = notes;
    await consultation.save();

    if (status === 'confirmed') {
      const notification = await Notification.create({
        user: consultation.user,
        type: 'consultation',
        title: 'Consultation Confirmed',
        message: `${req.user.name || 'Your dietitian'} accepted your booking for ${consultation.date} at ${consultation.startTime}.`,
        icon: 'calendar-check',
        actionUrl: '/messages',
        metadata: {
          event: 'consultation_confirmed',
          consultationId: consultation._id,
          dietitianId: consultation.dietitian,
        },
      });

      const io = req.app.get('io');
      const activeUsers = getActiveUsers();
      const userSocketId = activeUsers.get(consultation.user.toString());
      if (io && userSocketId) {
        io.to(userSocketId).emit('notification:new', notification);
      }
    }

    res.json({ success: true, data: consultation });
  } catch (err) { next(err); }
};

// @desc  Mark consultation as completed (dietitian)
// @route PUT /api/consultations/:id/complete
const completeConsultation = async (req, res, next) => {
  try {
    const { notes } = req.body;
    const consultation = await Consultation.findOne({ _id: req.params.id, dietitian: req.user._id, status: 'confirmed' });
    if (!consultation) return res.status(404).json({ success: false, message: 'Active consultation not found' });

    consultation.status = 'completed';
    if (notes) consultation.notes = notes;
    await consultation.save();

    res.json({ success: true, data: consultation });
  } catch (err) { next(err); }
};

// @desc  Cancel a consultation (user or dietitian)
// @route PUT /api/consultations/:id/cancel
const cancelConsultation = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const consultation = await Consultation.findById(req.params.id);
    if (!consultation) return res.status(404).json({ success: false, message: 'Consultation not found' });

    const userId = req.user._id.toString();
    const isOwner = userId === consultation.user.toString() || userId === consultation.dietitian.toString() || req.user.role === 'admin';
    if (!isOwner) return res.status(403).json({ success: false, message: 'Access denied' });

    if (['completed', 'cancelled'].includes(consultation.status)) {
      return res.status(400).json({ success: false, message: 'Cannot cancel a completed or already cancelled consultation' });
    }

    consultation.status = 'cancelled';
    consultation.cancelledBy = req.user._id;
    consultation.cancellationReason = reason;
    await consultation.save();

    res.json({ success: true, data: consultation });
  } catch (err) { next(err); }
};

// @desc  Submit a review for a completed consultation (user only)
// @route POST /api/consultations/:id/review
const submitReview = async (req, res, next) => {
  try {
    const { rating, comment } = req.body;
    const consultation = await Consultation.findOne({ _id: req.params.id, user: req.user._id, status: 'completed' });
    if (!consultation) return res.status(404).json({ success: false, message: 'Completed consultation not found' });
    if (consultation.review) return res.status(400).json({ success: false, message: 'Review already submitted' });

    consultation.review = { user: req.user._id, rating, comment };
    await consultation.save();

    // Update dietitian average rating
    const allReviews = await Consultation.find({ dietitian: consultation.dietitian, 'review.rating': { $exists: true } });
    const avg = allReviews.reduce((s, c) => s + c.review.rating, 0) / allReviews.length;
    await User.findByIdAndUpdate(consultation.dietitian, {
      'dietitianProfile.rating':       +avg.toFixed(1),
      'dietitianProfile.totalReviews': allReviews.length,
    });

    res.status(201).json({ success: true, data: consultation.review });
  } catch (err) { next(err); }
};

export { bookConsultation, getUserConsultations, getConsultation, respondToBooking, completeConsultation, cancelConsultation, submitReview };
