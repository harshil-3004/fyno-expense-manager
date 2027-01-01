const UpcomingFeature = require('../models/UpcomingFeature');
const asyncHandler = require('../middleware/asyncHandler');

/**
 * @desc    Get all visible upcoming features (sorted by order)
 * @route   GET /api/app/upcoming-features
 * @access  Public
 */
const getUpcomingFeatures = asyncHandler(async (req, res) => {
  const features = await UpcomingFeature.find({ isVisible: true })
    .sort({ order: 1, createdAt: -1 })
    .lean();

  res.json(features);
});

/**
 * @desc    Create a new upcoming feature
 * @route   POST /api/app/upcoming-features
 * @access  Public (protect with admin middleware when admin panel is added)
 */
const createFeature = asyncHandler(async (req, res) => {
  const feature = await UpcomingFeature.create(req.body);
  res.status(201).json(feature);
});

/**
 * @desc    Update an upcoming feature
 * @route   PUT /api/app/upcoming-features/:id
 * @access  Public (protect with admin middleware when admin panel is added)
 */
const updateFeature = asyncHandler(async (req, res) => {
  const feature = await UpcomingFeature.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!feature) {
    return res.status(404).json({ message: 'Feature not found' });
  }

  res.json(feature);
});

/**
 * @desc    Delete an upcoming feature
 * @route   DELETE /api/app/upcoming-features/:id
 * @access  Public (protect with admin middleware when admin panel is added)
 */
const deleteFeature = asyncHandler(async (req, res) => {
  const feature = await UpcomingFeature.findByIdAndDelete(req.params.id);

  if (!feature) {
    return res.status(404).json({ message: 'Feature not found' });
  }

  res.json({ message: 'Feature removed' });
});

module.exports = {
  getUpcomingFeatures,
  createFeature,
  updateFeature,
  deleteFeature,
};
