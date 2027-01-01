const mongoose = require('mongoose');

const fynnConversationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'FynnSession',
      index: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    intent: {
      type: String,
      required: true,
      trim: true,
    },
    response: {
      type: String,
      required: true,
      trim: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to quickly fetch user history in chronological order
fynnConversationSchema.index({ userId: 1, createdAt: 1 });

module.exports = mongoose.model('FynnConversation', fynnConversationSchema);
