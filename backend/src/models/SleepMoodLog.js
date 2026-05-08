import mongoose from 'mongoose';

const sleepMoodLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    date: { type: String, required: true }, // YYYY-MM-DD

    // ── Sleep ──────────────────────────────────────────────────────────────
    sleep: {
      bedtime:   { type: String },  // HH:MM (24h)
      wakeTime:  { type: String },  // HH:MM (24h)
      duration:  { type: Number },  // hours (calculated)
      quality:   { type: Number, min: 1, max: 5 }, // 1=terrible, 5=excellent
      notes:     { type: String },
    },

    // ── Mood entries (can log multiple times a day) ────────────────────────
    moods: [
      {
        time:   { type: String }, // HH:MM
        score:  { type: Number, required: true, min: 1, max: 5 }, // 1=awful, 5=great
        label:  {
          type: String,
          enum: ['awful', 'bad', 'okay', 'good', 'great'],
          default: 'okay',
        },
        tags:   [{ type: String }], // e.g. ['stressed', 'energetic', 'calm']
        notes:  { type: String },
      },
    ],

    // ── Averages ───────────────────────────────────────────────────────────
    avgMood: { type: Number, default: 0 },
  },
  { timestamps: true }
);

sleepMoodLogSchema.index({ user: 1, date: 1 }, { unique: true });

export default mongoose.model('SleepMoodLog', sleepMoodLogSchema);
