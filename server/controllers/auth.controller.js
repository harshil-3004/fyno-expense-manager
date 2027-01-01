const { validationResult } = require('express-validator');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const User = require('../models/User');
const PendingRegistration = require('../models/PendingRegistration');
const OTP = require('../models/OTP');
const Expense = require('../models/Expense');
const Income = require('../models/Income');
const generateToken = require('../utils/generateToken');
const asyncHandler = require('../middleware/asyncHandler');
const config = require('../config');
const AppSettings = require('../models/AppSettings');
const { normalizeEmail, createAndSendOTP, verifyOTP, deleteOTP, checkResendCooldown } = require('../services/otp.service');

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/**
 * Extract first validation error message or return null.
 */
const getValidationError = (req) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errors.array()[0].msg;
  }
  return null;
};

/**
 * Build a consistent user response object.
 */
const formatUserResponse = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  mobile: user.mobile,
  avatar: user.avatar,
  currency: user.currency,
  darkMode: user.darkMode,
  notificationPrefs: user.notificationPrefs,
  createdAt: user.createdAt,
});

// ---------------------------------------------------------------------------
// Registration Flow
// ---------------------------------------------------------------------------

/**
 * @desc    Request registration OTP
 * @route   POST /api/auth/register/request
 * @access  Public
 */
const registerRequest = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const settings = await AppSettings.getSettings();
  if (!settings.enableRegistration) {
    return res.status(403).json({ message: 'Registrations are currently suspended by the administrator.' });
  }

  const { name, email, password, currency, mobile, avatar } = req.body;
  const normalizedEmail = normalizeEmail(email);

  // Check if email already registered
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    return res.status(400).json({ message: 'An account with this email already exists.' });
  }

  // Check if mobile already registered
  const existingMobile = await User.findOne({ mobile });
  if (existingMobile) {
    return res.status(400).json({ message: 'An account with this mobile number already exists.' });
  }

  // Hash password before storing in pending registration
  const salt = await bcrypt.genSalt(12);
  const passwordHash = await bcrypt.hash(password, salt);

  const expiresAt = new Date(Date.now() + config.otpExpireMinutes * 60 * 1000);

  // Upsert pending registration (replaces any previous pending for this email)
  await PendingRegistration.findOneAndUpdate(
    { email: normalizedEmail },
    {
      name,
      email: normalizedEmail,
      passwordHash,
      currency: currency || 'INR',
      mobile,
      avatar: avatar || '',
      expiresAt,
    },
    { upsert: true, new: true }
  );

  // Create and send OTP (deletes any existing OTP for this email + purpose)
  await createAndSendOTP(normalizedEmail, 'register');

  res.status(200).json({ message: 'Verification code sent to your email.' });
});

/**
 * @desc    Verify registration OTP and create user
 * @route   POST /api/auth/register/verify
 * @access  Public
 */
const registerVerify = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const { email, otp } = req.body;
  const normalizedEmail = normalizeEmail(email);

  // Verify OTP (throws on invalid/expired/max attempts)
  await verifyOTP(normalizedEmail, otp, 'register');

  // Fetch pending registration data
  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending) {
    return res.status(400).json({ message: 'Registration data not found. Please register again.' });
  }

  // Use a transaction to atomically create user + clean up pending data
  const session = await mongoose.startSession();
  let user;

  try {
    await session.withTransaction(async () => {
      // Create user with pre-hashed password (bypass the pre-save hook)
      const users = await User.create(
        [{
          name: pending.name,
          email: normalizedEmail,
          password: 'placeholder', // Will be overwritten below
          currency: pending.currency,
          mobile: pending.mobile,
          avatar: pending.avatar,
        }],
        { session }
      );
      user = users[0];

      // Directly set the pre-hashed password (skip bcrypt re-hash)
      await User.updateOne(
        { _id: user._id },
        { $set: { password: pending.passwordHash } },
        { session }
      );

      // Clean up pending registration and OTP
      await PendingRegistration.deleteOne({ _id: pending._id }, { session });
      await OTP.deleteMany(
        { email: normalizedEmail, purpose: 'register' },
        { session }
      );
    });
  } finally {
    await session.endSession();
  }

  // Reload user without password for response
  user = await User.findById(user._id);

  const token = generateToken(user._id);

  res.status(201).json({
    user: formatUserResponse(user),
    token,
  });
});

// ---------------------------------------------------------------------------
// Login (unchanged)
// ---------------------------------------------------------------------------

/**
 * @desc    Login user
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const settings = await AppSettings.getSettings();
  if (settings.maintenanceMode) {
    return res.status(503).json({ message: 'Fyno is currently undergoing scheduled maintenance. Please try again later.' });
  }

  const { email, password } = req.body;

  const user = await User.findOne({ email: normalizeEmail(email) }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = generateToken(user._id);

  res.json({
    user: formatUserResponse(user),
    token,
  });
});

// ---------------------------------------------------------------------------
// Forgot Password Flow
// ---------------------------------------------------------------------------

/**
 * @desc    Request forgot-password OTP
 * @route   POST /api/auth/forgot/request
 * @access  Public
 */
const forgotRequest = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const { email } = req.body;
  const normalizedEmail = normalizeEmail(email);

  // Always return the same response to prevent email enumeration
  const genericMessage = "Check your inbox! If the email is registered, we've sent a code.";

  const user = await User.findOne({ email: normalizedEmail });
  if (user) {
    try {
      await createAndSendOTP(normalizedEmail, 'forgot_password');
    } catch {
      // Silently fail — don't reveal whether the email exists
    }
  }

  res.status(200).json({ message: genericMessage });
});

/**
 * @desc    Verify forgot-password OTP and issue reset token
 * @route   POST /api/auth/forgot/verify
 * @access  Public
 */
const forgotVerify = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const { email, otp } = req.body;
  const normalizedEmail = normalizeEmail(email);

  // Verify OTP (throws on invalid/expired/max attempts)
  await verifyOTP(normalizedEmail, otp, 'forgot_password');

  // Delete OTP after successful verification
  await deleteOTP(normalizedEmail, 'forgot_password');

  // Issue short-lived reset token
  const resetToken = jwt.sign(
    { email: normalizedEmail, purpose: 'resetPassword' },
    config.jwtResetSecret,
    { expiresIn: '10m' }
  );

  res.status(200).json({
    message: 'OTP verified. Use the reset token to set a new password.',
    resetToken,
  });
});

/**
 * @desc    Reset password using reset token
 * @route   POST /api/auth/reset-password
 * @access  Private (reset token required)
 */
const resetPassword = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const { password } = req.body;
  const normalizedEmail = normalizeEmail(req.resetEmail);

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  // Update password (pre-save hook will hash it)
  user.password = password;
  await user.save();

  // Clean up any remaining OTP documents
  await deleteOTP(normalizedEmail, 'forgot_password');

  res.status(200).json({ message: 'Password has been reset successfully.' });
});

// ---------------------------------------------------------------------------
// Resend OTP
// ---------------------------------------------------------------------------

/**
 * @desc    Resend OTP with cooldown enforcement
 * @route   POST /api/auth/resend-otp
 * @access  Public
 */
const resendOtp = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const { email, purpose } = req.body;
  const normalizedEmail = normalizeEmail(email);

  // Check cooldown before sending
  await checkResendCooldown(normalizedEmail, purpose);

  // Create and send new OTP (deletes old one automatically)
  await createAndSendOTP(normalizedEmail, purpose);

  res.status(200).json({ message: 'A new verification code has been sent.' });
});

// ---------------------------------------------------------------------------
// Profile (unchanged)
// ---------------------------------------------------------------------------

/**
 * @desc    Get user profile with financial totals
 * @route   GET /api/auth/profile
 * @access  Private
 */
const getProfile = asyncHandler(async (req, res) => {
  const userId = new mongoose.Types.ObjectId(req.user._id);

  const [expenseTotal] = await Expense.aggregate([
    { $match: { userId } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const [incomeTotal] = await Income.aggregate([
    { $match: { userId } },
    { $group: { _id: null, total: { $sum: '$amount' } } },
  ]);

  const totalExpenses = expenseTotal?.total || 0;
  const totalIncome = incomeTotal?.total || 0;
  const totalSavings = totalIncome - totalExpenses;

  res.json({
    user: formatUserResponse(req.user),
    financials: {
      totalIncome,
      totalExpenses,
      totalSavings,
    },
  });
});

/**
 * @desc    Update user profile/preferences
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, currency, darkMode, notificationPrefs, mobile, avatar, pushToken } = req.body;

  const updateFields = {};
  if (name !== undefined) updateFields.name = name;
  if (currency !== undefined) updateFields.currency = currency;
  if (darkMode !== undefined) updateFields.darkMode = darkMode;
  if (mobile !== undefined) updateFields.mobile = mobile;
  if (avatar !== undefined) updateFields.avatar = avatar;
  if (pushToken !== undefined) updateFields.pushToken = pushToken;
  if (notificationPrefs) {
    if (notificationPrefs.dailyReminder !== undefined) {
      updateFields['notificationPrefs.dailyReminder'] = notificationPrefs.dailyReminder;
    }
    if (notificationPrefs.dailyReminderTime !== undefined) {
      updateFields['notificationPrefs.dailyReminderTime'] = notificationPrefs.dailyReminderTime;
    }
    if (notificationPrefs.dailyReminderDays !== undefined) {
      updateFields['notificationPrefs.dailyReminderDays'] = notificationPrefs.dailyReminderDays;
    }
    if (notificationPrefs.dailyReminderMessage !== undefined) {
      updateFields['notificationPrefs.dailyReminderMessage'] = notificationPrefs.dailyReminderMessage;
    }
    if (notificationPrefs.dailyReminderSound !== undefined) {
      updateFields['notificationPrefs.dailyReminderSound'] = notificationPrefs.dailyReminderSound;
    }
    if (notificationPrefs.weeklyInsights !== undefined) {
      updateFields['notificationPrefs.weeklyInsights'] = notificationPrefs.weeklyInsights;
    }
    if (notificationPrefs.weeklyInsightsDay !== undefined) {
      updateFields['notificationPrefs.weeklyInsightsDay'] = notificationPrefs.weeklyInsightsDay;
    }
    if (notificationPrefs.weeklyInsightsTime !== undefined) {
      updateFields['notificationPrefs.weeklyInsightsTime'] = notificationPrefs.weeklyInsightsTime;
    }
    if (notificationPrefs.weeklyInsightsInclude !== undefined) {
      const include = notificationPrefs.weeklyInsightsInclude;
      if (include.spendingSummary !== undefined) {
        updateFields['notificationPrefs.weeklyInsightsInclude.spendingSummary'] = include.spendingSummary;
      }
      if (include.incomeSummary !== undefined) {
        updateFields['notificationPrefs.weeklyInsightsInclude.incomeSummary'] = include.incomeSummary;
      }
      if (include.budgetStatus !== undefined) {
        updateFields['notificationPrefs.weeklyInsightsInclude.budgetStatus'] = include.budgetStatus;
      }
      if (include.aiInsights !== undefined) {
        updateFields['notificationPrefs.weeklyInsightsInclude.aiInsights'] = include.aiInsights;
      }
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updateFields },
    { new: true, runValidators: true }
  );

  if (!user) {
    return res.status(404).json({ message: 'User not found' });
  }

  res.json({
    user: formatUserResponse(user),
  });
});

// ---------------------------------------------------------------------------
// Password Management (Authenticated)
// ---------------------------------------------------------------------------

/**
 * @desc    Change password using current password verification
 * @route   POST /api/auth/change-password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  const error = getValidationError(req);
  if (error) return res.status(400).json({ message: error });

  const { currentPassword, newPassword } = req.body;

  // Retrieve user with password select
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    return res.status(404).json({ message: 'User not found.' });
  }

  // Verify current password
  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    return res.status(400).json({ message: 'Incorrect current password.' });
  }

  // Update password (pre-save hook hashes it)
  user.password = newPassword;
  await user.save();

  res.status(200).json({ message: 'Password updated successfully.' });
});

/**
 * @desc    Request forgot-password OTP using authenticated identity
 * @route   POST /api/auth/forgot/request-auth
 * @access  Private
 */
const requestAuthOtp = asyncHandler(async (req, res) => {
  const normalizedEmail = normalizeEmail(req.user.email);

  // Send OTP directly using the session's email address
  await createAndSendOTP(normalizedEmail, 'forgot_password');

  res.status(200).json({ message: "Check your inbox! If the email is registered, we've sent a code." });
});

module.exports = {
  registerRequest,
  registerVerify,
  login,
  forgotRequest,
  forgotVerify,
  resetPassword,
  resendOtp,
  getProfile,
  updateProfile,
  changePassword,
  requestAuthOtp,
};
