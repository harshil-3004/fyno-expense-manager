import React, { useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { logout } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard from './ProfileCard';
import ConfirmModal from '../ui/ConfirmModal';
import DeleteAccountModal from './DeleteAccountModal';

const LogoutDangerSection = () => {
  const { colors, typography, fontSize } = useTheme();
  const dispatch = useDispatch();

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const handleLogout = () => {
    dispatch(logout());
    setShowLogoutModal(false);
  };

  const handleDeleteAccountConfirm = () => {
    setDeleteLoading(true);
    setTimeout(() => {
      setDeleteLoading(false);
      setShowDeleteModal(false);
      dispatch(showToast({ message: 'Account scheduled for deletion.', type: 'info' }));
      dispatch(logout());
    }, 1200);
  };

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionHeader,
          {
            fontFamily: typography.captionMedium.fontFamily,
            fontSize: fontSize.xs,
            color: colors.danger || '#EF4444',
          },
        ]}
      >
        DANGER ZONE
      </Text>

      <View style={styles.cardGroup}>
        {/* Log Out */}
        <ProfileCard
          icon="log-out-outline"
          iconBg="rgba(239, 68, 68, 0.15)"
          iconColor="#EF4444"
          title="Log Out of Account"
          subtitle="Sign out on this device safely"
          isDanger
          onPress={() => setShowLogoutModal(true)}
        />

        {/* Delete Account */}
        <ProfileCard
          icon="trash-outline"
          iconBg="rgba(239, 68, 68, 0.2)"
          iconColor="#EF4444"
          title="Delete Fyno Account"
          subtitle="Permanently erase your data & profile"
          isDanger
          onPress={() => setShowDeleteModal(true)}
        />
      </View>

      {/* Logout Modal */}
      <ConfirmModal
        visible={showLogoutModal}
        title="Leaving already?"
        message="Are you sure you want to log out? Your financial data is securely saved in the cloud."
        confirmText="Log Out"
        cancelText="Cancel"
        onConfirm={handleLogout}
        onCancel={() => setShowLogoutModal(false)}
        danger
      />

      {/* Delete Account Typed Modal */}
      <DeleteAccountModal
        visible={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        onDeleteConfirm={handleDeleteAccountConfirm}
        loading={deleteLoading}
      />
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
    fontWeight: '700',
  },
  cardGroup: {},
});

export default LogoutDangerSection;
