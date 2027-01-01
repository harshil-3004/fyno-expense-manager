import React from 'react';
import { View, Text, StyleSheet, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { triggerHaptic } from './ProfileCard';

const ProfileHeroHeader = ({ user, onEditPress, onAvatarPress }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const isVerified = user?.isVerified !== false;

  const handlePress = () => {
    triggerHaptic('light');
    if (onEditPress) onEditPress();
    else if (onAvatarPress) onAvatarPress();
  };

  return (
    <View
      style={[
        styles.heroContainer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: borderRadius.xl || 18,
        },
      ]}
    >
      <View style={styles.contentWrapper}>
        {/* Avatar Container */}
        <Pressable
          onPress={handlePress}
          style={({ pressed }) => [
            styles.avatarContainer,
            {
              borderColor: colors.accent,
              backgroundColor: `${colors.accent}15`,
              transform: [{ scale: pressed ? 0.95 : 1 }],
            },
          ]}
        >
          {user?.avatar && (user.avatar.startsWith('http://') || user.avatar.startsWith('https://') || user.avatar.startsWith('data:image/')) ? (
            <Image source={{ uri: user.avatar }} style={styles.avatarImage} />
          ) : (
            <Text style={{ fontSize: 26 }}>{user?.avatar || '👤'}</Text>
          )}
          <View
            style={[
              styles.cameraBadge,
              {
                backgroundColor: colors.accent,
                borderColor: colors.surface,
              },
            ]}
          >
            <Ionicons name="camera" size={10} color={colors.primary} />
          </View>
        </Pressable>

        {/* User Info */}
        <View style={styles.userInfo}>
          <View style={styles.nameRow}>
            <Text
              style={[
                styles.userName,
                {
                  fontFamily: typography.h3?.fontFamily || typography.h2.fontFamily,
                  fontSize: fontSize.lg,
                  color: colors.textPrimary,
                },
              ]}
              numberOfLines={1}
            >
              {user?.name || 'Fyno User'}
            </Text>
            {isVerified && (
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={colors.success || '#10B981'}
                style={styles.verifiedIcon}
              />
            )}
          </View>

          <Text
            style={[
              styles.userEmail,
              {
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.xs,
                color: colors.textSecondary,
              },
            ]}
            numberOfLines={1}
          >
            {user?.email || 'user@fyno.app'}
          </Text>
        </View>

        {/* Edit Profile Action */}
        {onEditPress && (
          <Pressable
            onPress={handlePress}
            style={({ pressed }) => [
              styles.editLink,
              {
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Text
              style={[
                styles.editLinkText,
                {
                  fontFamily: typography.bodyMedium?.fontFamily || typography.body.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.accent,
                },
              ]}
            >
              Edit Profile
            </Text>
            <Ionicons name="chevron-forward" size={14} color={colors.accent} style={{ marginLeft: 2 }} />
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  heroContainer: {
    borderWidth: 1,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 16,
  },
  contentWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
    position: 'relative',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  userInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    fontWeight: '700',
  },
  verifiedIcon: {
    marginLeft: 5,
  },
  userEmail: {
    marginTop: 2,
  },
  editLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingLeft: 8,
  },
  editLinkText: {
    fontWeight: '600',
  },
});

export default ProfileHeroHeader;
