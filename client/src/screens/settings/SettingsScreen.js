import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { fetchSummary } from '../../redux/slices/dashboardSlice';
import { fetchExpenses } from '../../redux/slices/expenseSlice';
import { fetchSessions } from '../../redux/slices/fynnSlice';
import { logout } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';

// Hooks & Services
import useAppUpdate from '../../hooks/useAppUpdate';

// Components & Cards
import ProfileHeroHeader from '../../components/profile/ProfileHeroHeader';
import ProfileCard from '../../components/profile/ProfileCard';
import ConfirmModal from '../../components/ui/ConfirmModal';
import AppearanceModal from '../../components/ui/AppearanceModal';
import UpToDateModal from '../../components/ui/UpToDateModal';
import UpdateDialog from '../../components/ui/UpdateDialog';

const SettingsScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showAppearanceModal, setShowAppearanceModal] = useState(false);
  const [showUpToDateModal, setShowUpToDateModal] = useState(false);

  // App Update Hook
  const {
    checkForUpdate,
    loading: checkingUpdate,
    showDialog,
    updateInfo,
    openDownload,
    dismissDialog,
    currentVersion,
  } = useAppUpdate();

  const handleCheckForUpdates = async () => {
    dispatch(showToast({ message: 'Checking for app updates...', type: 'info' }));
    const result = await checkForUpdate({ silent: false });
    if (result && !result.error && !result.updateAvailable) {
      setShowUpToDateModal(true);
    } else if (result?.error) {
      dispatch(showToast({ message: result.error, type: 'error' }));
    }
  };

  // Redux Selectors
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    dispatch(fetchSummary());
    dispatch(fetchExpenses({ sort: '-date', limit: 50 }));
    dispatch(fetchSessions());
  }, [dispatch]);

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{
        paddingTop: insets.top + 20,
        paddingBottom: Math.max(insets.bottom + 90, 100),
        paddingHorizontal: spacing.xl,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Centered Page Header */}
      <Text
        style={[
          styles.screenTitle,
          {
            fontFamily: typography.h2.fontFamily,
            fontSize: fontSize['2xl'],
            color: colors.textPrimary,
            textAlign: 'center',
            marginTop: 4,
            marginBottom: 36,
          },
        ]}
      >
        Profile
      </Text>

      {/* 1. Hero Profile Card */}
      <ProfileHeroHeader
        user={user}
        onEditPress={() => navigation.navigate('EditProfile')}
        onAvatarPress={() => navigation.navigate('EditProfile')}
      />

      {/* 2. SETTINGS Section Label */}
      <Text
        style={[
          styles.sectionLabel,
          {
            fontFamily: typography.captionMedium?.fontFamily || typography.caption.fontFamily,
            fontSize: fontSize.xs,
            color: colors.textMuted,
            marginTop: 28,
            marginBottom: 12,
          },
        ]}
      >
        SETTINGS
      </Text>

      {/* 3. Settings Cards List */}
      <View style={styles.navHubGroup}>
        {/* Account (Category Hub with 4 items) */}
        <ProfileCard
          icon="person-outline"
          iconBg="rgba(59, 130, 246, 0.15)"
          iconColor="#3B82F6"
          title="Account"
          subtitle="Profile details, security, backup & data"
          onPress={() => navigation.navigate('AccountHub')}
        />

        {/* Finance Preferences (Direct to settings) */}
        <ProfileCard
          icon="wallet-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Finance Preferences"
          subtitle="Currency, budget limits & categories"
          onPress={() => navigation.navigate('FinancePreferences')}
        />

        {/* AI & Privacy (Direct to settings) */}
        <ProfileCard
          icon="hardware-chip-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="AI & Privacy"
          subtitle="Fynn AI privacy & conversation memory"
          onPress={() => navigation.navigate('AIPrivacy')}
        />

        {/* Notifications (Direct to settings) */}
        <ProfileCard
          icon="notifications-outline"
          iconBg="rgba(245, 158, 11, 0.15)"
          iconColor="#F59E0B"
          title="Notifications"
          subtitle="Expense reminders, budget alerts & check-ins"
          onPress={() => navigation.navigate('Notifications')}
        />

        {/* Appearance (Direct to settings modal) */}
        <ProfileCard
          icon="color-palette-outline"
          iconBg="rgba(236, 72, 153, 0.15)"
          iconColor="#EC4899"
          title="Appearance"
          subtitle="Visual theme (Dark, Light, System)"
          onPress={() => setShowAppearanceModal(true)}
        />

        {/* Storage (Direct to settings) */}
        <ProfileCard
          icon="server-outline"
          iconBg="rgba(14, 165, 233, 0.15)"
          iconColor="#0EA5E9"
          title="Storage"
          subtitle="Cache management & local storage"
          onPress={() => navigation.navigate('Storage')}
        />

        {/* Updates (Direct to settings modal) */}
        <ProfileCard
          icon="cloud-download-outline"
          iconBg="rgba(99, 102, 241, 0.15)"
          iconColor="#6366F1"
          title="Updates"
          subtitle={
            checkingUpdate
              ? 'Checking server...'
              : updateInfo?.updateAvailable
              ? 'Update Available 🎉'
              : `Version ${currentVersion || '1.0.0'} • Check for software updates`
          }
          onPress={handleCheckForUpdates}
        />

        {/* About (Category Hub with 7 items) */}
        <ProfileCard
          icon="information-circle-outline"
          iconBg="rgba(156, 163, 175, 0.15)"
          iconColor="#9CA3AF"
          title="About"
          subtitle="What's new, features, terms & support"
          onPress={() => navigation.navigate('About')}
        />

        {/* Log Out */}
        <ProfileCard
          icon="log-out-outline"
          iconBg="rgba(239, 68, 68, 0.15)"
          iconColor="#EF4444"
          title="Log Out"
          subtitle="Sign out safely on this device"
          isDanger
          onPress={() => setShowLogoutModal(true)}
        />
      </View>

      {/* Subtle Divider */}
      <View style={[styles.divider, { backgroundColor: colors.border }]} />

      {/* Secondary Section (Low-emphasis text rows) */}
      <View style={styles.secondarySection}>
        <Pressable
          onPress={() => navigation.navigate('UpcomingFeatures')}
          style={({ pressed }) => [styles.secondaryRow, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="map-outline" size={18} color={colors.textSecondary} style={styles.secondaryRowIcon} />
          <Text
            style={[
              styles.secondaryRowText,
              {
                fontFamily: typography.bodyMedium?.fontFamily || typography.body.fontFamily,
                fontSize: fontSize.sm,
                color: colors.textSecondary,
              },
            ]}
          >
            Upcoming Features
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>

        <Pressable
          onPress={() => navigation.navigate('ContactFyno')}
          style={({ pressed }) => [styles.secondaryRow, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Ionicons name="help-circle-outline" size={18} color={colors.textSecondary} style={styles.secondaryRowIcon} />
          <Text
            style={[
              styles.secondaryRowText,
              {
                fontFamily: typography.bodyMedium?.fontFamily || typography.body.fontFamily,
                fontSize: fontSize.sm,
                color: colors.textSecondary,
              },
            ]}
          >
            Need Help?
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
        </Pressable>
      </View>

      {/* Logout Confirmation Modal */}
      <ConfirmModal
        visible={showLogoutModal}
        title="Leaving already?"
        message="Are you sure you want to log out? Your financial data is securely saved in the cloud."
        confirmText="Log Out"
        cancelText="Cancel"
        onConfirm={() => {
          dispatch(logout());
          setShowLogoutModal(false);
        }}
        onCancel={() => setShowLogoutModal(false)}
        danger
      />

      {/* On-Screen Appearance Modal Popup */}
      <AppearanceModal
        visible={showAppearanceModal}
        onClose={() => setShowAppearanceModal(false)}
      />

      {/* On-Screen Update Status Modal Popup */}
      <UpToDateModal
        visible={showUpToDateModal}
        currentVersion={currentVersion || '1.0.0'}
        onClose={() => setShowUpToDateModal(false)}
      />

      {/* On-Screen App Update Available Dialog Popup */}
      <UpdateDialog
        visible={showDialog}
        latestVersion={updateInfo?.latestVersion || ''}
        releaseNotes={updateInfo?.releaseNotes || []}
        mandatory={updateInfo?.mandatory || false}
        mandatoryReason={updateInfo?.mandatoryReason || ''}
        onUpdate={openDownload}
        onLater={dismissDialog}
      />

      {/* Footer */}
      <Text
        style={[
          styles.footerText,
          {
            fontFamily: typography.caption.fontFamily,
            fontSize: fontSize.xs,
            color: colors.textMuted,
          },
        ]}
      >
        Fyno • Financial Intelligence Engine
      </Text>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  screenTitle: {
    fontWeight: '800',
  },
  sectionLabel: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    paddingLeft: 4,
  },
  navHubGroup: {
    gap: 10,
    marginBottom: 20,
  },
  divider: {
    height: 1,
    marginVertical: 16,
    opacity: 0.6,
  },
  secondarySection: {
    gap: 12,
    marginBottom: 24,
    paddingHorizontal: 4,
  },
  secondaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  secondaryRowIcon: {
    marginRight: 12,
  },
  secondaryRowText: {
    flex: 1,
    fontWeight: '500',
  },
  footerText: {
    textAlign: 'center',
    marginTop: 16,
    marginBottom: 24,
  },
});

export default SettingsScreen;
