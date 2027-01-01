import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard from '../../components/profile/ProfileCard';
import UpdateDialog from '../../components/ui/UpdateDialog';
import UpToDateModal from '../../components/ui/UpToDateModal';
import useAppUpdate from '../../hooks/useAppUpdate';

const UpdatesHubScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();

  const [showUpToDateModal, setShowUpToDateModal] = useState(false);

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

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => (navigation?.canGoBack() ? navigation.goBack() : navigation.navigate('Tabs', { screen: 'Settings' }))} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Updates
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
          SOFTWARE UPDATES
        </Text>

        <View style={{ gap: 8 }}>
          <ProfileCard
            icon="cloud-download-outline"
            iconBg="rgba(59, 130, 246, 0.15)"
            iconColor="#3B82F6"
            title="Check for Updates"
            subtitle={
              checkingUpdate
                ? 'Checking server...'
                : updateInfo?.updateAvailable
                ? 'Update Available 🎉'
                : `Version ${currentVersion || '1.0.0'} • You're up to date`
            }
            onPress={handleCheckForUpdates}
          />
        </View>
      </ScrollView>

      {/* Up To Date Popup Modal */}
      <UpToDateModal
        visible={showUpToDateModal}
        currentVersion={currentVersion || '1.0.0'}
        onClose={() => setShowUpToDateModal(false)}
      />

      {/* App Update Popup Dialog */}
      <UpdateDialog
        visible={showDialog}
        latestVersion={updateInfo?.latestVersion || ''}
        releaseNotes={updateInfo?.releaseNotes || []}
        mandatory={updateInfo?.mandatory || false}
        mandatoryReason={updateInfo?.mandatoryReason || ''}
        onUpdate={openDownload}
        onLater={dismissDialog}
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
  groupHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
  },
});

export default UpdatesHubScreen;
