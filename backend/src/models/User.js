import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name:     { type: String, required: true, trim: true },
    email:    { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, minlength: 6, select: false },

    // ── Profile Picture ─────────────────────────────────────────────────────
    profilePicture: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }, // Cloudinary public ID for deletion
    },

    // ── Role ───────────────────────────────────────────────────────────────
    role: {
      type: String,
      enum: ['user', 'dietitian', 'admin'],
      default: 'user',
    },
    isActive: { type: Boolean, default: true }, // admin can deactivate

    // ── Normal user fields ─────────────────────────────────────────────────
    age:    { type: Number },
    gender: { type: String, enum: ['male', 'female', 'other'] },
    height: { type: Number }, // cm
    weight: { type: Number }, // kg
    goal: {
      type: String,
      enum: ['weight_loss', 'maintenance', 'weight_gain'],
      default: 'maintenance',
    },
    activityLevel: {
      type: String,
      enum: ['sedentary', 'lightly_active', 'moderately_active', 'very_active', 'extra_active'],
      default: 'sedentary',
    },
    dietaryPreferences: [{ type: String }],
    dailyCalorieGoal: { type: Number, default: 2000 },
    dailyWaterGoal:   { type: Number, default: 2500 }, // ml

    // ── Settings & Preferences ─────────────────────────────────────────────
    settings: {
      notifications: {
        mealReminders:    { type: Boolean, default: true },
        waterReminders:   { type: Boolean, default: true },
        progressUpdates:  { type: Boolean, default: true },
        emailNotifications: { type: Boolean, default: false },
        consultationReminders: { type: Boolean, default: true },
      },
      preferences: {
        units: { 
          type: String, 
          enum: ['metric', 'imperial'], 
          default: 'metric' 
        },
        theme: { 
          type: String, 
          enum: ['light', 'dark', 'system'], 
          default: 'system' 
        },
        language: { type: String, default: 'en' },
      },
      privacy: {
        profileVisibility: {
          type: String, 
          enum: ['public', 'friends', 'private'], 
          default: 'public' 
        },
        showActivityStatus: { type: Boolean, default: true },
        allowDietitianContact: { type: Boolean, default: true },
        shareProgressWithDietitian: { type: Boolean, default: true },
      },
    },

    // ── Dietitian-specific fields ──────────────────────────────────────────
    dietitianProfile: {
      specializations:  [{ type: String }], // e.g. ['diabetes', 'obesity']
      qualifications:   [{ type: String }], // e.g. ['RD', 'MSc Nutrition']
      bio:              { type: String },
      experience:       { type: Number },   // years
      consultationFee:  { type: Number, default: 0 }, // per session (currency-agnostic)
      isApproved:       { type: Boolean, default: false }, // admin approves
      rating:           { type: Number, default: 0, min: 0, max: 5 },
      totalReviews:     { type: Number, default: 0 },
      availability: [
        {
          day: {
            type: String,
            enum: ['monday','tuesday','wednesday','thursday','friday','saturday','sunday'],
          },
          slots: [{ startTime: String, endTime: String }], // 'HH:MM'
        },
      ],
    },
  },
  { timestamps: true }
);

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

export default mongoose.model('User', userSchema);
