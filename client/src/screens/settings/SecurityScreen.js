import React, { useState, useEffect, useRef } from 'react';
import { View, Text, ScrollView, KeyboardAvoidingView, Platform, StyleSheet, Pressable, ActivityIndicator, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import authService from '../../services/authService';
import { showToast } from '../../redux/slices/uiSlice';
import Card from '../../components/ui/Card';
import Input from '../../components/ui/Input';
import Button from '../../components/ui/Button';
import ConfirmModal from '../../components/ui/ConfirmModal';

const SecurityScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // States
  const [step, setStep] = useState(1); // 1: Change Password, 2: Reset OTP, 3: Reset New Password
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  // Step 1: Change Password States
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  // Step 2: OTP Verification States
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const timerRef = useRef(null);

  // Step 3: Reset New Password States
  const [resetPassword, setResetPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirmPassword, setShowResetConfirmPassword] = useState(false);

  // Handle countdown timer for Resend OTP button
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

  // Form Validation for Change Password
  const isChangeFormValid = () => {
    if (!currentPassword) return false;
    if (newPassword.length < 8) return false;
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(newPassword)) return false;
    if (newPassword === currentPassword) return false;
    if (confirmPassword !== newPassword) return false;
    return true;
  };

  // Handler: Change Password
  const handleChangePassword = async () => {
    setErrors({});
    setLoading(true);

    try {
      await authService.changePassword({
        currentPassword,
        newPassword,
        confirmPassword,
      });
      setLoading(false);
      dispatch(showToast({ message: 'Password updated successfully. ✅', type: 'success' }));
      // Clear fields
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      navigation.goBack();
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Failed to update password. Please try again.';
      if (msg.toLowerCase().includes('current password')) {
        setErrors({ currentPassword: msg });
      } else {
        dispatch(showToast({ message: msg, type: 'error' }));
      }
    }
  };

  // Handler: Initiate Reset Password via Email (Send OTP)
  const handleRequestResetOtp = async () => {
    setShowResetConfirm(false);
    setLoading(true);
    setErrors({});

    try {
      const response = await authService.forgotRequestAuth();
      setLoading(false);
      setStep(2);
      setCooldown(30);
      dispatch(showToast({ message: response.data.message || 'Verification code sent.', type: 'success' }));
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Failed to send OTP. Please try again.';
      dispatch(showToast({ message: msg, type: 'error' }));
    }
  };

  // Handler: Verify Reset OTP
  const handleVerifyOtp = async () => {
    if (!otp.trim() || otp.trim().length !== 6) {
      setErrors({ otp: 'Please enter a 6-digit OTP' });
      return;
    }
    setErrors({});
    setLoading(true);

    try {
      const response = await authService.forgotVerify({
        email: user.email,
        otp: otp.trim(),
      });
      setLoading(false);
      setResetToken(response.data.resetToken);
      setStep(3);
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Invalid or expired verification code.';
      setErrors({ otp: msg });
    }
  };

  // Handler: Resend OTP
  const handleResendOtp = async () => {
    if (cooldown > 0) return;
    setErrors({});

    try {
      const response = await authService.resendOtp({
        email: user.email,
        purpose: 'forgot_password',
      });
      setCooldown(30);
      dispatch(showToast({ message: response.data.message || 'A new verification code has been sent.', type: 'success' }));
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to resend code. Please try again.';
      dispatch(showToast({ message: msg, type: 'error' }));
    }
  };

  // Form Validation for New Password Step
  const isResetFormValid = () => {
    if (resetPassword.length < 8) return false;
    if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(resetPassword)) return false;
    if (resetConfirmPassword !== resetPassword) return false;
    return true;
  };

  // Handler: Reset Password using reset token
  const handleResetPassword = async () => {
    setErrors({});
    setLoading(true);

    try {
      await authService.resetPassword(resetToken, { password: resetPassword });
      setLoading(false);
      dispatch(showToast({ message: 'Password has been reset successfully. ✅', type: 'success' }));
      navigation.goBack();
    } catch (err) {
      setLoading(false);
      const msg = err.response?.data?.message || 'Failed to reset password. Please try again.';
      dispatch(showToast({ message: msg, type: 'error' }));
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => {
            if (step > 1) {
              setStep(step - 1);
              setErrors({});
              setOtp('');
              setResetPassword('');
              setResetConfirmPassword('');
            } else {
              navigation.goBack();
            }
          }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Security Settings
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, paddingBottom: spacing['4xl'] }}
        keyboardShouldPersistTaps="handled"
      >
        {step === 1 && (
          <View>
            <Text style={[styles.sectionTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary, marginBottom: spacing.md }]}>
              Change Password
            </Text>

            <Card style={{ marginBottom: spacing.xl }}>
              <Input
                label="Current Password"
                value={currentPassword}
                onChangeText={(text) => {
                  setCurrentPassword(text);
                  setErrors((prev) => ({ ...prev, currentPassword: null }));
                }}
                placeholder="Enter current password"
                secureTextEntry={!showCurrentPassword}
                icon="lock-closed-outline"
                error={errors.currentPassword}
                rightIcon={showCurrentPassword ? 'eye-off-outline' : 'eye-outline'}
                onRightIconPress={() => setShowCurrentPassword((prev) => !prev)}
              />

              <Input
                label="New Password"
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Minimum 8 characters"
                secureTextEntry={!showNewPassword}
                icon="key-outline"
                rightIcon={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                onRightIconPress={() => setShowNewPassword((prev) => !prev)}
              />

              <Input
                label="Confirm New Password"
                value={confirmPassword}
                onChangeText={confirmPassword ? setConfirmPassword : (text) => setConfirmPassword(text)}
                placeholder="Repeat new password"
                secureTextEntry={!showConfirmPassword}
                icon="checkmark-done-outline"
                rightIcon={showConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                onRightIconPress={() => setShowConfirmPassword((prev) => !prev)}
              />

              {newPassword.length > 0 && newPassword.length < 8 && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • Password must be at least 8 characters
                </Text>
              )}
              {newPassword.length >= 8 && !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(newPassword) && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • Password must contain uppercase, lowercase, and a number
                </Text>
              )}
              {newPassword.length > 0 && currentPassword.length > 0 && newPassword === currentPassword && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • New password cannot match the current password
                </Text>
              )}
              {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • Passwords do not match
                </Text>
              )}

              <Button
                title="Update Password"
                onPress={handleChangePassword}
                loading={loading}
                disabled={!isChangeFormValid() || loading}
                variant="accent"
                size="lg"
                style={{ marginTop: spacing.md }}
              />
            </Card>

            {/* Divider */}
            <View style={[styles.divider, { borderBottomColor: colors.border, marginVertical: spacing.xl }]} />

            {/* Email Reset card */}
            <Text style={[styles.sectionTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary, marginBottom: spacing.xs }]}>
              Forgot Password?
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.md }}>
              Reset your password securely via email verification.
            </Text>

            <Card style={styles.resetCard}>
              <View style={styles.resetRow}>
                <View style={[styles.iconWrapper, { backgroundColor: `${colors.accent}15` }]}>
                  <Ionicons name="mail-outline" size={24} color={colors.accent} />
                </View>
                <View style={{ flex: 1, marginRight: spacing.sm }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                    Reset via Email
                  </Text>
                  <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 }}>
                    Verify identity using your registered email address
                  </Text>
                </View>
              </View>
              <Button
                title="Send OTP"
                onPress={() => setShowResetConfirm(true)}
                loading={loading}
                disabled={loading}
                variant="secondary"
                size="md"
                style={{ marginTop: spacing.md }}
              />
            </Card>
          </View>
        )}

        {step === 2 && (
          <View style={{ marginTop: spacing.md }}>
            <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
              <View style={[styles.bigIconWrapper, { backgroundColor: `${colors.accent}15`, marginBottom: spacing.md }]}>
                <Ionicons name="shield-checkmark-outline" size={48} color={colors.accent} />
              </View>
              <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs }}>
                Enter Verification Code
              </Text>
              <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.md, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.md, lineHeight: 22 }}>
                We've sent a 6-digit verification code to your registered email. Please enter it below.
              </Text>
            </View>

            <Card>
              <Input
                label="Verification Code"
                value={otp}
                onChangeText={(text) => {
                  setOtp(text);
                  setErrors({});
                }}
                placeholder="Enter 6-digit code"
                keyboardType="number-pad"
                maxLength={6}
                icon="key-outline"
                error={errors.otp}
                autoFocus
              />

              <Button
                title="Verify Code"
                onPress={handleVerifyOtp}
                loading={loading}
                disabled={loading}
                variant="accent"
                size="lg"
                style={{ marginTop: spacing.md }}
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
            </Card>
          </View>
        )}

        {step === 3 && (
          <View style={{ marginTop: spacing.md }}>
            <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
              <View style={[styles.bigIconWrapper, { backgroundColor: `${colors.success}15`, marginBottom: spacing.md }]}>
                <Ionicons name="key-outline" size={48} color={colors.success} />
              </View>
              <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs }}>
                Create New Password
              </Text>
              <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.md, color: colors.textSecondary, textAlign: 'center', paddingHorizontal: spacing.md }}>
                Choose a strong password for your Fyno account.
              </Text>
            </View>

            <Card>
              <Input
                label="New Password"
                value={resetPassword}
                onChangeText={setResetPassword}
                placeholder="Minimum 8 characters"
                secureTextEntry={!showResetPassword}
                icon="lock-closed-outline"
                rightIcon={showResetPassword ? 'eye-off-outline' : 'eye-outline'}
                onRightIconPress={() => setShowResetPassword((prev) => !prev)}
              />

              <Input
                label="Confirm New Password"
                value={resetConfirmPassword}
                onChangeText={setResetConfirmPassword}
                placeholder="Repeat new password"
                secureTextEntry={!showResetConfirmPassword}
                icon="checkmark-done-outline"
                rightIcon={showResetConfirmPassword ? 'eye-off-outline' : 'eye-outline'}
                onRightIconPress={() => setShowResetConfirmPassword((prev) => !prev)}
              />

              {resetPassword.length > 0 && resetPassword.length < 8 && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • Password must be at least 8 characters
                </Text>
              )}
              {resetPassword.length >= 8 && !/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(resetPassword) && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • Password must contain uppercase, lowercase, and a number
                </Text>
              )}
              {resetConfirmPassword.length > 0 && resetConfirmPassword !== resetPassword && (
                <Text style={{ color: colors.danger, fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, marginBottom: spacing.sm }}>
                  • Passwords do not match
                </Text>
              )}

              <Button
                title="Reset Password"
                onPress={handleResetPassword}
                loading={loading}
                disabled={!isResetFormValid() || loading}
                variant="accent"
                size="lg"
                style={{ marginTop: spacing.md }}
              />
            </Card>
          </View>
        )}
      </ScrollView>

      {/* Reset Confirmation Dialog */}
      <ConfirmModal
        visible={showResetConfirm}
        title="Reset Password"
        message="We'll send a verification code to your registered email address to help you reset your password. Do you want to continue?"
        confirmText="Send OTP"
        cancelText="Cancel"
        onConfirm={handleRequestResetOtp}
        onCancel={() => setShowResetConfirm(false)}
        danger={false}
      />
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  sectionTitle: {
    fontWeight: '700',
  },
  divider: {
    borderBottomWidth: 0.5,
  },
  resetCard: {
    flexDirection: 'column',
  },
  resetRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    width: 44,
    height: 44,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  bigIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default SecurityScreen;
