import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { showToast } from '../../redux/slices/uiSlice';
import Card from '../../components/ui/Card';

const HelpScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();

  const handleSupportLink = (type, subject, bodyTemplate = '') => {
    const email = 'support@fyno.app';
    const url = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyTemplate)}`;
    
    Linking.openURL(url).catch(() => {
      dispatch(showToast({ message: `Failed to open email client for ${type}.`, type: 'error' }));
    });
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: spacing['4xl'] }}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Help & Support
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={{ padding: spacing.xl }}>
        <Text style={[styles.subtitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary, marginBottom: spacing.md }]}>
          Frequently Asked Questions
        </Text>

        {/* FAQs */}
        <FAQItem
          question="How do I change my currency?"
          answer="Go to Profile > Edit Profile and click on Preferred Currency. Select your currency from the dropdown and save your changes. All transactions will format dynamically."
        />
        <FAQItem
          question="Is my transaction data secure?"
          answer="Absolutely! Fyno keeps your financial details private. Data is encrypted and securely stored in your personal database cluster. We never share or sell your data."
        />
        <FAQItem
          question="How do I toggle dark mode?"
          answer="Go to Settings > App Theme and select Light, Dark, or System mode to instantly change the appearance."
        />
        <FAQItem
          question="How do I register a new transaction?"
          answer="Tap the floating '+' button in the center of the bottom navigation bar. Choose Expense or Income, select a category, enter the amount, and tap Save."
        />

        <Text style={[styles.subtitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary, marginTop: spacing.xl, marginBottom: spacing.md }]}>
          Get in Touch
        </Text>

        {/* Support Workflows Card */}
        <Card style={{ padding: spacing.md }}>
          <SupportRow
            icon="chatbubble-ellipses-outline"
            title="Contact Support"
            description="Get direct help from our tech support staff"
            onPress={() => handleSupportLink('Contact Support', 'Fyno Support Request')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          
          <SupportRow
            icon="bug-outline"
            title="Report a Bug"
            description="Report application glitches or errors"
            onPress={() => handleSupportLink('Report Bug', 'Fyno Bug Report', 'Steps to reproduce:\n1.\n2.\n\nExpected behavior:\n\nActual behavior:')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          
          <SupportRow
            icon="bulb-outline"
            title="Suggest a Feature"
            description="Help us improve Fyno with feature requests"
            onPress={() => handleSupportLink('Suggest Feature', 'Fyno Feature Suggestion', 'I would love to see a feature that...')}
          />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          
          <SupportRow
            icon="heart-outline"
            title="Send Feedback"
            description="Tell us about your experience using the app"
            onPress={() => handleSupportLink('Send Feedback', 'Fyno App Feedback', 'My thoughts on Fyno:')}
          />
        </Card>
      </View>
    </ScrollView>
  );
};

const FAQItem = ({ question, answer }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const [expanded, setExpanded] = React.useState(false);

  return (
    <Pressable
      onPress={() => setExpanded(!expanded)}
      style={[
        styles.faqCard,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: borderRadius.lg,
          padding: spacing.md,
          marginBottom: spacing.md,
          borderWidth: 1.5,
        },
      ]}
    >
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ flex: 1, fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
          {question}
        </Text>
        <Ionicons name={expanded ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textMuted} />
      </View>
      {expanded && (
        <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.sm, lineHeight: 20 }}>
          {answer}
        </Text>
      )}
    </Pressable>
  );
};

const SupportRow = ({ icon, title, description, onPress }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.supportRow,
        {
          opacity: pressed ? 0.7 : 1,
          paddingVertical: spacing.md,
        },
      ]}
    >
      <View style={[styles.iconWrapper, { backgroundColor: `${colors.accent}15` }]}>
        <Ionicons name={icon} size={20} color={colors.accent} />
      </View>
      <View style={{ flex: 1, marginRight: spacing.sm }}>
        <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
          {title}
        </Text>
        <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 }}>
          {description}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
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
  subtitle: { fontWeight: '700' },
  faqCard: {
    overflow: 'hidden',
  },
  supportRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  divider: {
    height: 0.5,
  },
});

export default HelpScreen;
