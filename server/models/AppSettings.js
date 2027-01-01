const mongoose = require('mongoose');

const appSettingsSchema = new mongoose.Schema(
  {
    maintenanceMode: { type: Boolean, default: false },
    enableAI: { type: Boolean, default: true },
    enableOCR: { type: Boolean, default: true },
    enableNotifications: { type: Boolean, default: true },
    enableRegistration: { type: Boolean, default: true },
    supportEmail: { type: String, default: '' },
    privacyPolicyUrl: { type: String, default: '' },
    termsUrl: { type: String, default: '' },
    faqUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

/**
 * Ensure a singleton settings document exists.
 */
appSettingsSchema.statics.seed = async function () {
  const count = await this.countDocuments();
  if (count === 0) {
    await this.create({});
    console.log('⚙️  AppSettings seed created');
  }
};

/**
 * Get the single settings document (create if missing).
 */
appSettingsSchema.statics.getSettings = async function () {
  let settings = await this.findOne();
  if (!settings) {
    settings = await this.create({});
  }
  return settings;
};

module.exports = mongoose.model('AppSettings', appSettingsSchema);
