import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { logout } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard from '../../components/profile/ProfileCard';
import DeleteAccountModal from '../../components/profile/DeleteAccountModal';

const AdvancedAccountScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);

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
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Advanced Account
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        {/* Info Card */}
        <View style={[styles.infoCard, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: borderRadius.xl || 16 }]}>
          <Ionicons name="shield-outline" size={24} color={colors.accent} style={{ marginBottom: 8 }} />
          <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, marginBottom: 4 }}>
            Account Security & Data
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
            Registered email: <Text style={{ fontWeight: '700', color: colors.textPrimary }}>{user?.email}</Text>
            {'\n'}All financial records are encrypted in the cloud.
          </Text>
        </View>

        {/* Danger Options */}
        <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.danger || '#EF4444' }]}>
          DANGER ZONE
        </Text>

        <ProfileCard
          icon="trash-outline"
          iconBg="rgba(239, 68, 68, 0.2)"
          iconColor="#EF4444"
          title="Delete Fyno Account"
          subtitle="Permanently erase profile & all data"
          isDanger
          onPress={() => setShowDeleteModal(true)}
        />
      </ScrollView>

      {/* Delete Account Modal */}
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
  infoCard: {
    padding: 16,
    borderWidth: 1,
    marginBottom: 24,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
    fontWeight: '700',
  },
});

export default AdvancedAccountScreen;
