import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import ProfileCard from '../../components/profile/ProfileCard';

const AccountHubScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Account
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        <Text style={[styles.groupHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
          ACCOUNT MANAGEMENT
        </Text>

        <View style={{ gap: 8 }}>
          <ProfileCard
            icon="person-outline"
            iconBg="rgba(59, 130, 246, 0.15)"
            iconColor="#3B82F6"
            title="Edit Profile"
            subtitle="Name, avatar, and personal details"
            onPress={() => navigation.navigate('EditProfile')}
          />

          <ProfileCard
            icon="key-outline"
            iconBg="rgba(139, 92, 246, 0.15)"
            iconColor="#8B5CF6"
            title="Password & Security"
            subtitle="Update password & biometric lock"
            onPress={() => navigation.navigate('Security')}
          />

          <ProfileCard
            icon="cloud-upload-outline"
            iconBg="rgba(99, 102, 241, 0.15)"
            iconColor="#6366F1"
            title="Backup & Sync"
            subtitle="Encrypted cloud backups & data export"
            value="Live"
            onPress={() => navigation.navigate('ExportScreen')}
          />

          <ProfileCard
            icon="options-outline"
            iconBg="rgba(107, 114, 128, 0.15)"
            iconColor="#9CA3AF"
            title="Advanced Account"
            subtitle="Data management & deletion"
            onPress={() => navigation.navigate('AdvancedAccount')}
          />
        </View>
      </ScrollView>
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

export default AccountHubScreen;
