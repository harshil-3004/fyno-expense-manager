import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import TransactionCard from '../transactions/TransactionCard';
import { TransactionSkeleton } from '../ui/LoadingSkeleton';

const RecentActivity = ({ transactions, currency, loading, onPress, onSeeAll, onAddTransaction }) => {
  const { colors, spacing, typography, fontSize, borderRadius, getShadow } = useTheme();

  return (
    <View style={{ marginTop: spacing.xl }}>
      {/* Section header */}
      <View style={[styles.header, { paddingHorizontal: spacing.xl, marginBottom: spacing.md }]}>
        <Text
          style={{
            fontFamily: typography.h4.fontFamily,
            fontSize: fontSize.lg,
            color: colors.textPrimary,
          }}
        >
          Recent Transactions
        </Text>
        {onSeeAll && transactions.length > 0 && (
          <Pressable onPress={onSeeAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text
              style={{
                fontFamily: typography.captionMedium.fontFamily,
                fontSize: fontSize.sm,
                color: colors.accent,
              }}
            >
              See All
            </Text>
          </Pressable>
        )}
      </View>

      {loading ? (
        <View style={{ paddingHorizontal: spacing.xl }}>
          {[1, 2, 3].map((i) => <TransactionSkeleton key={i} />)}
        </View>
      ) : transactions.length === 0 ? (
        /* Delightful empty state */
        <View
          style={[
            styles.emptyState,
            {
              marginHorizontal: spacing.xl,
              padding: spacing['2xl'],
              backgroundColor: colors.surface,
              borderRadius: borderRadius.card,
              ...getShadow(1),
            },
          ]}
        >
          <View
            style={[
              styles.emptyIconContainer,
              {
                backgroundColor: colors.surfaceVariant,
                borderRadius: borderRadius.pill,
              },
            ]}
          >
            <Text style={{ fontSize: 36 }}>💸</Text>
          </View>
          <Text
            style={{
              fontFamily: typography.h3.fontFamily,
              fontSize: fontSize.lg,
              color: colors.textPrimary,
              textAlign: 'center',
              marginTop: spacing.base,
            }}
          >
            Let's record your first expense!
          </Text>
          <Text
            style={{
              fontFamily: typography.body.fontFamily,
              fontSize: fontSize.sm,
              color: colors.textSecondary,
              textAlign: 'center',
              marginTop: spacing.sm,
              lineHeight: 20,
            }}
          >
            Your recent transactions will show up here.{'\n'}Start by adding one!
          </Text>
          {onAddTransaction && (
            <Pressable
              onPress={onAddTransaction}
              style={({ pressed }) => [
                styles.emptyButton,
                {
                  backgroundColor: colors.accent,
                  borderRadius: borderRadius.button,
                  marginTop: spacing.lg,
                  transform: [{ scale: pressed ? 0.96 : 1 }],
                },
              ]}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text
                style={{
                  fontFamily: typography.button.fontFamily,
                  fontSize: fontSize.md,
                  color: '#FFFFFF',
                  marginLeft: 6,
                }}
              >
                Add Transaction
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        transactions.map((item) => (
          <TransactionCard
            key={item._id}
            transaction={item}
            currency={currency}
            onPress={onPress}
          />
        ))
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
  },
  emptyIconContainer: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
});

export default RecentActivity;

