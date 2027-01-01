import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { triggerHaptic } from './ProfileCard';

const FinancialHealthCard = ({ summary, expensesCount = 0, incomeCount = 0, budgetsCount = 0, goalsCount = 0, onLogTransactionPress }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();

  const totalTransactions = expensesCount + incomeCount;
  const hasInsufficientData = totalTransactions < 1 && budgetsCount < 1;

  if (hasInsufficientData) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.xl || 18,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={[styles.iconBox, { backgroundColor: `${colors.accent}18` }]}>
            <Ionicons name="analytics" size={20} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }]}>
              Financial Health Score
            </Text>
            <Text style={[styles.subtitle, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
              Real-time intelligence engine
            </Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: `${colors.warning || '#F59E0B'}18`, borderColor: `${colors.warning || '#F59E0B'}40` }]}>
            <Text style={[styles.statusText, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs - 2, color: colors.warning || '#F59E0B' }]}>
              Setup Needed
            </Text>
          </View>
        </View>

        <View style={[styles.onboardingBox, { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border }]}>
          <Ionicons name="analytics-outline" size={24} color={colors.accent} style={{ marginBottom: 6 }} />
          <Text style={[styles.onboardingTitle, { fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }]}>
            Unlock Your Financial Health Score
          </Text>
          <Text style={[styles.onboardingText, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary }]}>
            Log your first income or expense to generate your personalized health rating, budget adherence, and savings analysis.
          </Text>
          {onLogTransactionPress && (
            <Pressable
              onPress={() => {
                triggerHaptic('light');
                onLogTransactionPress();
              }}
              style={({ pressed }) => [
                styles.logBtn,
                {
                  backgroundColor: colors.accent,
                  opacity: pressed ? 0.9 : 1,
                },
              ]}
            >
              <Ionicons name="add-circle-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
              <Text style={[styles.logBtnText, { fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.primary }]}>
                Log First Transaction
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  }

  // Calculate health score dynamically
  const savingsRate = summary?.netSavingsRate ?? 35;
  const budgetRatio = summary?.budgetUsedPercentage ?? 45;
  let score = 70;
  if (savingsRate > 20) score += 10;
  if (savingsRate > 40) score += 10;
  if (budgetRatio < 80) score += 10;
  if (totalTransactions >= 10) score += 5;
  score = Math.min(100, Math.max(20, score));

  let healthLabel = 'Good';
  let healthColor = colors.success || '#10B981';
  if (score >= 85) {
    healthLabel = 'Excellent';
    healthColor = colors.success || '#10B981';
  } else if (score >= 70) {
    healthLabel = 'Good';
    healthColor = colors.accent || '#818CF8';
  } else {
    healthLabel = 'Needs Attention';
    healthColor = colors.warning || '#F59E0B';
  }

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          borderRadius: borderRadius.xl || 18,
        },
      ]}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={[styles.iconBox, { backgroundColor: `${healthColor}18` }]}>
          <Ionicons name="pulse" size={20} color={healthColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.title, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }]}>
            Financial Health
          </Text>
          <Text style={[styles.subtitle, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
            Based on active income & expenses
          </Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: `${healthColor}18`, borderColor: `${healthColor}40` }]}>
          <Text style={[styles.statusText, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs - 2, color: healthColor }]}>
            {healthLabel}
          </Text>
        </View>
      </View>

      {/* Main Score Display */}
      <View style={styles.scoreRow}>
        <View style={styles.scoreTextWrapper}>
          <Text style={[styles.scoreNumber, { fontFamily: typography.h1?.fontFamily || typography.h2.fontFamily, fontSize: fontSize['3xl'] || 32, color: colors.textPrimary }]}>
            {score}
          </Text>
          <Text style={[styles.scoreMax, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
            / 100
          </Text>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressContainer}>
          <View style={[styles.progressTrack, { backgroundColor: colors.border }]}>
            <View style={[styles.progressFill, { width: `${score}%`, backgroundColor: healthColor }]} />
          </View>
        </View>
      </View>

      {/* Metric Chips */}
      <View style={styles.metricsRow}>
        <View style={[styles.metricChip, { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border }]}>
          <Ionicons name="wallet-outline" size={14} color={colors.accent} style={{ marginRight: 6 }} />
          <Text style={[styles.metricLabel, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs - 1, color: colors.textMuted }]}>
            Budget Used:
          </Text>
          <Text style={[styles.metricValue, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }]}>
            {Math.round(budgetRatio)}%
          </Text>
        </View>

        <View style={[styles.metricChip, { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border }]}>
          <Ionicons name="trending-up-outline" size={14} color={colors.success || '#10B981'} style={{ marginRight: 6 }} />
          <Text style={[styles.metricLabel, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs - 1, color: colors.textMuted }]}>
            Savings Rate:
          </Text>
          <Text style={[styles.metricValue, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }]}>
            {Math.round(savingsRate)}%
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    borderWidth: 1,
    marginBottom: 16,
  },
  headerRow: {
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
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  statusText: {
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  scoreRow: {
    marginVertical: 4,
  },
  scoreTextWrapper: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  scoreNumber: {
    fontWeight: '800',
  },
  scoreMax: {
    marginLeft: 6,
  },
  progressContainer: {
    marginBottom: 14,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  metricChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
  },
  metricLabel: {
    marginRight: 4,
  },
  metricValue: {
    fontWeight: '700',
  },
  onboardingBox: {
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    marginTop: 4,
  },
  onboardingTitle: {
    fontWeight: '600',
    marginBottom: 4,
    textAlign: 'center',
  },
  onboardingText: {
    textAlign: 'center',
    lineHeight: 16,
    marginBottom: 12,
  },
  logBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 10,
  },
  logBtnText: {
    fontWeight: '600',
  },
});

export default FinancialHealthCard;
