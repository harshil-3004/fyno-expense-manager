import React, { useEffect, useRef, useMemo } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { formatCurrency, formatSignedAmount } from '../../utils/formatCurrency';
import { usePrivacyMode } from '../../hooks/usePrivacyMode';

/**
 * MoneyText Component
 *
 * Automatically displays either the formatted currency amount
 * or a masked bullet string depending on global Privacy Mode state.
 *
 * Employs scale & opacity animations during toggles, uses React.memo for efficiency,
 * and includes full accessibility support (screen readers read "Amount hidden").
 */
const MoneyText = ({
  amount,
  currency = 'INR',
  type = null, // 'income' | 'expense' | null
  signed = false,
  style,
  accessibilityLabel,
}) => {
  const { hideAmounts } = usePrivacyMode();

  // Create the visible text representation
  const visibleText = useMemo(() => {
    const num = Number(amount) || 0;
    if (signed && type) {
      return formatSignedAmount(num, type, currency);
    }
    if (signed) {
      const sign = num < 0 ? '-' : num > 0 ? '+' : '';
      return `${sign}${formatCurrency(Math.abs(num), currency)}`;
    }
    return formatCurrency(num, currency);
  }, [amount, currency, type, signed]);

  // Create the masked text representation by replacing digits with bullet points
  const maskedText = useMemo(() => {
    return visibleText.replace(/\d/g, '•');
  }, [visibleText]);

  // Animation value
  const anim = useRef(new Animated.Value(hideAmounts ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(anim, {
      toValue: hideAmounts ? 1 : 0,
      friction: 8,
      tension: 40,
      useNativeDriver: true,
    }).start();
  }, [hideAmounts, anim]);

  const visibleOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0],
  });

  const maskedOpacity = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const visibleScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.95],
  });

  const maskedScale = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1],
  });

  return (
    <View
      accessible={true}
      accessibilityLabel={hideAmounts ? 'Amount hidden' : accessibilityLabel || visibleText}
      style={styles.container}
    >
      {/* Visible Amount Text */}
      <Animated.Text
        numberOfLines={1}
        style={[
          style,
          hideAmounts && styles.absoluteText,
          {
            opacity: visibleOpacity,
            transform: [{ scale: visibleScale }],
          },
        ]}
        pointerEvents={hideAmounts ? 'none' : 'auto'}
      >
        {visibleText}
      </Animated.Text>

      {/* Masked Amount Text */}
      <Animated.Text
        numberOfLines={1}
        style={[
          style,
          !hideAmounts && styles.absoluteText,
          {
            opacity: maskedOpacity,
            transform: [{ scale: maskedScale }],
          },
        ]}
        pointerEvents={hideAmounts ? 'auto' : 'none'}
      >
        {maskedText}
      </Animated.Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  absoluteText: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
});

export default React.memo(MoneyText);
