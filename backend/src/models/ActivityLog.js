import mongoose from 'mongoose';

const activityLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    activities: [
      {
        name: { type: String, required: true },
        category: {
          type: String,
          enum: ['cardio', 'strength', 'flexibility', 'sports', 'other'],
          default: 'other',
        },
        duration: { type: Number, required: true }, // minutes
        caloriesBurned: { type: Number, default: 0 },
        notes: { type: String },
      },
    ],
    totalDuration: { type: Number, default: 0 },       // minutes
    totalCaloriesBurned: { type: Number, default: 0 },
  },
  { timestamps: true }
);

activityLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('ActivityLog', activityLogSchema);
