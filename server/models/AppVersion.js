const mongoose = require('mongoose');

const appVersionSchema = new mongoose.Schema(
  {
    platform: {
      type: String,
      enum: ['android', 'ios'],
      required: true,
      default: 'android',
    },
    version: {
      type: String,
      required: [true, 'Release version is required'],
      trim: true,
    },
    releaseTitle: {
      type: String,
      default: '',
      trim: true,
    },
    releaseDate: {
      type: Date,
      default: Date.now,
    },
    releaseNotes: {
      type: [String],
      default: [],
    },
    newFeatures: {
      type: [String],
      default: [],
    },
    improvements: {
      type: [String],
      default: [],
    },
    bugFixes: {
      type: [String],
      default: [],
    },
    isLatest: {
      type: Boolean,
      default: true,
    },
    minimumSupportedVersion: {
      type: String,
      default: '1.0.0',
    },
    mandatory: {
      type: Boolean,
      default: false,
    },
    mandatoryReason: {
      type: String,
      default: '',
    },
    updateType: {
      type: String,
      enum: ['apk', 'playstore', 'appstore'],
      default: 'apk',
    },
    downloadUrl: {
      type: String,
      default: 'https://fyno.app/download/fyno.apk',
    },
  },
  {
    timestamps: true,
  }
);

appVersionSchema.index({ platform: 1, isLatest: -1, releaseDate: -1 });

/**
 * Seeds default release version if database collection is empty
 */
appVersionSchema.statics.seed = async function (platform = 'android') {
  const existing = await this.findOne({ platform });
  if (!existing) {
    await this.create({
      platform,
      version: '1.0.0',
      releaseTitle: 'Phase 7 — Premium Redesign & Notification Engine',
      releaseDate: new Date(),
      isLatest: true,
      minimumSupportedVersion: '1.0.0',
      mandatory: false,
      mandatoryReason: '',
      releaseNotes: [
        'Redesigned Profile & Settings Screen with Apple-style Navigation',
        'Notification Center Inbox with Timeline Grouping',
        'Real-time Financial Health Score calculation',
      ],
      newFeatures: [
        'Dedicated Finance Preferences, AI Privacy, and Storage sub-screens',
        'Daily Reminder time selection & message customization',
        'Dual Push & In-App Notification Delivery Engine',
      ],
      improvements: [
        'Smoother 60 FPS glassmorphism UI transitions',
        'Optimized Redux store caching & state synchronization',
      ],
      bugFixes: [
        'Resolved Ionicon family name warnings',
        'Fixed notification authorization token header resolution',
      ],
      updateType: 'apk',
      downloadUrl: 'https://fyno.app/download/fyno.apk',
    });
    console.log(`📦 AppVersion seed created for platform: ${platform}`);
  }
};

module.exports = mongoose.model('AppVersion', appVersionSchema);
