import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import User from '../models/User.js';
import FoodLog from '../models/FoodLog.js';
import WaterLog from '../models/WaterLog.js';
import ActivityLog from '../models/ActivityLog.js';
import ProgressLog from '../models/ProgressLog.js';
import SleepMoodLog from '../models/SleepMoodLog.js';
import Consultation from '../models/Consultation.js';
import Message from '../models/Message.js';
import { HealthGoal } from '../models/HealthGoal.js';
import { uploadToCloudinary, deleteFromCloudinary } from '../config/cloudinary.js';

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });


const register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const {
      name, email, password,
      role,                          // 'user' | 'dietitian'  (admin created separately)
      age, gender, height, weight, goal, activityLevel, dailyCalorieGoal,
      dietitianProfile,              // only used when role === 'dietitian'
    } = req.body;

    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ success: false, message: 'Email already registered' });

    const safeRole = role === 'admin' ? 'user' : (role || 'user');

    const user = await User.create({
      name, email, password,
      role: safeRole,
      age, gender, height, weight, goal, activityLevel, dailyCalorieGoal,
      ...(safeRole === 'dietitian' && dietitianProfile ? { dietitianProfile } : {}),
    });

    res.status(201).json({
      success: true,
      token: generateToken(user._id),
      user: { _id: user._id, name: user.name, email: user.email, role: user.role, goal: user.goal },
    });
  } catch (err) { next(err); }
};


const login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    res.json({ success: true, token: generateToken(user._id), user: { _id: user._id, name: user.name, email: user.email, role: user.role, goal: user.goal } });
  } catch (err) { next(err); }
};

// @desc  Get current user profile
// @route GET /api/auth/me
const getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

// @desc  Update user profile
// @route PUT /api/auth/me
const updateMe = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { name, age, gender, height, weight, goal, activityLevel, dietaryPreferences, dailyCalorieGoal, dailyWaterGoal } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { name, age, gender, height, weight, goal, activityLevel, dietaryPreferences, dailyCalorieGoal, dailyWaterGoal },
      { new: true, runValidators: true }
    );
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// @desc  Change user password
// @route PUT /api/auth/password
const changePassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { currentPassword, newPassword } = req.body;
    
    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    }

    user.password = newPassword;
    await user.save();

    res.json({ success: true, message: 'Password updated successfully' });
  } catch (err) { next(err); }
};

// @desc  Update user settings (notifications, preferences, privacy)
// @route PUT /api/auth/settings
const updateSettings = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });

    const { notifications, preferences, privacy } = req.body;
    
    const updateObj = {};
    if (notifications) {
      Object.keys(notifications).forEach(key => {
        updateObj[`settings.notifications.${key}`] = notifications[key];
      });
    }
    if (preferences) {
      Object.keys(preferences).forEach(key => {
        updateObj[`settings.preferences.${key}`] = preferences[key];
      });
    }
    if (privacy) {
      Object.keys(privacy).forEach(key => {
        updateObj[`settings.privacy.${key}`] = privacy[key];
      });
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updateObj },
      { new: true, runValidators: true }
    );
    
    res.json({ success: true, user });
  } catch (err) { next(err); }
};

// @desc  Delete current user account with related data cleanup
// @route DELETE /api/auth/me
const deleteMe = async (req, res, next) => {
  try {
    const userId = req.user._id;

    // Collect consultations where the user participated either as user or dietitian.
    const consultations = await Consultation.find(
      { $or: [{ user: userId }, { dietitian: userId }] },
      { _id: 1 }
    );
    const consultationIds = consultations.map((c) => c._id);

    // Remove dependent data first to avoid orphaned documents.
    await Promise.all([
      FoodLog.deleteMany({ user: userId }),
      WaterLog.deleteMany({ user: userId }),
      ActivityLog.deleteMany({ user: userId }),
      ProgressLog.deleteMany({ user: userId }),
      SleepMoodLog.deleteMany({ user: userId }),
      HealthGoal.deleteMany({ user: userId }),
      Message.deleteMany({ sender: userId }),
      consultationIds.length ? Message.deleteMany({ consultation: { $in: consultationIds } }) : Promise.resolve(),
      Consultation.deleteMany({ $or: [{ user: userId }, { dietitian: userId }] }),
    ]);

    await User.findByIdAndDelete(userId);
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (err) { next(err); }
};


/**
 * Upload/Update profile picture
 * PUT /api/auth/profile-picture
 */
const uploadProfilePicture = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Delete old picture from Cloudinary if exists
    if (user.profilePicture?.publicId) {
      try {
        await deleteFromCloudinary(user.profilePicture.publicId);
      } catch (err) {
        console.error('Failed to delete old profile picture:', err);
      }
    }

    // Upload new picture
    const result = await uploadToCloudinary(
      req.file.buffer,
      'nutri-track/profiles',
      `user_${user._id}`
    );

    // Update user
    user.profilePicture = {
      url: result.url,
      publicId: result.publicId,
    };
    await user.save();

    res.json({
      success: true,
      message: 'Profile picture updated successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
      },
    });
  } catch (err) {
    next(err);
  }
};


/**
 * Delete profile picture
 * DELETE /api/auth/profile-picture
 */
const deleteProfilePicture = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.profilePicture?.publicId) {
      try {
        await deleteFromCloudinary(user.profilePicture.publicId);
      } catch (err) {
        console.error('Failed to delete profile picture from Cloudinary:', err);
      }
    }

    user.profilePicture = { url: null, publicId: null };
    await user.save();

    res.json({
      success: true,
      message: 'Profile picture deleted successfully',
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
      },
    });
  } catch (err) {
    next(err);
  }
};

export { register, login, getMe, updateMe, changePassword, updateSettings, deleteMe, uploadProfilePicture, deleteProfilePicture };
