const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

/**
 * Default permission set — every permission starts as false.
 * Super admins bypass permission checks entirely.
 */
const DEFAULT_PERMISSIONS = {
  dashboard: false,
  users: false,
  notifications: false,
  analytics: false,
  settings: false,
  roadmap: false,
  aiLogs: false,
  ocrLogs: false,
  feedback: false,
  adminManagement: false,
  appUpdates: false,
  deleteUsers: false,
};

const ROLES = ['super_admin', 'admin', 'support', 'developer', 'analyst'];

const adminSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [8, 'Password must be at least 8 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ROLES,
      default: 'admin',
    },
    status: {
      type: String,
      enum: ['active', 'inactive'],
      default: 'active',
    },
    avatar: {
      type: String,
      default: '',
    },
    permissions: {
      dashboard: { type: Boolean, default: false },
      users: { type: Boolean, default: false },
      notifications: { type: Boolean, default: false },
      analytics: { type: Boolean, default: false },
      settings: { type: Boolean, default: false },
      roadmap: { type: Boolean, default: false },
      aiLogs: { type: Boolean, default: false },
      ocrLogs: { type: Boolean, default: false },
      feedback: { type: Boolean, default: false },
      adminManagement: { type: Boolean, default: false },
      appUpdates: { type: Boolean, default: false },
      deleteUsers: { type: Boolean, default: false },
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    loginHistory: [
      {
        ip: { type: String, default: '' },
        userAgent: { type: String, default: '' },
        timestamp: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

// Hash password before saving
adminSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare entered password with hashed password
adminSchema.methods.matchPassword = async function (enteredPassword) {
  return bcrypt.compare(enteredPassword, this.password);
};

// Remove password from JSON output
adminSchema.methods.toJSON = function () {
  const admin = this.toObject();
  delete admin.password;
  // Keep only last 10 login history entries in output
  if (admin.loginHistory && admin.loginHistory.length > 10) {
    admin.loginHistory = admin.loginHistory.slice(-10);
  }
  return admin;
};

/**
 * Check if an admin has a specific permission.
 * Super admins always return true.
 */
adminSchema.methods.hasPermission = function (permissionKey) {
  if (this.role === 'super_admin') return true;
  return !!this.permissions[permissionKey];
};

module.exports = mongoose.model('Admin', adminSchema);
module.exports.ROLES = ROLES;
module.exports.DEFAULT_PERMISSIONS = DEFAULT_PERMISSIONS;
