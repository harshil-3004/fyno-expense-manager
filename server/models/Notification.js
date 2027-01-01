const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    imageUrl: {
      type: String,
      default: '',
    },
    target: {
      type: String,
      enum: ['everyone', 'regular', 'premium', 'android', 'ios', 'user'],
      default: 'everyone',
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    sendPush: {
      type: Boolean,
      default: true,
    },
    sendInApp: {
      type: Boolean,
      default: true,
    },
    deliveryMethod: {
      type: String,
      enum: ['both', 'push', 'inapp'],
      default: 'both',
    },
    type: {
      type: String,
      enum: ['announcement', 'update', 'reminder', 'promotion', 'security', 'maintenance'],
      default: 'announcement',
    },
    status: {
      type: String,
      enum: ['draft', 'sent', 'failed', 'scheduled'],
      default: 'sent',
    },
    scheduledAt: {
      type: Date,
      default: null,
    },
    sentAt: {
      type: Date,
      default: null,
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Admin',
      default: null,
    },
    readBy: [
      {
        userId: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
        },
        readAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    deletedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    deliveryStats: {
      sent: { type: Number, default: 0 },
      delivered: { type: Number, default: 0 },
      failed: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

notificationSchema.index({ createdAt: -1 });
notificationSchema.index({ status: 1 });
notificationSchema.index({ target: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
