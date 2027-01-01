import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import ProfileCard from './ProfileCard';

const AccountSection = ({
  onEditProfile,
  onChangePassword,
  onBackupSync,
  onAdvancedAccount,
}) => {
  const { colors, typography, fontSize } = useTheme();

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
        ACCOUNT SETTINGS
      </Text>

      <View style={styles.cardGroup}>
        <ProfileCard
          icon="person-outline"
          iconBg="rgba(59, 130, 246, 0.15)"
          iconColor="#3B82F6"
          title="Edit Profile"
          subtitle="Name, avatar, and personal info"
          onPress={onEditProfile}
        />

        <ProfileCard
          icon="key-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Change Password"
          subtitle="Update account password"
          onPress={onChangePassword}
        />

        <ProfileCard
          icon="cloud-upload-outline"
          iconBg="rgba(99, 102, 241, 0.15)"
          iconColor="#6366F1"
          title="Backup & Sync"
          subtitle="Automated encrypted cloud backups"
          value="Live"
          onPress={onBackupSync}
        />

        <ProfileCard
          icon="options-outline"
          iconBg="rgba(107, 114, 128, 0.15)"
          iconColor="#9CA3AF"
          title="Advanced Account Options"
          subtitle="Data management & deletion"
          onPress={onAdvancedAccount}
        />
      </View>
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
});

export default AccountSection;
