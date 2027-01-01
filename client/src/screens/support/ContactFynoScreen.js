import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import ProfileCard from '../../components/profile/ProfileCard';

const CATEGORIES = [
  {
    id: 'bug',
    name: 'Report a Bug',
    subtitle: 'Unexpected app behavior, glitches or crashes',
    icon: 'bug-outline',
    iconBg: 'rgba(239, 68, 68, 0.15)',
    iconColor: '#EF4444',
  },
  {
    id: 'feature',
    name: 'Feature Request',
    subtitle: 'Ideas and suggestions to improve Fyno',
    icon: 'bulb-outline',
    iconBg: 'rgba(139, 92, 246, 0.15)',
    iconColor: '#8B5CF6',
  },
  {
    id: 'account',
    name: 'Account Issue',
    subtitle: 'Login, security, profile or data sync issues',
    icon: 'person-outline',
    iconBg: 'rgba(59, 130, 246, 0.15)',
    iconColor: '#3B82F6',
  },
  {
    id: 'payment',
    name: 'Payment Issue',
    subtitle: 'Subscriptions, transactions or billing',
    icon: 'card-outline',
    iconBg: 'rgba(16, 185, 129, 0.15)',
    iconColor: '#10B981',
  },
  {
    id: 'feedback',
    name: 'General Feedback',
    subtitle: 'Share your thoughts and user experience',
    icon: 'chatbubble-outline',
    iconBg: 'rgba(245, 158, 11, 0.15)',
    iconColor: '#F59E0B',
  },
  {
    id: 'other',
    name: 'Other',
    subtitle: 'Any other question or assistance',
    icon: 'help-circle-outline',
    iconBg: 'rgba(14, 165, 233, 0.15)',
    iconColor: '#0EA5E9',
  },
];

const ContactFynoScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();

  const handleSelectCategory = (categoryName) => {
    navigation.navigate('SupportForm', { category: categoryName });
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.base,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text
          style={[
            styles.headerTitle,
            {
              fontFamily: typography.h3.fontFamily,
              fontSize: fontSize.lg,
              color: colors.textPrimary,
            },
          ]}
        >
          Contact Fyno
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
          paddingBottom: spacing['4xl'],
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Messages / View My Conversations Entry Banner */}
        <Pressable
          onPress={() => navigation.navigate('SupportInbox')}
          style={({ pressed }) => [
            styles.inboxBanner,
            {
              backgroundColor: colors.surface,
              borderColor: colors.accent,
              borderRadius: borderRadius.xl || 16,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <View
            style={[
              styles.inboxIconWrapper,
              { backgroundColor: 'rgba(99, 102, 241, 0.15)' },
            ]}
          >
            <Ionicons name="mail-unread-outline" size={22} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={[
                styles.inboxTitle,
                {
                  fontFamily: typography.h3?.fontFamily || typography.bodySemiBold.fontFamily,
                  fontSize: fontSize.md,
                  color: colors.textPrimary,
                },
              ]}
            >
              Messages & Active Requests
            </Text>
            <Text
              style={[
                styles.inboxSubtitle,
                {
                  fontFamily: typography.body.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.textSecondary,
                },
              ]}
            >
              View conversation history & admin replies
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.accent} />
        </Pressable>

        {/* Section Header */}
        <Text
          style={[
            styles.sectionHeader,
            {
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: colors.textMuted,
              marginTop: spacing.xl,
              marginBottom: spacing.md,
            },
          ]}
        >
          HOW CAN WE HELP YOU?
        </Text>

        {/* Category Options Grid */}
        <View style={{ gap: 10 }}>
          {CATEGORIES.map((cat) => (
            <ProfileCard
              key={cat.id}
              icon={cat.icon}
              iconBg={cat.iconBg}
              iconColor={cat.iconColor}
              title={cat.name}
              subtitle={cat.subtitle}
              onPress={() => handleSelectCategory(cat.name)}
            />
          ))}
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
  inboxBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderWidth: 1.5,
    marginBottom: 8,
  },
  inboxIconWrapper: {
    width: 42,
    height: 42,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  inboxTitle: {
    fontWeight: '700',
  },
  inboxSubtitle: {
    marginTop: 2,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    paddingLeft: 4,
  },
});

export default ContactFynoScreen;
