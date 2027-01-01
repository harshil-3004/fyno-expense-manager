import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import Card from '../ui/Card';
import MoneyText from '../ui/MoneyText';

const PlanSummaryCard = ({
  activeGoals = 0,
  nearLimitBudgets = 0,
  monthlyIncome = 0,
  monthlyExpenses = 0,
  monthlySavings = 0,
  currency = 'INR',
}) => {
  const { colors, spacing, typography, fontSize, borderRadius, getShadow } = useTheme();
  const navigation = useNavigation();

  const handleNavigate = () => {
    navigation.navigate('Insights', { tab: 'plan' });
  };

  const currentMonth = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });

  return (
    <Card
      style={{
        marginHorizontal: spacing.xl,
        marginTop: spacing.base,
        padding: spacing.lg,
        borderRadius: borderRadius.card,
        ...getShadow(1),
      }}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text
          style={{
            fontFamily: typography.h4.fontFamily,
            fontSize: fontSize.lg,
            color: colors.textPrimary,
          }}
        >
          This Month
        </Text>
        <Text
          style={{
            fontFamily: typography.caption.fontFamily,
            fontSize: fontSize.xs,
            color: colors.textMuted,
          }}
        >
          {currentMonth}
        </Text>
      </View>

      {/* Monthly metrics row */}
      <View style={[styles.metricsRow, { marginTop: spacing.base }]}>
        {/* Income */}
        <View style={styles.metricItem}>
          <View style={styles.metricLabelRow}>
            <View style={[styles.dot, { backgroundColor: colors.incomeAccent }]} />
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
              Income
            </Text>
          </View>
          <MoneyText
            amount={monthlyIncome}
            currency={currency}
            style={{
              fontFamily: typography.bodySemiBold.fontFamily,
              fontSize: fontSize.md,
              color: colors.textPrimary,
            }}
          />
        </View>

        {/* Expenses */}
        <View style={styles.metricItem}>
          <View style={styles.metricLabelRow}>
            <View style={[styles.dot, { backgroundColor: colors.expenseAccent }]} />
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
              Expenses
            </Text>
          </View>
          <MoneyText
            amount={monthlyExpenses}
            currency={currency}
            style={{
              fontFamily: typography.bodySemiBold.fontFamily,
              fontSize: fontSize.md,
              color: colors.textPrimary,
            }}
          />
        </View>

        {/* Savings */}
        <View style={styles.metricItem}>
          <View style={styles.metricLabelRow}>
            <View style={[styles.dot, { backgroundColor: colors.savingsAccent }]} />
            <Text style={[styles.metricLabel, { color: colors.textSecondary, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
              Savings
            </Text>
          </View>
          <MoneyText
            amount={monthlySavings}
            currency={currency}
            style={{
              fontFamily: typography.bodySemiBold.fontFamily,
              fontSize: fontSize.md,
              color: monthlySavings >= 0 ? colors.incomeAccent : colors.expenseAccent,
            }}
          />
        </View>
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: colors.divider, marginVertical: spacing.md }]} />

      {/* Goals & Budgets badges */}
      <Pressable onPress={handleNavigate} style={styles.badgesRow}>
        <View style={[styles.badge, { backgroundColor: colors.goalAccentLight, borderRadius: borderRadius.sm }]}>
          <Ionicons name="flag-outline" size={14} color={colors.goalAccent} />
          <Text
            style={{
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: colors.goalAccent,
              marginLeft: 5,
            }}
          >
            {activeGoals} Active Goal{activeGoals !== 1 ? 's' : ''}
          </Text>
        </View>

        <View
          style={[
            styles.badge,
            {
              backgroundColor: nearLimitBudgets > 0 ? colors.errorLight : colors.surfaceVariant,
              borderRadius: borderRadius.sm,
            },
          ]}
        >
          <Ionicons
            name="pie-chart-outline"
            size={14}
            color={nearLimitBudgets > 0 ? colors.error : colors.textSecondary}
          />
          <Text
            style={{
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: nearLimitBudgets > 0 ? colors.error : colors.textSecondary,
              marginLeft: 5,
            }}
          >
            {nearLimitBudgets} Near Limit
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={16} color={colors.textMuted} />
      </Pressable>
    </Card>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricItem: {
    flex: 1,
    alignItems: 'center',
  },
  metricLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metricLabel: {},
  divider: {
    height: 1,
  },
  badgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
});

export default PlanSummaryCard;

