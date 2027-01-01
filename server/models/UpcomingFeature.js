const mongoose = require('mongoose');

const upcomingFeatureSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Feature title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Short description is required'],
      trim: true,
    },
    detailedDescription: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: 'General',
      trim: true,
    },
    icon: {
      type: String,
      default: 'sparkles-outline',
    },
    status: {
      type: String,
      enum: ['planned', 'development', 'testing', 'released'],
      required: true,
      default: 'planned',
    },
    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    estimatedRelease: {
      type: String,
      default: null,
    },
    order: {
      type: Number,
      default: 0,
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

upcomingFeatureSchema.index({ order: 1, createdAt: -1 });

/**
 * Seeds default roadmap features if database collection is empty
 */
upcomingFeatureSchema.statics.seed = async function () {
  const count = await this.countDocuments();
  if (count > 0) return;

  const defaults = [
    {
      title: 'OCR Receipt Scanner',
      description: 'Scan receipts and automatically extract expenses using AI-powered text recognition.',
      category: 'AI & Machine Learning',
      icon: 'document-text-outline',
      status: 'development',
      progress: 80,
      estimatedRelease: 'July 2026',
      order: 1,
      isVisible: true,
    },
    {
      title: 'Smart Budget Alerts',
      description: 'Get notified when you are close to exceeding your monthly budget for any category.',
      category: 'Budgeting',
      icon: 'notifications-outline',
      status: 'development',
      progress: 60,
      estimatedRelease: 'August 2026',
      order: 2,
      isVisible: true,
    },
    {
      title: 'Biometric Authentication',
      description: 'Secure your financial data with fingerprint or face recognition lock.',
      category: 'Security',
      icon: 'finger-print-outline',
      status: 'testing',
      progress: 90,
      estimatedRelease: 'July 2026',
      order: 3,
      isVisible: true,
    },
    {
      title: 'Family Wallet',
      description: 'Share expenses and budgets with family members in a collaborative workspace.',
      category: 'Collaborative Finance',
      icon: 'people-outline',
      status: 'planned',
      progress: 0,
      estimatedRelease: 'Q4 2026',
      order: 4,
      isVisible: true,
    },
    {
      title: 'Cloud Backup & Sync',
      description: 'Automatically back up your financial data and sync across multiple devices.',
      category: 'Data & Sync',
      icon: 'cloud-upload-outline',
      status: 'planned',
      progress: 10,
      estimatedRelease: 'Q4 2026',
      order: 5,
      isVisible: true,
    },
    {
      title: 'Voice Expense Logging',
      description: 'Log expenses naturally using voice commands powered by Fynn AI.',
      category: 'AI & Machine Learning',
      icon: 'mic-outline',
      status: 'released',
      progress: 100,
      estimatedRelease: null,
      order: 6,
      isVisible: true,
    },
  ];

  await this.insertMany(defaults);
  console.log(`🚀 UpcomingFeature seed created (${defaults.length} features)`);
};

module.exports = mongoose.model('UpcomingFeature', upcomingFeatureSchema);
