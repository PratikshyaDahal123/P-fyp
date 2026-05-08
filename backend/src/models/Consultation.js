import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    user:    { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating:  { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String },
  },
  { timestamps: true }
);

const consultationSchema = new mongoose.Schema(
  {
    user:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    dietitian: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    date:      { type: String, required: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:MM
    endTime:   { type: String, required: true }, // HH:MM

    status: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled', 'completed', 'rejected'],
      default: 'pending',
    },

    type: {
      type: String,
      enum: ['chat', 'video', 'audio'],
      default: 'chat',
    },

    reason:  { type: String },   // user's reason for booking
    notes:   { type: String },   // dietitian's session notes
    fee:     { type: Number, default: 0 },

    cancelledBy:     { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    cancellationReason: { type: String },

    review: reviewSchema,
  },
  { timestamps: true }
);

// One active booking per user-dietitian-date-time slot
consultationSchema.index({ dietitian: 1, date: 1, startTime: 1 });
consultationSchema.index({ user: 1, date: 1 });

export default mongoose.model('Consultation', consultationSchema);
