import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, Pressable, Alert } from 'react-native';
import { useTheme } from '../../theme';
import { useDispatch } from 'react-redux';
import authService from '../../services/authService';
import { showToast } from '../../redux/slices/uiSlice';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';

const ForgotPasswordScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState(null);
  
  // Timer state for resend cooldown
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef(null);

  useEffect(() => {
    if (cooldown > 0) {
      timerRef.current = setInterval(() => {
        setCooldown((prev) => prev - 1);
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [cooldown]);

  const handleRequestOtp = async () => {
    if (!email.trim()) {
      setErrors({ email: 'Email is required' });
      return;
    }
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setErrors({ email: 'Please enter a valid email' });
      return;
    }
    setErrors({});
    setApiError(null);
    setLoading(true);

    try {
      const response = await authService.forgotRequest({ email: email.trim().toLowerCase() });
      setLoading(false);
      setStep(2);
      setCooldown(30);
      dispatch(showToast({ message: response.data.message || "Check your inbox! If the email is registered, we've sent a code.", type: 'success' }));
    } catch (err) {
      setLoading(false);
      setApiError(err.response?.data?.message || 'Failed to request password reset.');
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp.trim() || otp.trim().length !== 6) {
      setErrors({ otp: 'Please enter a 6-digit OTP' });
      return;
    }
    setErrors({});
    setApiError(null);
    setLoading(true);

    try {
      const response = await authService.forgotVerify({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      });
      setLoading(false);
      setResetToken(response.data.resetToken);
      setStep(3);
    } catch (err) {
      setLoading(false);
      setApiError(err.response?.data?.message || 'Invalid or expired verification code.');
    }
  };

  const handleResetPassword = async () => {
    const e = {};
    if (!password) {
      e.password = 'Password is required';
    } else if (password.length < 8) {
      e.password = 'Must be at least 8 characters';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      e.password = 'Must include uppercase, lowercase, and a number';
    }

    if (!confirmPassword) {
      e.confirmPassword = 'Confirm your password';
    } else if (confirmPassword !== password) {
      e.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(e).length > 0) {
      setErrors(e);
      return;
    }

    setErrors({});
    setApiError(null);
    setLoading(true);

    try {
      await authService.resetPassword(resetToken, { password });
      setLoading(false);
      dispatch(showToast({ message: 'Password has been reset successfully. Please log in with your new password.', type: 'success' }));
      navigation.navigate('Login');
    } catch (err) {
      console.error('Reset Password Error:', err);
      setLoading(false);
      setApiError(err.response?.data?.message || 'Failed to reset password. Please try again.');
    }
  };

  const handleResendOtp = async () => {
    if (cooldown > 0) return;
    setApiError(null);
    setErrors({});

    try {
      const response = await authService.resendOtp({
        email: email.trim().toLowerCase(),
        purpose: 'forgot_password',
      });
      setCooldown(30);
      dispatch(showToast({ message: response.data.message || 'A new verification code has been sent.', type: 'success' }));
    } catch (err) {
      setApiError(err.response?.data?.message || 'Failed to resend code.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={[styles.container, { padding: spacing['2xl'] }]}
        keyboardShouldPersistTaps="handled"
      >
        {/* Back Button */}
        <Pressable
          onPress={() => {
            if (step > 1 && step < 3) {
              setStep(step - 1);
              setApiError(null);
              setErrors({});
            } else {
              navigation.navigate('Login');
            }
          }}
          style={{ position: 'absolute', top: spacing.xl, left: spacing.xl, zIndex: 10, padding: spacing.xs }}
        >
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.md, color: colors.accent }}>
            ← Back
          </Text>
        </Pressable>

        <View style={styles.header}>
          <Text style={{ fontSize: 40, marginBottom: spacing.sm }}>🔒</Text>
          <Text
            style={{
              fontFamily: typography.h1.fontFamily,
              fontSize: fontSize['3xl'],
              color: colors.textPrimary,
              textAlign: 'center',
            }}
          >
            {step === 1 && 'Reset Password'}
            {step === 2 && 'Verify Identity'}
            {step === 3 && 'New Password'}
          </Text>
          <Text
            style={{
              fontFamily: typography.body.fontFamily,
              fontSize: fontSize.md,
              color: colors.textSecondary,
              textAlign: 'center',
              marginTop: spacing.xs,
            }}
          >
            {step === 1 && 'Enter your email address to receive a verification code.'}
            {step === 2 && `We've sent a verification code to ${email}`}
            {step === 3 && 'Choose a strong password for your Fyno account.'}
          </Text>
        </View>

        <View style={{ marginTop: spacing['3xl'] }}>
          {apiError && (
            <View
              style={{
                backgroundColor: colors.dangerLight,
                padding: spacing.md,
                borderRadius: 12,
                marginBottom: spacing.base,
              }}
            >
              <Text style={{ color: colors.danger, fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm }}>
                {apiError}
              </Text>
            </View>
          )}

          {step === 1 && (
            <View>
              <Input
                label="Email"
                value={email}
                onChangeText={(text) => { setEmail(text); setErrors({}); }}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                icon="mail-outline"
                error={errors.email}
              />
              <Button
                title="Send Code"
                onPress={handleRequestOtp}
                loading={loading}
                variant="accent"
                size="lg"
                style={{ marginTop: spacing.xl }}
              />
            </View>
          )}

          {step === 2 && (
            <View>
              <Input
                label="Verification Code"
                value={otp}
                onChangeText={(text) => { setOtp(text); setErrors({}); }}
                placeholder="Enter 6-digit code"
                keyboardType="number-pad"
                maxLength={6}
                icon="shield-checkmark-outline"
                error={errors.otp}
              />
              <Button
                title="Verify Code"
                onPress={handleVerifyOtp}
                loading={loading}
                variant="accent"
                size="lg"
                style={{ marginTop: spacing.xl }}
              />

              <View style={{ marginTop: spacing.xl, alignItems: 'center' }}>
                {cooldown > 0 ? (
                  <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.sm, color: colors.textMuted }}>
                    Resend code in {cooldown}s
                  </Text>
                ) : (
                  <Pressable onPress={handleResendOtp}>
                    <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.accent }}>
                      Resend Verification Code
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {step === 3 && (
            <View>
              <Input
                label="New Password"
                value={password}
                onChangeText={(text) => { setPassword(text); setErrors({}); }}
                placeholder="Min 8 characters"
                secureTextEntry
                icon="lock-closed-outline"
                error={errors.password}
              />
              <Input
                label="Confirm Password"
                value={confirmPassword}
                onChangeText={(text) => { setConfirmPassword(text); setErrors({}); }}
                placeholder="Repeat your password"
                secureTextEntry
                icon="lock-closed-outline"
                error={errors.confirmPassword}
              />
              <Button
                title="Reset Password"
                onPress={handleResetPassword}
                loading={loading}
                variant="accent"
                size="lg"
                style={{ marginTop: spacing.xl }}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  container: { flexGrow: 1, justifyContent: 'center' },
  header: { alignItems: 'center' },
});

export default ForgotPasswordScreen;
