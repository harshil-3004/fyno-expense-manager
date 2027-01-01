import React, { useState } from 'react';
import { View, Text, StyleSheet, Share, Modal, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import ProfileCard from './ProfileCard';
import BottomSheet from '../ui/BottomSheet';

const AboutSection = ({ navigation, currentVersion = '1.0.0' }) => {
  const { colors, typography, fontSize, borderRadius } = useTheme();

  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [showRateModal, setShowRateModal] = useState(false);
  const [rating, setRating] = useState(5);

  const handleShareApp = async () => {
    try {
      await Share.share({
        message: 'Fyno — Premium Personal Finance & AI Assistant. Experience financial freedom: https://fyno.app',
      });
    } catch (e) {}
  };

  return (
    <View style={styles.container}>
      <View style={styles.sectionHeaderRow}>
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
          ABOUT
        </Text>
        <Text
          style={[
            styles.versionTag,
            {
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: colors.textMuted,
            },
          ]}
        >
          v{currentVersion}
        </Text>
      </View>

      <View style={styles.cardGroup}>
        {/* What's New */}
        <ProfileCard
          icon="newspaper-outline"
          iconBg="rgba(129, 140, 248, 0.15)"
          iconColor="#818CF8"
          title="What's New in Fyno"
          subtitle="Explore the latest Fyno experience"
          value={`v${currentVersion}`}
          onPress={() => setShowWhatsNew(true)}
        />

        {/* Privacy Policy */}
        <ProfileCard
          icon="shield-checkmark-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Privacy Policy"
          subtitle="Data collection & encryption terms"
          onPress={() => navigation?.navigate('Privacy')}
        />

        {/* Terms of Service */}
        <ProfileCard
          icon="document-text-outline"
          iconBg="rgba(245, 158, 11, 0.15)"
          iconColor="#F59E0B"
          title="Terms of Service"
          subtitle="Usage agreement & policies"
          onPress={() => navigation?.navigate('Privacy')}
        />

        {/* Rate Fyno */}
        <ProfileCard
          icon="star-outline"
          iconBg="rgba(251, 191, 36, 0.15)"
          iconColor="#FBBF24"
          title="Rate Fyno"
          subtitle="Share your feedback on the App Store"
          onPress={() => setShowRateModal(true)}
        />

        {/* Share Fyno */}
        <ProfileCard
          icon="share-social-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Share Fyno with Friends"
          subtitle="Spread the word of smart finance"
          onPress={handleShareApp}
        />
      </View>

      {/* What's New Bottom Sheet */}
      <BottomSheet
        visible={showWhatsNew}
        onClose={() => setShowWhatsNew(false)}
        title={`What's New in Fyno v${currentVersion}`}
      >
        <ScrollView style={{ maxHeight: 380, paddingVertical: 8 }}>
          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.accent, marginBottom: 4 }}>
              📱 Apple-Style Navigation
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
              Clean, minimal settings hub with dedicated pages for Finance Preferences, AI Privacy, Notifications, and Storage.
            </Text>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.accent, marginBottom: 4 }}>
              📊 Financial Health Engine
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
              Real-time score calculating budget adherence, savings momentum, and spending consistency.
            </Text>
          </View>

          <View style={{ marginBottom: 16 }}>
            <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.accent, marginBottom: 4 }}>
              🏆 Achievements & Streaks
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
              Track daily streaks, earn milestone badges, and celebrate active financial goals.
            </Text>
          </View>
        </ScrollView>
      </BottomSheet>

      {/* Rate App Modal */}
      <Modal
        visible={showRateModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRateModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowRateModal(false)}>
          <View
            style={[
              styles.rateModalContent,
              {
                backgroundColor: colors.surface,
                borderRadius: borderRadius['2xl'] || 24,
                borderColor: colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl, color: colors.textPrimary, textAlign: 'center', marginBottom: 6 }}>
              Enjoying Fyno?
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center', marginBottom: 20 }}>
              Your feedback helps us make smart financial intelligence even better!
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 12, marginBottom: 24 }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Pressable key={star} onPress={() => setRating(star)}>
                  <Ionicons
                    name={star <= rating ? 'star' : 'star-outline'}
                    size={32}
                    color="#FBBF24"
                  />
                </Pressable>
              ))}
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => setShowRateModal(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: borderRadius.lg || 12,
                  backgroundColor: colors.surfaceElevated || colors.background,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textMuted }}>
                  Maybe Later
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setShowRateModal(false)}
                style={{
                  flex: 1,
                  paddingVertical: 12,
                  borderRadius: borderRadius.lg || 12,
                  backgroundColor: colors.accent,
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.primary }}>
                  Submit Rating
                </Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  versionTag: {
    letterSpacing: 0.5,
  },
  cardGroup: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  rateModalContent: {
    width: '85%',
    alignSelf: 'center',
    marginBottom: 'auto',
    marginTop: 'auto',
    padding: 24,
  },
});

export default AboutSection;
