import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { getGreeting } from '../../utils/greeting';

const GreetingHeader = ({
  name,
  avatar,
  onAvatarPress,
  onNotificationPress,
  onStreakPress,
  currentStreak = 0,
  unreadCount = 0,
  hasNotifications = false,
}) => {
  const { colors, spacing, typography, fontSize, borderRadius, animations } = useTheme();
  const greeting = getGreeting();

  const initials = (name || 'F').charAt(0).toUpperCase();
  const hasPhoto = avatar && (avatar.startsWith('http://') || avatar.startsWith('https://') || avatar.startsWith('data:image/'));

  return (
    <View style={[styles.container, { paddingHorizontal: spacing.xl, paddingTop: spacing.sm }]}>
      {/* Left: Greeting text */}
      <View style={styles.greetingSection}>
        <Text
          style={{
            fontFamily: typography.bodySmall.fontFamily,
            fontSize: fontSize.sm,
            color: colors.textSecondary,
            letterSpacing: 0.3,
          }}
        >
          {greeting} 👋
        </Text>
        <Text
          style={{
            fontFamily: typography.h2.fontFamily,
            fontSize: fontSize['2xl'],
            color: colors.textPrimary,
            marginTop: 2,
            letterSpacing: -0.4,
          }}
          numberOfLines={1}
        >
          {name}
        </Text>
      </View>

      {/* Right: Notification Bell + Streak + Avatar */}
      <View style={styles.rightSection}>
        {/* Notification bell button */}
        <Pressable
          onPress={onNotificationPress}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.surfaceVariant,
              borderRadius: borderRadius.full,
              transform: [{ scale: pressed ? animations?.scale?.iconButton || 0.90 : 1 }],
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="notifications-outline" size={20} color={colors.textSecondary} />
          {unreadCount > 0 ? (
            <View style={[styles.unreadBadge, { backgroundColor: colors.danger || '#EF4444' }]}>
              <Text style={styles.unreadBadgeText}>
                {unreadCount > 99 ? '99+' : unreadCount}
              </Text>
            </View>
          ) : hasNotifications ? (
            <View style={[styles.notificationDot, { backgroundColor: colors.expenseAccent }]} />
          ) : null}
        </Pressable>

        {/* Streak Button */}
        <Pressable
          onPress={onStreakPress}
          style={({ pressed }) => [
            styles.streakButton,
            {
              backgroundColor: colors.surfaceVariant,
              borderRadius: borderRadius.full,
              transform: [{ scale: pressed ? animations?.scale?.iconButton || 0.90 : 1 }],
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <View style={styles.streakContent}>
            <Text style={{ fontSize: 16 }}>🔥</Text>
            {currentStreak > 0 && (
              <Text
                style={{
                  fontFamily: typography.bodySemiBold.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.textPrimary,
                  marginLeft: 3,
                }}
              >
                {currentStreak}
              </Text>
            )}
          </View>
        </Pressable>

        {/* User Profile Avatar */}
        <Pressable
          onPress={onAvatarPress}
          style={({ pressed }) => [
            styles.avatar,
            {
              backgroundColor: hasPhoto ? 'transparent' : `${colors.accent}20`,
              borderColor: colors.accent,
              borderWidth: 1.5,
              borderRadius: borderRadius.full,
              transform: [{ scale: pressed ? 0.92 : 1 }],
            },
          ]}
        >
          {hasPhoto ? (
            <Image source={{ uri: avatar }} style={styles.avatarImage} />
          ) : avatar && avatar !== '👤' ? (
            <Text style={{ fontSize: 20 }}>{avatar}</Text>
          ) : (
            <Text style={[styles.avatarText, { color: colors.accent, fontFamily: typography.bodySemiBold.fontFamily }]}>
              {initials}
            </Text>
          )}
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  greetingSection: {
    flex: 1,
  },
  rightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  streakButton: {
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  streakContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  notificationDot: {
    position: 'absolute',
    top: 8,
    right: 9,
    width: 8,
    height: 8,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadge: {
    position: 'absolute',
    top: 3,
    right: 3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  unreadBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
    textAlign: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 21,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default GreetingHeader;
