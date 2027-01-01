import React from 'react';
import { Text } from 'react-native';
import { useTheme } from '../../theme';

/**
 * MoneyPlaceholder Component
 *
 * Standalone placeholder used to render bullets for hidden amounts
 * when a structured MoneyText component is not suitable.
 */
const MoneyPlaceholder = ({ style, count = 6 }) => {
  const { colors, typography } = useTheme();
  return (
    <Text
      accessible={true}
      accessibilityLabel="Amount hidden"
      style={[
        {
          color: colors.textSecondary,
          fontFamily: typography.body.fontFamily,
        },
        style,
      ]}
    >
      {'•'.repeat(count)}
    </Text>
  );
};

export default React.memo(MoneyPlaceholder);
