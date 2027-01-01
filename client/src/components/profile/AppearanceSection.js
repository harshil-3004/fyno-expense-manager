import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';

const AppearanceSection = ({ user }) => {
  const { colors, typography, fontSize, borderRadius, themeMode, setTheme } = useTheme();
  const dispatch = useDispatch();

  const themeModes = [
    { id: 'dark', label: 'Dark', icon: 'moon-outline' },
    { id: 'light', label: 'Light', icon: 'sunny-outline' },
    { id: 'system', label: 'System', icon: 'phone-portrait-outline' },
  ];

  const handleThemeChange = (mode) => {
    setTheme(mode);
    dispatch(updateProfile({ darkMode: mode }));
    dispatch(showToast({ message: `Theme updated to ${mode.toUpperCase()} mode 🎨`, type: 'success' }));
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
        APPEARANCE
      </Text>

      <View
        style={[
          styles.themePillCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.xl || 16,
          },
        ]}
      >
        <Text style={[styles.cardTitle, { fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }]}>
          App Theme
        </Text>
        <Text style={[styles.cardSubtitle, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: 12 }]}>
          Select your visual theme preference
        </Text>

        <View style={[styles.pillContainer, { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border }]}>
          {themeModes.map((mode) => {
            const isSelected = themeMode === mode.id;
            return (
              <Pressable
                key={mode.id}
                onPress={() => handleThemeChange(mode.id)}
                style={[
                  styles.pillOption,
                  {
                    backgroundColor: isSelected ? colors.accent : 'transparent',
                    borderRadius: borderRadius.lg || 12,
                  },
                ]}
              >
                <Ionicons
                  name={mode.icon}
                  size={16}
                  color={isSelected ? colors.primary || '#FFFFFF' : colors.textSecondary}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={{
                    fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                    fontSize: fontSize.xs,
                    color: isSelected ? colors.primary || '#FFFFFF' : colors.textSecondary,
                  }}
                >
                  {mode.label}
                </Text>
              </Pressable>
            );
          })}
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
  themePillCard: {
    padding: 16,
    borderWidth: 1,
  },
  cardTitle: {
    fontWeight: '600',
  },
  cardSubtitle: {
    marginTop: 2,
  },
  pillContainer: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    borderWidth: 1,
  },
  pillOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
});

export default AppearanceSection;
