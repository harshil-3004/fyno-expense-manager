import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import Card from '../ui/Card';
import MoneyText from '../ui/MoneyText';
import PrivacyToggleButton from '../ui/PrivacyToggleButton';

const BalanceCard = ({
  balance,
  income,
  expenses,
  savings,
  currency = 'INR',
  monthlyIncome = 0,
  monthlyExpenses = 0,
}) => {
  const { colors, spacing, typography, fontSize, borderRadius, isDark, getShadow } = useTheme();

  // Card surface styling responsive to active theme
  const cardBg = isDark ? colors.surfaceElevated : colors.surface;
  const textColor = isDark ? '#FFFFFF' : colors.textPrimary;
  const subtextColor = isDark ? 'rgba(255, 255, 255, 0.65)' : colors.textSecondary;
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.10)' : colors.divider;
  const incomeColor = isDark ? colors.incomeAccent : colors.income;
  const spentColor = isDark ? colors.expenseAccent : colors.expense;
  const savedColor = isDark ? colors.savingsAccent : '#D97706'; // Accessible dark amber/gold in light mode

  // Monthly change percentage
  const monthlyChange = useMemo(() => {
    if (!monthlyIncome && !monthlyExpenses) return null;
    const lastBalance = monthlyIncome - monthlyExpenses;
    if (balance === 0) return null;
    const pct = ((lastBalance) / (Math.abs(balance) || 1)) * 100;
    return {
      value: Math.abs(pct).toFixed(1),
      isPositive: lastBalance >= 0,
    };
  }, [monthlyIncome, monthlyExpenses, balance]);

  return (
    <Card
      style={{
        marginHorizontal: spacing.xl,
        marginTop: spacing.md,
        backgroundColor: cardBg,
        borderRadius: borderRadius['2xl'],
        paddingHorizontal: spacing.lg,
        paddingVertical: 14,
        borderWidth: isDark ? 0 : 1,
        borderColor: colors.border,
        ...getShadow(2), // Softer shadow (Level 2 instead of 3)
      }}
    >
      {/* Header row: Label + Privacy toggle */}
      <View style={styles.headerRow}>
        <Text
          style={{
            fontFamily: typography.label.fontFamily,
            fontSize: fontSize.xs,
            color: subtextColor,
            textTransform: 'uppercase',
            letterSpacing: 1.2,
          }}
        >
          Available Balance
        </Text>
        <PrivacyToggleButton darkBg={isDark} />
      </View>

      {/* Hero balance amount */}
      <View style={styles.balanceContainer}>
        <View style={styles.balanceRow}>
          <MoneyText
            amount={balance}
            currency={currency}
            style={{
              fontFamily: typography.displayLarge.fontFamily,
              fontSize: 38, // Reduced balance font size by ~15% (from 52px to 38px)
              color: textColor,
              letterSpacing: -0.5,
            }}
          />
          {/* Monthly change chip */}
          {monthlyChange && (
            <View
              style={[
                styles.changeChip,
                {
                  backgroundColor: monthlyChange.isPositive
                    ? 'rgba(16, 185, 129, 0.2)'
                    : 'rgba(244, 63, 94, 0.2)',
                  borderRadius: borderRadius.pill,
                },
              ]}
            >
              <Text
                style={{
                  fontFamily: typography.captionMedium.fontFamily,
                  fontSize: fontSize.xs,
                  color: monthlyChange.isPositive ? '#6EE7B7' : '#FDA4AF',
                }}
              >
                {monthlyChange.isPositive ? '↑' : '↓'} {monthlyChange.value}%
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Divider with tightened vertical margins */}
      <View style={[styles.divider, { backgroundColor: dividerColor, marginVertical: 12 }]} />

      {/* Bottom stats row: Income / Spent / Saved */}
      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <View style={[styles.statDot, { backgroundColor: incomeColor }]} />
            <Text style={[styles.statLabel, { color: subtextColor, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
              Income
            </Text>
          </View>
          <MoneyText
            amount={income}
            currency={currency}
            style={{
              color: incomeColor,
              fontFamily: typography.bodySemiBold.fontFamily,
              fontSize: fontSize.base,
            }}
          />
        </View>
        <View style={[styles.statDivider, { backgroundColor: dividerColor }]} />
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <View style={[styles.statDot, { backgroundColor: spentColor }]} />
            <Text style={[styles.statLabel, { color: subtextColor, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
              Spent
            </Text>
          </View>
          <MoneyText
            amount={expenses}
            currency={currency}
            style={{
              color: spentColor,
              fontFamily: typography.bodySemiBold.fontFamily,
              fontSize: fontSize.base,
            }}
          />
        </View>
        <View style={[styles.statDivider, { backgroundColor: dividerColor }]} />
        <View style={styles.stat}>
          <View style={styles.statLabelRow}>
            <View style={[styles.statDot, { backgroundColor: savedColor }]} />
            <Text style={[styles.statLabel, { color: subtextColor, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
              Saved
            </Text>
          </View>
          <MoneyText
            amount={savings}
            currency={currency}
            style={{
              color: savedColor,
              fontFamily: typography.bodySemiBold.fontFamily,
              fontSize: fontSize.base,
            }}
          />
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceContainer: {
    marginTop: 4,
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  changeChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    alignSelf: 'center',
  },
  divider: {
    height: 1,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 2,
  },
  statDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statLabel: {},
  statDivider: {
    width: 1,
    height: 28,
  },
});

export default BalanceCard;

