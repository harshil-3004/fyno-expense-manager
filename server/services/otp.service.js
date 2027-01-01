const OTP = require('../models/OTP');
const config = require('../config');
const { generateOTP, hashOTP, compareOTP } = require('../utils/otp');
const { sendOTPEmail } = require('./email.service');
const ApiError = require('../utils/ApiError');

/**
 * Normalize email for consistent lookups and storage.
 */
const normalizeEmail = (email) => email.trim().toLowerCase();

/**
 * Create and send a new OTP for the given email and purpose.
 * Always deletes any existing OTP for the same email + purpose first.
 *
 * @param {string} email - Recipient email
 * @param {string} purpose - 'register' | 'forgot_password'
 * @returns {Promise<void>}
 */
const createAndSendOTP = async (email, purpose) => {
  const normalizedEmail = normalizeEmail(email);

  // Delete any existing OTP for this email + purpose
  await OTP.deleteMany({ email: normalizedEmail, purpose });

  const otp = generateOTP();
  const otpHash = await hashOTP(otp);

  const expiresAt = new Date(Date.now() + config.otpExpireMinutes * 60 * 1000);

  await OTP.create({
    email: normalizedEmail,
    otpHash,
    purpose,
    expiresAt,
  });

  // Send OTP email (plain OTP is only used here, never stored or logged)
  await sendOTPEmail(normalizedEmail, otp);
};

/**
 * Verify an OTP against the stored hash.
 * Handles expiry checks, attempt tracking, and auto-deletion on max attempts.
 *
 * @param {string} email - Email to verify
 * @param {string} otp - Plain text OTP from user
 * @param {string} purpose - 'register' | 'forgot_password'
 * @returns {Promise<Object>} The verified OTP document
 * @throws {ApiError} If OTP is invalid, expired, or max attempts reached
 */
const verifyOTP = async (email, otp, purpose) => {
  const normalizedEmail = normalizeEmail(email);

  const otpDoc = await OTP.findOne({ email: normalizedEmail, purpose });

  if (!otpDoc) {
    throw new ApiError(400, 'No OTP found. Please request a new one.');
  }

  // Check expiry (defensive — TTL handles cleanup, but check explicitly too)
  if (otpDoc.expiresAt < new Date()) {
    await OTP.deleteOne({ _id: otpDoc._id });
    throw new ApiError(400, 'OTP has expired. Please request a new one.');
  }

  // Check max attempts
  if (otpDoc.attempts >= config.otpMaxAttempts) {
    await OTP.deleteOne({ _id: otpDoc._id });
    throw new ApiError(429, 'Too many failed attempts. Please request a new OTP.');
  }

  const isValid = await compareOTP(otp, otpDoc.otpHash);

  if (!isValid) {
    otpDoc.attempts += 1;

    // Delete if max attempts reached after this failure
    if (otpDoc.attempts >= config.otpMaxAttempts) {
      await OTP.deleteOne({ _id: otpDoc._id });
      throw new ApiError(429, 'Too many failed attempts. Please request a new OTP.');
    }

    await otpDoc.save();
    const remaining = config.otpMaxAttempts - otpDoc.attempts;
    throw new ApiError(400, `Invalid OTP. ${remaining} attempt(s) remaining.`);
  }

  return otpDoc;
};

/**
 * Delete OTP documents for a given email and purpose.
 *
 * @param {string} email - Email to clean up
 * @param {string} purpose - 'register' | 'forgot_password'
 */
const deleteOTP = async (email, purpose) => {
  const normalizedEmail = normalizeEmail(email);
  await OTP.deleteMany({ email: normalizedEmail, purpose });
};

/**
 * Check if enough time has passed since the last OTP was created (resend cooldown).
 *
 * @param {string} email - Email to check
 * @param {string} purpose - 'register' | 'forgot_password'
 * @throws {ApiError} If cooldown period hasn't elapsed
 */
const checkResendCooldown = async (email, purpose) => {
  const normalizedEmail = normalizeEmail(email);

  const existingOTP = await OTP.findOne({ email: normalizedEmail, purpose });

  if (existingOTP) {
    const elapsedSeconds = (Date.now() - existingOTP.createdAt.getTime()) / 1000;

    if (elapsedSeconds < config.otpResendSeconds) {
      const waitSeconds = Math.ceil(config.otpResendSeconds - elapsedSeconds);
      throw new ApiError(429, `Please wait ${waitSeconds} seconds before requesting a new OTP.`);
    }
  }
};

module.exports = {
  normalizeEmail,
  createAndSendOTP,
  verifyOTP,
  deleteOTP,
  checkResendCooldown,
};
