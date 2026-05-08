import User from '../models/User.js';
import Consultation from '../models/Consultation.js';
import Notification from '../models/Notification.js';
import { getActiveUsers } from '../config/socketServer.js';

const isDietitianProfileComplete = (profile = {}) => {
  const qualificationsOk = Array.isArray(profile.qualifications)
    ? profile.qualifications.length > 0
    : Boolean(String(profile.qualifications || '').trim());

  return (
    qualificationsOk &&
    Array.isArray(profile.specializations) && profile.specializations.length > 0 &&
    Boolean(String(profile.bio || '').trim()) &&
    Number(profile.experience || 0) > 0 &&
    Number(profile.consultationFee || 0) > 0
  );
};

// @desc  Get all approved dietitians (public listing)
// @route GET /api/dietitians
const getDietitians = async (req, res, next) => {
  try {
    const { specialization, minRating, maxFee, search } = req.query;
    const query = { role: 'dietitian', isActive: true, 'dietitianProfile.isApproved': true };

    if (specialization) query['dietitianProfile.specializations'] = specialization;
    if (minRating)      query['dietitianProfile.rating'] = { $gte: parseFloat(minRating) };
    if (maxFee)         query['dietitianProfile.consultationFee'] = { $lte: parseFloat(maxFee) };
    if (search)         query.name = { $regex: search, $options: 'i' };

    const dietitians = await User.find(query).select(
      'name email dietitianProfile.specializations dietitianProfile.qualifications dietitianProfile.bio dietitianProfile.experience dietitianProfile.consultationFee dietitianProfile.rating dietitianProfile.totalReviews dietitianProfile.availability'
    );
    res.json({ success: true, count: dietitians.length, data: dietitians });
  } catch (err) { next(err); }
};

// @desc  Get single dietitian profile (public)
// @route GET /api/dietitians/:id
const getDietitian = async (req, res, next) => {
  try {
    const dietitian = await User.findOne({
      _id: req.params.id,
      role: 'dietitian',
      isActive: true,
      'dietitianProfile.isApproved': true,
    }).select('-password');

    if (!dietitian) return res.status(404).json({ success: false, message: 'Dietitian not found' });
    res.json({ success: true, data: dietitian });
  } catch (err) { next(err); }
};

// @desc  Update own dietitian profile
// @route PUT /api/dietitians/profile
const updateProfile = async (req, res, next) => {
  try {
    const currentUser = await User.findById(req.user._id).select('-password');
    if (!currentUser) {
      return res.status(404).json({ success: false, message: 'Dietitian not found' });
    }

    const wasProfileComplete = isDietitianProfileComplete(currentUser.dietitianProfile || {});

    const { specializations, qualifications, bio, experience, consultationFee, availability } = req.body;

    const normalizedSpecializations = Array.isArray(specializations)
      ? specializations.map((item) => String(item || '').trim()).filter(Boolean)
      : [];

    const normalizedQualifications = Array.isArray(qualifications)
      ? qualifications.map((item) => String(item || '').trim()).filter(Boolean)
      : String(qualifications || '')
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);

    const normalizedAvailability = Array.isArray(availability) ? availability : [];

    const normalizedExperience = Number.isFinite(Number(experience)) ? Number(experience) : 0;
    const normalizedConsultationFee = Number.isFinite(Number(consultationFee)) ? Number(consultationFee) : 0;

    const user = await User.findByIdAndUpdate(
      currentUser._id,
      {
        $set: {
          'dietitianProfile.specializations': normalizedSpecializations,
          'dietitianProfile.qualifications':  normalizedQualifications,
          'dietitianProfile.bio':             String(bio || '').trim(),
          'dietitianProfile.experience':      normalizedExperience,
          'dietitianProfile.consultationFee': normalizedConsultationFee,
          'dietitianProfile.availability':    normalizedAvailability,
        },
      },
      { new: true, runValidators: true }
    ).select('-password');

    const isProfileCompleteNow = isDietitianProfileComplete(user?.dietitianProfile || {});

    if (!wasProfileComplete && isProfileCompleteNow) {
      const adminUsers = await User.find({ role: 'admin', isActive: true }).select('_id');
      const adminIds = adminUsers.map((admin) => admin._id.toString());

      const io = req.app.get('io');
      const activeUsers = getActiveUsers();

      for (const adminId of adminIds) {
        const existingNotification = await Notification.findOne({
          user: adminId,
          type: 'system',
          'metadata.event': 'dietitian_profile_completed',
          'metadata.dietitianId': user._id,
        });

        if (existingNotification) continue;

        const notification = await Notification.create({
          user: adminId,
          type: 'system',
          title: 'Dietitian Profile Completed',
          message: `${user.name} has completed their dietitian profile and is ready for review.`,
          icon: 'user-check',
          actionUrl: '/admin/dietitians',
          metadata: {
            event: 'dietitian_profile_completed',
            dietitianId: user._id,
            dietitianName: user.name,
          },
        });

        const adminSocketId = activeUsers.get(adminId);
        if (io && adminSocketId) {
          io.to(adminSocketId).emit('notification:new', notification);
        }
      }
    }

    res.json({ success: true, data: user });
  } catch (err) { next(err); }
};

// @desc  Get dietitian's own consultations
// @route GET /api/dietitians/my-consultations
const myConsultations = async (req, res, next) => {
  try {
    const { status } = req.query;
    const query = { dietitian: req.user._id };
    if (status) query.status = status;

    const consultations = await Consultation.find(query)
      .populate('user', 'name email age gender')
      .sort({ date: -1, startTime: -1 });

    res.json({ success: true, count: consultations.length, data: consultations });
  } catch (err) { next(err); }
};

export { isDietitianProfileComplete, getDietitians, getDietitian, updateProfile, myConsultations };
