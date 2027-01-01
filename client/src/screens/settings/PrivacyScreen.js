import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Card from '../../components/ui/Card';

const PrivacyScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Privacy Policy
        </Text>
        <View style={{ width: 24 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingVertical: spacing.lg, paddingBottom: insets.bottom + spacing['5xl'] }}
        showsVerticalScrollIndicator={false}
      >
        {/* Intro Section */}
        <View style={{ alignItems: 'center', marginBottom: spacing.xl }}>
          <View style={[styles.shieldIconWrapper, { backgroundColor: `${colors.accent}15` }]}>
            <Ionicons name="shield-checkmark" size={48} color={colors.accent} />
          </View>
          <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary, textAlign: 'center', marginBottom: spacing.xs }}>
            Fyno Privacy Policy
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
            Last Updated: July 2026
          </Text>
        </View>

        <Card style={{ marginBottom: spacing.xl }}>
          <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 22 }}>
            Fyno values your privacy and is committed to protecting your personal and financial information. This Privacy Policy describes how we collect, use, store, and safeguard your data when you use the Fyno application.
            {"\n\n"}
            By using Fyno, you agree to the collection and use of information in accordance with this policy.
          </Text>
        </Card>

        {/* 1. Information We Collect */}
        <PolicySection title="1. Information We Collect">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            Fyno may collect the following categories of information to provide you with a customized financial tracking experience:
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• Account Information:</Text> Full name, email address, mobile number, and profile picture avatar (if selected or uploaded).
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• Financial Information:</Text> Self-recorded financial transactions, including income records, expense records, customized category mappings, text notes, budget details, and savings goals.
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• App Preferences:</Text> User preferences including app theme settings (light, dark, or system matches), currency selections, daily reminder times, repeat schedules, and notification settings.
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• AI Conversations:</Text> Conversations with our financial assistant (Fynn) are processed to provide intelligent financial assistance, calculate budget trends, and improve your user experience.
          </Text>
        </PolicySection>

        {/* 2. How We Use Your Information */}
        <PolicySection title="2. How We Use Your Information">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            Your information is collected and processed for the following purposes:
            {"\n\n"}
            • Managing and maintaining your Fyno user profile.{"\n"}
            • Tracking incomes and expenses to compute financial balances.{"\n"}
            • Generating personalized visual reports, insights, and budget stats.{"\n"}
            • Providing context-aware, AI-powered financial advice via Fynn.{"\n"}
            • Generating and sending secure OTP verification emails.{"\n"}
            • Improving application latency, performance, and overall utility.{"\n"}
            • Delivering daily ledger reminders and insights notifications.
          </Text>
        </PolicySection>

        {/* 3. Data Security */}
        <PolicySection title="3. Data Security">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            Fyno takes information security seriously and implements industry-standard protocols to secure your account:
            {"\n\n"}
            • Passwords are cryptographically salted and hashed using bcrypt prior to database storage.{"\n"}
            • JSON Web Tokens (JWT) are utilized for secure, session-state authentication.{"\n"}
            • Secure One-Time Passwords (OTP) verify registration and password resets.{"\n"}
            • Server routes are protected by authenticated middleware layers.
            {"\n\n"}
            Please note that no method of transmission or electronic storage is completely immune to security risks, but we take all reasonable and standard measures to safeguard your financial ledger.
          </Text>
        </PolicySection>

        {/* 4. Email Verification */}
        <PolicySection title="4. Email Verification">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            Your registered email address is used strictly for account security and functionality:
            {"\n\n"}
            • Validating new accounts during signup using email OTP verification codes.{"\n"}
            • Verifying user identity during password reset workflows.{"\n"}
            • Delivering security notices or account changes.
            {"\n\n"}
            Fyno does not engage in marketing spam or send promotional newsletters to your address.
          </Text>
        </PolicySection>

        {/* 5. AI Assistant */}
        <PolicySection title="5. AI Assistant">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            The AI assistant (Fynn) is powered by advanced LLM models:
            {"\n\n"}
            • Fynn processes user queries to help you answer questions about your balance, budget, and spendings.{"\n"}
            • Fynn does not disclose, sell, or distribute your transaction notes to unauthorized third parties.{"\n"}
            • Fynn utilizes only the ledger context necessary to address your specific prompts.
          </Text>
        </PolicySection>

        {/* 6. Data Sharing */}
        <PolicySection title="6. Data Sharing">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            We strictly protect your records:
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• No Sale of Data:</Text> Fyno does not sell, lease, trade, or distribute your personal or financial data to advertising networks.
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• Service Providers:</Text> Information may be shared with essential infrastructure partners solely to deliver the core service, including:
            {"\n"}  - Email service providers (Resend) for OTP delivery.
            {"\n"}  - AI integration providers to process assistant prompts.
            {"\n"}  - Cloud hosting services to persist database records.
            {"\n\n"}
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, color: colors.textPrimary }}>• Legal Disclosure:</Text> We may disclose data if required to do so by applicable law, regulation, or legal subpoena.
          </Text>
        </PolicySection>

        {/* 7. User Rights */}
        <PolicySection title="7. User Rights">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            You possess full control over your Fyno account:
            {"\n\n"}
            • **Profile Management**: Update your name, photo, mobile, and currency from settings at any time.{"\n"}
            • **Password Control**: Directly change your password or request email reset tokens.{"\n"}
            • **Data Portability**: Export your transaction ledger to PDF or CSV spreadsheets.{"\n"}
            • **Account Deletion**: Request permanent erasure of your account database files (coming soon).
          </Text>
        </PolicySection>

        {/* 8. Data Retention */}
        <PolicySection title="8. Data Retention">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            We retain your information as long as your Fyno account is active:
            {"\n\n"}
            • Active profiles and historical transaction ledger entries are kept to display statistics.{"\n"}
            • Expired verification codes, temporary OTP records, and pending registrations are automatically deleted from server memory.
          </Text>
        </PolicySection>

        {/* 9. Children's Privacy */}
        <PolicySection title="9. Children's Privacy">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            Fyno is not intended or designed for children under 13 years of age. We do not knowingly collect or solicit personal information from children. If we discover a child under 13 has registered, the profile is immediately deleted.
          </Text>
        </PolicySection>

        {/* 10. Changes to this Policy */}
        <PolicySection title="10. Changes to this Policy">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            We may update our Privacy Policy from time to time. Any revisions will be published directly within the app, and the "Last Updated" date at the top of this screen will reflect the revision date.
          </Text>
        </PolicySection>

        {/* 11. Contact */}
        <PolicySection title="11. Contact Us">
          <Text style={[styles.bodyText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily, fontSize: fontSize.sm }]}>
            If you have questions, concerns, or requests regarding this Privacy Policy or your data security, please contact us at:
            {"\n\n"}
            Email: <Text style={{ color: colors.accent, fontFamily: typography.bodySemiBold.fontFamily }}>support@fyno.app</Text>
          </Text>
        </PolicySection>

        {/* Future Ready Section Placeholders */}
        <View style={[styles.futurePlaceholder, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 1 }}>
            Future Compliance Ready
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted, marginTop: 4 }}>
            Structured to support future updates for: GDPR Data Deletion, Biometric Auth validation, Third-Party SDK lists, Analytics policies, Cloud Backups, and International Data Transfers.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const PolicySection = ({ title, children }) => {
  const { colors, spacing, typography, fontSize } = useTheme();

  return (
    <Card style={{ marginBottom: spacing.lg }}>
      <Text style={{ fontFamily: typography.h4.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
        {title}
      </Text>
      <View style={[styles.sectionDivider, { backgroundColor: colors.border, marginVertical: spacing.sm }]} />
      {children}
    </Card>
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
  shieldIconWrapper: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionDivider: {
    height: 1,
  },
  bodyText: {
    lineHeight: 22,
  },
  futurePlaceholder: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 12,
    padding: 16,
    marginTop: 12,
  },
});

export default PrivacyScreen;
