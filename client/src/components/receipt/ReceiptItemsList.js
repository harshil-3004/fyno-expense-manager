import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

const ReceiptItemsList = ({ items, currencySymbol = '₹' }) => {
  const { colors, spacing, typography, borderRadius } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const animation = useRef(new Animated.Value(0)).current;

  if (!items || items.length === 0) return null;

  const toggleExpand = () => {
    setExpanded(!expanded);
    Animated.timing(animation, {
      toValue: expanded ? 0 : 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  };

  const arrowRotation = animation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '180deg'],
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.surface, borderRadius: borderRadius.lg, borderColor: colors.border }]}>
      <Pressable onPress={toggleExpand} style={[styles.header, { padding: spacing.base }]}>
        <View style={styles.headerLeft}>
          <Ionicons name="receipt-outline" size={20} color={colors.textSecondary} style={{ marginRight: spacing.sm }} />
          <Text style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily }]}>
            Purchased Items ({items.length})
          </Text>
        </View>
        <Animated.View style={{ transform: [{ rotate: arrowRotation }] }}>
          <Ionicons name="chevron-down" size={20} color={colors.textSecondary} />
        </Animated.View>
      </Pressable>

      {expanded && (
        <View style={[styles.listContent, { borderTopWidth: 1, borderTopColor: colors.border, padding: spacing.base }]}>
          {items.map((item, idx) => (
            <View
              key={idx}
              style={[
                styles.itemRow,
                {
                  paddingVertical: spacing.sm,
                  borderBottomWidth: idx < items.length - 1 ? 0.5 : 0,
                  borderBottomColor: colors.borderLight,
                },
              ]}
            >
              <View style={styles.itemInfo}>
                <Text style={[styles.itemName, { color: colors.textPrimary, fontFamily: typography.bodyMedium.fontFamily }]}>
                  {item.name}
                </Text>
                {item.quantity > 1 && (
                  <Text style={[styles.itemQty, { color: colors.textMuted, fontFamily: typography.body.fontFamily }]}>
                    Qty: {item.quantity} × {currencySymbol}{parseFloat(item.unitPrice || 0).toFixed(2)}
                  </Text>
                )}
              </View>
              <Text style={[styles.itemPrice, { color: colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily }]}>
                {currencySymbol}{parseFloat(item.totalPrice || item.unitPrice * item.quantity || 0).toFixed(2)}
              </Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1.5,
    marginVertical: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 15,
  },
  listContent: {
    width: '100%',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
    paddingRight: 10,
  },
  itemName: {
    fontSize: 14,
  },
  itemQty: {
    fontSize: 12,
    marginTop: 2,
  },
  itemPrice: {
    fontSize: 14,
  },
});

export default ReceiptItemsList;
