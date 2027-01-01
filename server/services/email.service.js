const { Resend } = require('resend');
const config = require('../config');

// Lazy-init so the server can start without RESEND_API_KEY configured
let resend;
const getResendClient = () => {
  if (!resend) {
    if (!config.resendApiKey) {
      throw new Error('RESEND_API_KEY is not configured. Please set it in your .env file.');
    }
    resend = new Resend(config.resendApiKey);
  }
  return resend;
};

/**
 * Send OTP verification email with branded responsive HTML template.
 * @param {string} email - Recipient email address
 * @param {string} otp - Plain text OTP (displayed in email, never logged)
 */
const sendOTPEmail = async (email, otp) => {
  const expiryMinutes = config.otpExpireMinutes;

  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Your Fyno Verification Code</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f7;font-family:'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f7;padding:40px 0;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 4px 24px rgba(0,0,0,0.08);">
          
          <!-- Header -->
          <tr>
            <td style="background:linear-gradient(135deg,#6366f1 0%,#8b5cf6 50%,#a78bfa 100%);padding:36px 32px;text-align:center;">
              <h1 style="margin:0;font-size:28px;font-weight:700;color:#ffffff;letter-spacing:-0.5px;">Fyno</h1>
              <p style="margin:8px 0 0;font-size:14px;color:rgba(255,255,255,0.85);font-weight:400;">Personal Finance Companion</p>
            </td>
          </tr>

          <!-- Body -->
          <tr>
            <td style="padding:36px 32px 24px;">
              <h2 style="margin:0 0 8px;font-size:20px;font-weight:600;color:#1f2937;">Verification Code</h2>
              <p style="margin:0 0 28px;font-size:15px;color:#6b7280;line-height:1.6;">
                Use the code below to complete your verification. Do not share this code with anyone.
              </p>

              <!-- OTP Box -->
              <div style="background:linear-gradient(135deg,#f5f3ff 0%,#ede9fe 100%);border:2px solid #ddd6fe;border-radius:12px;padding:24px;text-align:center;margin:0 0 28px;">
                <span style="font-size:36px;font-weight:700;color:#4f46e5;letter-spacing:12px;font-family:'Courier New',monospace;">${otp}</span>
              </div>

              <!-- Expiry Notice -->
              <div style="display:flex;align-items:center;background-color:#fef3c7;border-radius:8px;padding:12px 16px;margin:0 0 24px;">
                <span style="font-size:14px;color:#92400e;">⏱ This code expires in <strong>${expiryMinutes} minutes</strong>.</span>
              </div>

              <!-- Security Message -->
              <p style="margin:0;font-size:13px;color:#9ca3af;line-height:1.6;">
                If you didn't request this code, you can safely ignore this email. Someone may have entered your email by mistake.
              </p>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:24px 32px;background-color:#f9fafb;border-top:1px solid #f3f4f6;text-align:center;">
              <p style="margin:0;font-size:12px;color:#9ca3af;line-height:1.5;">
                &copy; ${new Date().getFullYear()} Fyno. All rights reserved.<br>
                This is an automated message — please do not reply.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  const { data, error } = await getResendClient().emails.send({
    from: config.emailFrom,
    to: email,
    subject: 'Your Fyno Verification Code',
    html,
  });

  if (error) {
    throw new Error(`Failed to send OTP email: ${error.message}`);
  }

  return data;
};

module.exports = { sendOTPEmail };
