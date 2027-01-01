const AppVersion = require('../models/AppVersion');
const AppSettings = require('../models/AppSettings');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Get latest version info & release notes for a platform
 * @route   GET /api/app/version
 * @access  Public (no auth required)
 */
const getVersionInfo = asyncHandler(async (req, res) => {
  const platform = req.query.platform || 'android';

  // Find latest active release or newest by releaseDate
  let versionDoc = await AppVersion.findOne({ platform, isLatest: true });
  if (!versionDoc) {
    versionDoc = await AppVersion.findOne({ platform }).sort({ releaseDate: -1, createdAt: -1 });
  }

  if (!versionDoc) {
    return res.status(404).json({ message: `No release info found for platform: ${platform}` });
  }

  res.json({
    id: versionDoc._id,
    version: versionDoc.version,
    latestVersion: versionDoc.version,
    releaseTitle: versionDoc.releaseTitle || `Version ${versionDoc.version}`,
    releaseDate: versionDoc.releaseDate,
    releaseNotes: versionDoc.releaseNotes || [],
    newFeatures: versionDoc.newFeatures || [],
    improvements: versionDoc.improvements || [],
    bugFixes: versionDoc.bugFixes || [],
    minimumSupportedVersion: versionDoc.minimumSupportedVersion,
    mandatory: versionDoc.mandatory,
    mandatoryReason: versionDoc.mandatoryReason,
    updateType: versionDoc.updateType,
    downloadUrl: versionDoc.downloadUrl,
    updatedAt: versionDoc.updatedAt,
  });
});

/**
 * @desc    Get AppSettings for mobile clients
 * @route   GET /api/app/settings
 * @access  Public
 */
const getPublicSettings = asyncHandler(async (req, res) => {
  const settings = await AppSettings.getSettings();
  res.json({
    maintenanceMode: settings.maintenanceMode,
    enableAI: settings.enableAI,
    enableOCR: settings.enableOCR,
    supportEmail: settings.supportEmail,
    privacyPolicyUrl: settings.privacyPolicyUrl,
    termsUrl: settings.termsUrl,
    faqUrl: settings.faqUrl,
  });
});

module.exports = {
  getVersionInfo,
  getPublicSettings,
};
