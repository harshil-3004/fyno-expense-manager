import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import { getSourceById } from '../../constants/sources';

/**
 * SourceBadge — Minimal outline badge for transaction sources.
 *
 * Rules:
 * - "Added by Fynn" for AI created transactions
 * - "Scanned from receipt" for OCR / receipt scanned transactions
 * - Manual entries show no badge by default
 * - Minimal premium style: small outline badge, no gradients, no shadows, no bright colors.
 */
const SourceBadge = ({ sourceId, style }) => {
  const { colors, borderRadius, typography, isDark } = useTheme();

  // Manual entries show no badge by default
  if (!sourceId || sourceId === 'manual') {
    return null;
  }

  const sourceInfo = getSourceById(sourceId);

  // If source is configured to not show badge, return null
  if (!sourceInfo || sourceInfo.showBadge === false) {
    return null;
  }

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: 'transparent',
          borderRadius: borderRadius.full || 12,
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255, 255, 255, 0.18)' : 'rgba(0, 0, 0, 0.14)',
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          {
            color: isDark ? 'rgba(255, 255, 255, 0.7)' : colors.textSecondary,
            fontFamily: typography.captionMedium?.fontFamily || typography.caption.fontFamily,
            fontSize: 10,
            letterSpacing: 0.1,
          },
        ]}
      >
        {sourceInfo.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    justifyContent: 'center',
    alignItems: 'center',
  },
  label: {},
});

export default SourceBadge;
