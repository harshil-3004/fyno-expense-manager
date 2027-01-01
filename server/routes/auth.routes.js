const router = require('express').Router();
const {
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
} = require('../controllers/auth.controller');
const { protect, verifyResetToken } = require('../middleware/auth');
const { otpRequestLimiter, otpResendLimiter } = require('../middleware/rateLimiter');
const {
  registerRequestValidation,
  registerVerifyValidation,
  loginValidation,
  forgotRequestValidation,
  forgotVerifyValidation,
  resetPasswordValidation,
  resendOtpValidation,
  changePasswordValidation,
} = require('../validators/auth.validator');

// Registration (OTP-based)
router.post('/register/request', otpRequestLimiter, registerRequestValidation, registerRequest);
router.post('/register/verify', registerVerifyValidation, registerVerify);

// Login
router.post('/login', loginValidation, login);

// Forgot password
router.post('/forgot/request', otpRequestLimiter, forgotRequestValidation, forgotRequest);
router.post('/forgot/verify', forgotVerifyValidation, forgotVerify);

// Reset password
router.post('/reset-password', verifyResetToken, resetPasswordValidation, resetPassword);

// Resend OTP
router.post('/resend-otp', otpResendLimiter, resendOtpValidation, resendOtp);

// Authenticated Password Management
router.post('/change-password', protect, changePasswordValidation, changePassword);
router.post('/forgot/request-auth', protect, otpRequestLimiter, requestAuthOtp);

// Profile
router.get('/profile', protect, getProfile);
router.put('/profile', protect, updateProfile);

module.exports = router;
