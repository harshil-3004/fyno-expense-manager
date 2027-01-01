const mongoose = require('mongoose');

const fynnSessionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      default: 'New Conversation',
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    dateStr: {
      type: String, // "YYYY-MM-DD"
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

// Query by user sorted by last interaction
fynnSessionSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model('FynnSession', fynnSessionSchema);
