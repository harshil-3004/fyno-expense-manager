const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');

const protect = async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Not authorized. No token provided.' });
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = await User.findById(decoded.id).select('-password');

    if (!req.user) {
      return res.status(401).json({ message: 'Not authorized. User not found.' });
    }

    next();
  } catch (error) {
    return res.status(401).json({ message: 'Not authorized. Invalid token.' });
  }
};

/**
 * Verify a short-lived reset token issued during forgot-password flow.
 * Uses a separate JWT secret to prevent misuse of regular auth tokens.
 */
const verifyResetToken = (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith('Bearer')
  ) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({ message: 'Reset token is required.' });
  }

  try {
    const decoded = jwt.verify(token, config.jwtResetSecret);

    if (decoded.purpose !== 'resetPassword') {
      return res.status(401).json({ message: 'Invalid reset token.' });
    }

    req.resetEmail = decoded.email;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Reset token has expired. Please request a new one.' });
    }
    return res.status(401).json({ message: 'Invalid reset token.' });
  }
};

module.exports = { protect, verifyResetToken };

