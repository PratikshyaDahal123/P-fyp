import mongoose from 'mongoose';

const progressLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    weight: { type: Number }, // kg
    bmi: { type: Number },
    bodyFatPercentage: { type: Number },
    notes: { type: String },
  },
  { timestamps: true }
);

progressLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('ProgressLog', progressLogSchema);
