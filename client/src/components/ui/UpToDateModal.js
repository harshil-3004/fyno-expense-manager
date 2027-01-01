import React from 'react';
import { View, Text, Modal, StyleSheet, Image, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import Button from './Button';

/**
 * UpToDateModal — On-screen popup displaying "up to date" status when checking for software updates.
 *
 * @param {Object} props
 * @param {boolean} props.visible - Whether the modal is shown
 * @param {string} props.currentVersion - The current version string
 * @param {Function} props.onClose - Called to close the modal
 */
const UpToDateModal = ({ visible = false, currentVersion = '1.0.0', onClose }) => {
  const { colors, spacing, typography, fontSize, borderRadius, isDark } = useTheme();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: colors.surface,
              borderRadius: borderRadius['2xl'] || 24,
              borderColor: isDark ? colors.border : 'transparent',
              borderWidth: 1,
            },
          ]}
        >
          {/* Top Decorative Bar */}
          <View
            style={[
              styles.topBar,
              {
                backgroundColor: colors.success || '#10B981',
                borderTopLeftRadius: borderRadius['2xl'] || 24,
                borderTopRightRadius: borderRadius['2xl'] || 24,
              },
            ]}
          />

          <View style={[styles.content, { padding: spacing.xl }]}>
            {/* Success Icon */}
            <View
              style={[
                styles.iconContainer,
                {
                  backgroundColor: isDark ? colors.surfaceElevated : '#F0FDF4',
                  borderColor: `${colors.success || '#10B981'}40`,
                },
              ]}
            >
              <Ionicons name="checkmark-circle-outline" size={44} color={colors.success || '#10B981'} />
            </View>

            {/* Title */}
            <Text
              style={[
                styles.title,
                {
                  fontFamily: typography.h2.fontFamily,
                  fontSize: fontSize.xl,
                  color: colors.textPrimary,
                },
              ]}
            >
              You're Up to Date! 🎉
            </Text>

            {/* Version Badge */}
            <View
              style={[
                styles.versionBadge,
                {
                  backgroundColor: `${colors.success || '#10B981'}18`,
                  borderColor: `${colors.success || '#10B981'}40`,
                  borderRadius: borderRadius.full || 20,
                },
              ]}
            >
              <Ionicons name="checkmark-circle-outline" size={14} color={colors.success || '#10B981'} style={{ marginRight: 4 }} />
              <Text
                style={{
                  fontFamily: typography.bodySemiBold.fontFamily,
                  fontSize: fontSize.sm,
                  color: colors.success || '#10B981',
                }}
              >
                Version {currentVersion}
              </Text>
            </View>

            {/* Description */}
            <Text
              style={[
                styles.description,
                {
                  fontFamily: typography.body.fontFamily,
                  fontSize: fontSize.sm,
                  color: colors.textSecondary,
                },
              ]}
            >
              Fyno is running the latest software version. All financial features, AI enhancements, and security patches are up to date!
            </Text>

            {/* Action Button */}
            <View style={{ width: '100%', marginTop: spacing.lg }}>
              <Button title="Got It" onPress={onClose} variant="primary" />
            </View>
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
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 380,
    overflow: 'hidden',
  },
  topBar: {
    height: 4,
    width: '100%',
  },
  content: {
    alignItems: 'center',
  },
  iconContainer: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontWeight: '700',
    textAlign: 'center',
  },
  versionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderWidth: 1,
    marginTop: 10,
    marginBottom: 14,
  },
  description: {
    textAlign: 'center',
    lineHeight: 20,
  },
});

export default UpToDateModal;
