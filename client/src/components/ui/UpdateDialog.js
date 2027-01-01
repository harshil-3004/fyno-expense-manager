import React from 'react';
import { View, Text, Modal, StyleSheet, Pressable, Image, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

/**
 * UpdateDialog — Premium modal for displaying app update information.
 *
 * Features:
 * - App icon display
 * - Version badge with accent styling
 * - Release notes list
 * - Mandatory update support (hides "Later" button, prevents dismissal)
 * - Mandatory reason display
 * - Dark/Light mode support
 * - Smooth fade animation
 *
 * @param {Object}   props
 * @param {boolean}  props.visible - Whether the modal is shown
 * @param {string}   props.latestVersion - The new version available
 * @param {string[]} props.releaseNotes - List of changes
 * @param {boolean}  props.mandatory - If true, user cannot dismiss
 * @param {string}   props.mandatoryReason - Explanation for mandatory update
 * @param {Function} props.onUpdate - Called when "Update Now" is pressed
 * @param {Function} props.onLater - Called when "Later" is pressed
 */
const UpdateDialog = ({
  visible = false,
  latestVersion = '',
  releaseNotes = [],
  mandatory = false,
  mandatoryReason = '',
  onUpdate,
  onLater,
}) => {
  const { colors, spacing, typography, fontSize, borderRadius, isDark } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={mandatory ? undefined : onLater}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: colors.surface,
              borderRadius: borderRadius['2xl'],
              marginHorizontal: spacing['2xl'],
              borderWidth: 1,
              borderColor: isDark ? colors.border : 'transparent',
            },
          ]}
        >
          {/* ── Decorative Top Gradient Bar ── */}
          <View
            style={[
              styles.topBar,
              {
                backgroundColor: colors.accent,
                borderTopLeftRadius: borderRadius['2xl'],
                borderTopRightRadius: borderRadius['2xl'],
              },
            ]}
          />

          <View style={[styles.content, { padding: spacing.xl }]}>
            {/* ── App Icon ── */}
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor: isDark ? colors.surfaceElevated : '#FFF8EE',
                  borderColor: `${colors.accent}30`,
                },
              ]}
            >
              <Image
                source={require('../../../assets/icon.png')}
                style={styles.appIcon}
                resizeMode="contain"
              />
            </View>

            {/* ── Title ── */}
            <Text
              style={[
                styles.title,
                {
                  fontFamily: typography.h2.fontFamily,
                  fontSize: fontSize['2xl'],
                  color: colors.textPrimary,
                },
              ]}
            >
              🎉 Update Available
            </Text>

            {/* ── Version Badge ── */}
            <View
              style={[
                styles.versionBadge,
                {
                  backgroundColor: `${colors.accent}18`,
                  borderColor: `${colors.accent}40`,
                  borderRadius: borderRadius.full,
                },
              ]}
            >
              <Ionicons name="shield-checkmark-outline" size={14} color={colors.accent} style={{ marginRight: 4 }} />
              <Text
                style={{
                  fontFamily: typography.bodySemiBold.fontFamily,
                  fontSize: fontSize.sm,
                  color: colors.accent,
                }}
              >
                Version {latestVersion}
              </Text>
            </View>

            {/* ── Mandatory Reason ── */}
            {mandatory && mandatoryReason ? (
              <View
                style={[
                  styles.mandatoryBanner,
                  {
                    backgroundColor: `${colors.danger}12`,
                    borderColor: `${colors.danger}30`,
                    borderRadius: borderRadius.md,
                  },
                ]}
              >
                <Ionicons name="warning" size={16} color={colors.danger} style={{ marginRight: spacing.sm }} />
                <Text
                  style={{
                    flex: 1,
                    fontFamily: typography.bodySmall.fontFamily,
                    fontSize: fontSize.sm,
                    color: colors.danger,
                    lineHeight: 20,
                  }}
                >
                  {mandatoryReason}
                </Text>
              </View>
            ) : null}

            {/* ── Release Notes ── */}
            {releaseNotes.length > 0 && (
              <View style={[styles.notesContainer, { marginTop: spacing.base }]}>
                <Text
                  style={{
                    fontFamily: typography.captionMedium.fontFamily,
                    fontSize: fontSize.xs,
                    color: colors.textMuted,
                    textTransform: 'uppercase',
                    letterSpacing: 1.2,
                    marginBottom: spacing.sm,
                  }}
                >
                  What's New
                </Text>
                <ScrollView
                  style={{ maxHeight: 160 }}
                  showsVerticalScrollIndicator={false}
                  bounces={false}
                >
                  {releaseNotes.map((note, index) => (
                    <View key={index} style={[styles.noteItem, { marginBottom: spacing.sm }]}>
                      <View
                        style={[
                          styles.noteDot,
                          { backgroundColor: colors.accent, marginTop: 7 },
                        ]}
                      />
                      <Text
                        style={{
                          flex: 1,
                          fontFamily: typography.body.fontFamily,
                          fontSize: fontSize.md,
                          color: colors.textPrimary,
                          lineHeight: 22,
                        }}
                      >
                        {note}
                      </Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* ── Divider ── */}
            <View
              style={{
                height: 1,
                backgroundColor: colors.divider,
                marginVertical: spacing.lg,
              }}
            />

            {/* ── Buttons ── */}
            <Pressable
              onPress={onUpdate}
              style={({ pressed }) => [
                styles.updateButton,
                {
                  backgroundColor: pressed ? colors.accentDark : colors.accent,
                  borderRadius: borderRadius.lg,
                  paddingVertical: spacing.base,
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                },
              ]}
            >
              <Ionicons name="cloud-download-outline" size={20} color={colors.textInverse} style={{ marginRight: spacing.sm }} />
              <Text
                style={{
                  fontFamily: typography.button.fontFamily,
                  fontSize: fontSize.base,
                  color: colors.textInverse,
                }}
              >
                Update Now
              </Text>
            </Pressable>

            {!mandatory && (
              <Pressable
                onPress={onLater}
                style={({ pressed }) => [
                  styles.laterButton,
                  {
                    borderRadius: borderRadius.lg,
                    paddingVertical: spacing.md,
                    marginTop: spacing.sm,
                    opacity: pressed ? 0.6 : 1,
                  },
                ]}
              >
                <Text
                  style={{
                    fontFamily: typography.bodyMedium.fontFamily,
                    fontSize: fontSize.md,
                    color: colors.textSecondary,
                  }}
                >
                  Later
                </Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '100%',
    overflow: 'hidden',
  },
  topBar: {
    height: 5,
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 72,
    height: 72,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 2,
    overflow: 'hidden',
  },
  appIcon: {
    width: 56,
    height: 56,
    borderRadius: 14,
  },
  title: {
    textAlign: 'center',
    marginBottom: 12,
  },
  versionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
    marginBottom: 8,
  },
  mandatoryBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    marginTop: 8,
    width: '100%',
  },
  notesContainer: {
    width: '100%',
  },
  noteItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  noteDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 10,
  },
  updateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  laterButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
});

export default UpdateDialog;
