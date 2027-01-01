import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { showToast } from '../../redux/slices/uiSlice';
import { triggerHaptic } from './ProfileCard';

const StorageSection = () => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();

  const [cacheSize, setCacheSize] = useState(0.0);
  const [lastOptimized, setLastOptimized] = useState('Just now');
  const [clearing, setClearing] = useState(false);

  const totalStorage = cacheSize.toFixed(1);

  const handleClearCache = () => {
    triggerHaptic('medium');
    setClearing(true);
    setTimeout(() => {
      setCacheSize(0.0);
      setLastOptimized('Just now');
      setClearing(false);
      triggerHaptic('success');
      dispatch(showToast({ message: 'Storage Cache Cleared! (0.0 MB) 🎉', type: 'success' }));
    }, 400);
  };

  const handleOptimizeStorage = () => {
    triggerHaptic('medium');
    setLastOptimized('Just now');
    triggerHaptic('success');
    dispatch(showToast({ message: 'Database & Storage Optimized! 🚀', type: 'success' }));
  };

  return (
    <View style={styles.container}>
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
        STORAGE MANAGEMENT
      </Text>

      <View
        style={[
          styles.storageCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.xl || 18,
          },
        ]}
      >
        {/* Top Header */}
        <View style={styles.topRow}>
          <View style={[styles.iconBox, { backgroundColor: 'rgba(99, 102, 241, 0.15)' }]}>
            <Ionicons name="server-outline" size={20} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }]}>
              Storage Usage
            </Text>
            <Text style={[styles.subtitle, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
              Last Optimized: {lastOptimized}
            </Text>
          </View>
          <View style={styles.totalBadge}>
            <Text style={[styles.totalNumber, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.accent }]}>
              {totalStorage} MB
            </Text>
          </View>
        </View>

        {/* Progress Track */}
        <View style={styles.progressTrack}>
          <View style={[styles.barSegment, { width: `${cacheSize > 0 ? 100 : 0}%`, backgroundColor: colors.accent }]} />
        </View>

        {/* Empty State Container */}
        <View style={[styles.emptyContainer, { backgroundColor: colors.surfaceVariant || 'rgba(255,255,255,0.03)', borderRadius: borderRadius.lg || 12 }]}>
          <Ionicons name="folder-open-outline" size={24} color={colors.textMuted} style={{ marginBottom: 6 }} />
          <Text style={[styles.emptyText, { fontFamily: typography.bodySmall?.fontFamily || typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary }]}>
            Nothing to show here (0.0 MB cached)
          </Text>
        </View>

        {/* Actions Row */}
        <View style={styles.actionsRow}>
          <Pressable
            onPress={handleClearCache}
            disabled={clearing}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.surfaceElevated || colors.background,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={15} color={colors.danger} style={{ marginRight: 6 }} />
            <Text style={[styles.actionBtnText, { fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.danger }]}>
              Clear Cache
            </Text>
          </Pressable>

          <Pressable
            onPress={handleOptimizeStorage}
            style={({ pressed }) => [
              styles.actionBtn,
              {
                backgroundColor: colors.accent,
                borderColor: colors.accent,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Ionicons name="build-outline" size={15} color={colors.primary} style={{ marginRight: 6 }} />
            <Text style={[styles.actionBtnText, { fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.primary }]}>
              Optimize Storage
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
  },
  storageCard: {
    padding: 16,
    borderWidth: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  title: {
    fontWeight: '600',
  },
  subtitle: {
    marginTop: 2,
  },
  totalBadge: {
    alignItems: 'flex-end',
  },
  totalNumber: {
    fontWeight: '700',
  },
  progressTrack: {
    height: 10,
    borderRadius: 5,
    flexDirection: 'row',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginBottom: 14,
  },
  barSegment: {
    height: '100%',
  },
  emptyContainer: {
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyText: {
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  actionBtnText: {
    fontWeight: '600',
  },
});

export default StorageSection;
