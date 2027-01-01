const jwt = require('jsonwebtoken');
const config = require('../config');
const Admin = require('../models/Admin');

/**
 * Protect admin routes — verifies JWT and attaches req.admin.
 * Uses the same JWT_SECRET as user auth (tokens are distinguished by model lookup).
 * Admin tokens include { id, isAdmin: true }.
 */
const protectAdmin = async (req, res, next) => {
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

    // Ensure token was issued for an admin
    if (!decoded.isAdmin) {
      return res.status(401).json({ message: 'Not authorized. Invalid admin token.' });
    }

    const admin = await Admin.findById(decoded.id);

    if (!admin) {
      return res.status(401).json({ message: 'Not authorized. Admin not found.' });
    }

    if (admin.status !== 'active') {
      return res.status(403).json({ message: 'Account deactivated. Contact a super admin.' });
    }

    req.admin = admin;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired. Please login again.' });
    }
    return res.status(401).json({ message: 'Not authorized. Invalid token.' });
  }
};

/**
 * Require specific permission(s). Super admins bypass all checks.
 * Usage: requirePermission('users') or requirePermission('users', 'deleteUsers')
 */
const requirePermission = (...permissions) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ message: 'Not authorized.' });
    }

    // Super admin bypasses all permission checks
    if (req.admin.role === 'super_admin') {
      return next();
    }

    const hasAll = permissions.every((perm) => req.admin.permissions[perm] === true);

    if (!hasAll) {
      return res.status(403).json({
        message: 'Insufficient permissions.',
        required: permissions,
      });
    }

    next();
  };
};

/**
 * Require specific role(s).
 * Usage: requireRole('super_admin') or requireRole('super_admin', 'admin')
 */
const requireRole = (...roles) => {
  return (req, res, next) => {
    if (!req.admin) {
      return res.status(401).json({ message: 'Not authorized.' });
    }

    if (!roles.includes(req.admin.role)) {
      return res.status(403).json({
        message: 'Insufficient role privileges.',
        required: roles,
      });
    }

    next();
  };
};

module.exports = { protectAdmin, requirePermission, requireRole };
