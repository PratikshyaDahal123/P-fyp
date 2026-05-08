import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    consultation: { type: mongoose.Schema.Types.ObjectId, ref: 'Consultation', required: true },
    sender:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderRole:   { type: String, enum: ['user', 'dietitian', 'admin'], required: true },

    content:      { type: String },
    attachmentUrl: { type: String }, // optional file/image URL

    messageType: {
      type: String,
      enum: ['text', 'image', 'file', 'system'],
      default: 'text',
    },

    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
  },
  { timestamps: true }
);

messageSchema.index({ consultation: 1, createdAt: 1 });

export default mongoose.model('Message', messageSchema);
