import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['message', 'consultation', 'achievement', 'subscription', 'system', 'reminder', 'goal'],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  icon: {
    type: String,
    default: 'bell'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  readAt: {
    type: Date
  },
  actionUrl: {
    type: String
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Index for efficient querying
notificationSchema.index({ user: 1, createdAt: -1 });
notificationSchema.index({ user: 1, isRead: 1 });

// Static method to create and emit notification
notificationSchema.statics.createAndEmit = async function(io, activeUsers, notificationData) {
  const notification = await this.create(notificationData);
  
  // Emit to user if online
  const userSocketId = activeUsers.get(notificationData.user.toString());
  if (userSocketId) {
    io.to(userSocketId).emit('notification:new', notification);
  }
  
  return notification;
};

// Static method to get unread count
notificationSchema.statics.getUnreadCount = async function(userId) {
  return this.countDocuments({ user: userId, isRead: false });
};

export default mongoose.model('Notification', notificationSchema);
