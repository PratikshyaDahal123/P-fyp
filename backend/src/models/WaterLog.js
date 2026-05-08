import mongoose from 'mongoose';

const waterLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD
    entries: [
      {
        amount: { type: Number, required: true }, // ml
        time: { type: String },
      },
    ],
    totalIntake: { type: Number, default: 0 }, // ml
  },
  { timestamps: true }
);

waterLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('WaterLog', waterLogSchema);
