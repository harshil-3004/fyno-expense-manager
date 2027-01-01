const crypto = require('crypto');
const bcrypt = require('bcryptjs');

/**
 * Generate a cryptographically secure 6-digit numeric OTP.
 * Uses crypto.randomInt() for uniform distribution.
 */
const generateOTP = () => {
  return crypto.randomInt(100000, 999999).toString();
};

/**
 * Hash an OTP using bcrypt.
 * @param {string} otp - Plain text OTP
 * @returns {Promise<string>} Hashed OTP
 */
const hashOTP = async (otp) => {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(otp, salt);
};

/**
 * Compare a plain OTP against its bcrypt hash.
 * @param {string} otp - Plain text OTP to verify
 * @param {string} hash - Stored bcrypt hash
 * @returns {Promise<boolean>} Whether the OTP matches
 */
const compareOTP = async (otp, hash) => {
  return bcrypt.compare(otp, hash);
};

module.exports = { generateOTP, hashOTP, compareOTP };
