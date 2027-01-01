import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import BottomSheet from '../ui/BottomSheet';

let Haptics = null;
try {
  Haptics = require('expo-haptics');
} catch (e) {
  // Safe fallback
}

const QuickActions = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius, animations } = useTheme();
  const [sheetVisible, setSheetVisible] = useState(false);

  // Data-driven actions configurations
  const actions = [
    { id: 'add', label: 'Add', icon: 'add-outline', type: 'sheet' },
    { id: 'scan', label: 'Scan', icon: 'scan-outline', type: 'route', route: 'ReceiptScanner' },
    { id: 'export', label: 'Export', icon: 'download-outline', type: 'route', route: 'ExportScreen' },
    { id: 'fynn', label: 'Fynn', icon: 'sparkles-outline', type: 'route', route: 'FynnChat' },
  ];

  const triggerHaptic = () => {
    if (Haptics && Haptics.impactAsync) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const handleActionPress = (action) => {
    triggerHaptic();
    if (action.type === 'sheet') {
      setSheetVisible(true);
    } else if (action.type === 'route') {
      navigation.navigate(action.route);
    }
  };

  const handleSelectAddType = (type) => {
    triggerHaptic();
    setSheetVisible(false);
    navigation.navigate('AddTransaction', { type });
  };

  return (
    <View style={[styles.container, { paddingHorizontal: spacing.xl, marginTop: spacing.base }]}>
      <View style={styles.row}>
        {actions.map((action) => {
          const isFynn = action.id === 'fynn';
          return (
            <Pressable
              key={action.id}
              onPress={() => handleActionPress(action)}
              style={({ pressed }) => [
                styles.actionItem,
                {
                  transform: [{ scale: pressed ? (animations?.scale?.chip || 0.94) : 1 }],
                },
              ]}
            >
              <View
                style={[
                  styles.iconCircle,
                  {
                    backgroundColor: isFynn ? colors.aiAccent : colors.surfaceVariant,
                    borderRadius: borderRadius.pill,
                  },
                ]}
              >
                <Ionicons
                  name={action.icon}
                  size={22}
                  color={isFynn ? '#FFFFFF' : colors.textPrimary}
                />
              </View>
              <Text
                style={{
                  fontFamily: typography.caption.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.textSecondary,
                  marginTop: spacing.xs,
                  textAlign: 'center',
                }}
                numberOfLines={1}
              >
                {action.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Slide-up bottom sheet for adding transactions */}
      <BottomSheet
        visible={sheetVisible}
        onClose={() => setSheetVisible(false)}
        title="Add Transaction"
      >
        <View style={[styles.sheetContent, { gap: spacing.md }]}>
          {/* Add Expense option */}
          <Pressable
            onPress={() => handleSelectAddType('expense')}
            style={({ pressed }) => [
              styles.sheetOption,
              {
                backgroundColor: colors.surfaceVariant,
                borderRadius: borderRadius.lg,
                padding: spacing.base,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View style={[styles.optionIconContainer, { backgroundColor: `${colors.expenseAccent}15` }]}>
              <Ionicons name="arrow-down-outline" size={22} color={colors.expenseAccent} />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={{ fontFamily: typography.title.fontFamily, fontSize: fontSize.base, color: colors.textPrimary }}>
                Add Expense
              </Text>
              <Text style={{ fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 }}>
                Record spent money, bills, or subscription charges
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          {/* Add Income option */}
          <Pressable
            onPress={() => handleSelectAddType('income')}
            style={({ pressed }) => [
              styles.sheetOption,
              {
                backgroundColor: colors.surfaceVariant,
                borderRadius: borderRadius.lg,
                padding: spacing.base,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View style={[styles.optionIconContainer, { backgroundColor: `${colors.incomeAccent}15` }]}>
              <Ionicons name="arrow-up-outline" size={22} color={colors.incomeAccent} />
            </View>
            <View style={styles.optionTextContainer}>
              <Text style={{ fontFamily: typography.title.fontFamily, fontSize: fontSize.base, color: colors.textPrimary }}>
                Add Income
              </Text>
              <Text style={{ fontFamily: typography.bodySmall.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 }}>
                Log salary, transfers, dividends, or other earnings
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>
        </View>
      </BottomSheet>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  actionItem: {
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    width: 52,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sheetContent: {
    paddingVertical: 8,
  },
  sheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionIconContainer: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 14,
  },
  optionTextContainer: {
    flex: 1,
  },
});

export default QuickActions;
