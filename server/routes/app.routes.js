const router = require('express').Router();
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const { getVersionInfo, getPublicSettings } = require('../controllers/app.controller');
const {
  getUpcomingFeatures,
  createFeature,
  updateFeature,
  deleteFeature,
} = require('../controllers/upcomingFeature.controller');
const {
  getUserNotifications,
  markAllUserNotificationsAsRead,
  deleteUserNotification,
} = require('../controllers/userNotification.controller');

// Optional Auth middleware (populates req.user if Bearer token present, without failing if absent)
const optionalAuth = async (req, res, next) => {
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      const token = req.headers.authorization.split(' ')[1];
      const decoded = jwt.verify(token, config.jwtSecret);
      req.user = await User.findById(decoded.id).select('-password');
    } catch (e) {}
  }
  next();
};

// ── Version Info & Public Settings ──
router.get('/version', getVersionInfo);
router.get('/settings', getPublicSettings);

// ── Upcoming Features (Public Roadmap) ──
router.get('/upcoming-features', getUpcomingFeatures);
router.post('/upcoming-features', createFeature);
router.put('/upcoming-features/:id', updateFeature);
router.delete('/upcoming-features/:id', deleteFeature);

// ── In-App Notifications (Mobile App Inbox) ──
router.get('/notifications', optionalAuth, getUserNotifications);
router.post('/notifications/read-all', optionalAuth, markAllUserNotificationsAsRead);
router.delete('/notifications/:id', optionalAuth, deleteUserNotification);

module.exports = router;
