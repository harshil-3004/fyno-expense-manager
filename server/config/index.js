const path = require('path');
const dotenv = require('dotenv');
const envPath = path.join(__dirname, '../.env');
dotenv.config({ path: envPath });

const config = {
  port: process.env.PORT || 5000,
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '30d',
  nodeEnv: process.env.NODE_ENV || 'development',
  aiProvider: process.env.AI_PROVIDER || 'gemini',
  
  get geminiApiKey() {
    dotenv.config({ path: envPath, override: true });
    return (process.env.GEMINI_API_KEY || '').split('#')[0].trim();
  },

  // OpenRouter & Fallback Configuration
  get openrouterApiKey() {
    dotenv.config({ path: envPath, override: true });
    return (process.env.OPENROUTER_API_KEY || '').split('#')[0].trim();
  },
  openrouterModel: process.env.OPENROUTER_MODEL || 'qwen/qwen-2.5-7b-instruct',
  geminiCooldownMinutes: parseInt(process.env.GEMINI_COOLDOWN_MINUTES, 10) || 5,
  aiCacheTtlSeconds: parseInt(process.env.AI_CACHE_TTL_SECONDS, 10) || 60,

  // Email OTP Authentication (Resend)
  resendApiKey: process.env.RESEND_API_KEY,
  emailFrom: process.env.EMAIL_FROM || 'Fyno <noreply@fyno.app>',
  jwtResetSecret: process.env.JWT_RESET_SECRET,
  otpExpireMinutes: parseInt(process.env.OTP_EXPIRE_MINUTES, 10) || 5,
  otpResendSeconds: parseInt(process.env.OTP_RESEND_SECONDS, 10) || 30,
  otpMaxAttempts: parseInt(process.env.OTP_MAX_ATTEMPTS, 10) || 5,
};

module.exports = config;
