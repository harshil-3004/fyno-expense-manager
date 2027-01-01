import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, Modal, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard, { triggerHaptic } from './ProfileCard';

const PrivacySecuritySection = ({ user, navigation }) => {
  const { colors, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();

  // Security Toggles
  const [biometrics, setBiometrics] = useState(user?.securityPrefs?.biometrics ?? false);
  const [hideBalances, setHideBalances] = useState(user?.securityPrefs?.hideBalances ?? false);
  const [hideDashboard, setHideDashboard] = useState(user?.securityPrefs?.hideDashboard ?? false);
  const [hideTransactions, setHideTransactions] = useState(user?.securityPrefs?.hideTransactions ?? false);

  // Active Sessions Modal
  const [showSessionsModal, setShowSessionsModal] = useState(false);

  const handleToggle = (setter, key, label, val) => {
    triggerHaptic('light');
    setter(val);
    dispatch(
      updateProfile({
        securityPrefs: {
          ...user?.securityPrefs,
          [key]: val,
        },
      })
    );
    dispatch(showToast({ message: `${label} ${val ? 'enabled 🔒' : 'disabled'}`, type: 'info' }));
  };

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionHeader,
          {
            fontFamily: typography.captionMedium.fontFamily,
            fontSize: fontSize.xs,
            color: colors.textMuted,
          },
        ]}
      >
        PRIVACY & SECURITY
      </Text>

      <View style={styles.cardGroup}>
        {/* Biometrics */}
        <ProfileCard
          icon="finger-print-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Face ID / Biometric Lock"
          subtitle="Require authentication on app launch"
          rightComponent={
            <Switch
              value={biometrics}
              onValueChange={(val) => handleToggle(setBiometrics, 'biometrics', 'Biometrics', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Security Screen Navigation (PIN Lock & Password) */}
        <ProfileCard
          icon="lock-closed-outline"
          iconBg="rgba(99, 102, 241, 0.15)"
          iconColor="#6366F1"
          title="PIN Lock & Password"
          subtitle="Configure 4-digit PIN & security settings"
          onPress={() => navigation?.navigate('Security')}
        />

        {/* Hide Balances */}
        <ProfileCard
          icon="eye-off-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Hide Account Balances"
          subtitle="Mask total net worth & balance cards"
          rightComponent={
            <Switch
              value={hideBalances}
              onValueChange={(val) => handleToggle(setHideBalances, 'hideBalances', 'Hide Balances', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Hide Dashboard Values */}
        <ProfileCard
          icon="browsers-outline"
          iconBg="rgba(245, 158, 11, 0.15)"
          iconColor="#F59E0B"
          title="Hide Dashboard Values"
          subtitle="Blur monetary amounts on home pulse"
          rightComponent={
            <Switch
              value={hideDashboard}
              onValueChange={(val) => handleToggle(setHideDashboard, 'hideDashboard', 'Hide Dashboard', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Hide Recent Transactions */}
        <ProfileCard
          icon="list-outline"
          iconBg="rgba(236, 72, 153, 0.15)"
          iconColor="#EC4899"
          title="Hide Recent Transactions"
          subtitle="Blur amounts in recent activity list"
          rightComponent={
            <Switch
              value={hideTransactions}
              onValueChange={(val) => handleToggle(setHideTransactions, 'hideTransactions', 'Hide Transactions', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        {/* Active Sessions */}
        <ProfileCard
          icon="laptop-outline"
          iconBg="rgba(14, 165, 233, 0.15)"
          iconColor="#0EA5E9"
          title="Session Management"
          subtitle="View active logins & connected devices"
          value="1 Device"
          onPress={() => setShowSessionsModal(true)}
        />

        {/* Export Data */}
        <ProfileCard
          icon="download-outline"
          iconBg="rgba(20, 184, 166, 0.15)"
          iconColor="#14B8A6"
          title="Export Financial Data"
          subtitle="Download CSV or PDF transaction logs"
          onPress={() => navigation?.navigate('ExportScreen')}
        />
      </View>

      {/* Active Sessions Modal */}
      <Modal
        visible={showSessionsModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowSessionsModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowSessionsModal(false)}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: borderRadius['2xl'] || 24,
                borderTopRightRadius: borderRadius['2xl'] || 24,
              },
            ]}
          >
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }}>
                Active Sessions
              </Text>
              <Pressable onPress={() => setShowSessionsModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <View style={{ padding: 20 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 14,
                  backgroundColor: colors.surfaceElevated || colors.background,
                  borderRadius: borderRadius.lg || 12,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: 20,
                    backgroundColor: `${colors.accent}20`,
                    justifyContent: 'center',
                    alignItems: 'center',
                    marginRight: 14,
                  }}
                >
                  <Ionicons name="phone-portrait-outline" size={22} color={colors.accent} />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                    Current Device (Mobile)
                  </Text>
                  <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 }}>
                    Active Now • Fyno Mobile App
                  </Text>
                </View>

                <View
                  style={{
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: 6,
                    backgroundColor: `${colors.success || '#10B981'}20`,
                  }}
                >
                  <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs - 2, color: colors.success || '#10B981' }}>
                    THIS DEVICE
                  </Text>
                </View>
              </View>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
  },
  cardGroup: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    paddingBottom: 32,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
  },
  closeBtn: {
    padding: 4,
  },
});

export default PrivacySecuritySection;
