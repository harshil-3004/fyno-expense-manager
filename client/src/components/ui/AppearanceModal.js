import React from 'react';
import { View, Text, Modal, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import Button from './Button';

/**
 * AppearanceModal — Modern popup modal for theme selection directly on screen.
 *
 * @param {Object} props
 * @param {boolean} props.visible - Whether the modal is shown
 * @param {Function} props.onClose - Called to close the modal
 */
const AppearanceModal = ({ visible = false, onClose }) => {
  const { colors, spacing, typography, fontSize, borderRadius, themeMode, setTheme, isDark } = useTheme();
  const dispatch = useDispatch();

  const themeOptions = [
    {
      id: 'dark',
      label: 'Dark Mode',
      desc: 'Sleek OLED dark theme for low light',
      icon: 'moon-outline',
      selectedIcon: 'moon',
    },
    {
      id: 'light',
      label: 'Light Mode',
      desc: 'Clean & vibrant high contrast theme',
      icon: 'sunny-outline',
      selectedIcon: 'sunny',
    },
    {
      id: 'system',
      label: 'System Default',
      desc: 'Automatically match device system theme',
      icon: 'phone-portrait-outline',
      selectedIcon: 'phone-portrait',
    },
  ];

  const handleSelectTheme = (mode) => {
    setTheme(mode);
    dispatch(updateProfile({ darkMode: mode }));
    dispatch(showToast({ message: `Theme changed to ${mode.toUpperCase()} 🎨`, type: 'success' }));
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View
          style={[
            styles.container,
            {
              backgroundColor: colors.surface,
              borderRadius: borderRadius['2xl'] || 24,
              borderColor: isDark ? colors.border : 'transparent',
              borderWidth: 1,
            },
          ]}
        >
          {/* Top Decorative Bar */}
          <View
            style={[
              styles.topBar,
              {
                backgroundColor: colors.accent,
                borderTopLeftRadius: borderRadius['2xl'] || 24,
                borderTopRightRadius: borderRadius['2xl'] || 24,
              },
            ]}
          />

          {/* Modal Header */}
          <View style={[styles.header, { paddingHorizontal: spacing.xl, paddingTop: spacing.xl, paddingBottom: spacing.sm }]}>
            <View style={styles.headerTitleRow}>
              <View
                style={[
                  styles.iconContainer,
                  {
                    backgroundColor: `${colors.accent}18`,
                    borderColor: `${colors.accent}40`,
                  },
                ]}
              >
                <Ionicons name="color-palette-outline" size={22} color={colors.accent} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text
                  style={[
                    styles.title,
                    {
                      fontFamily: typography.h3.fontFamily,
                      fontSize: fontSize.xl,
                      color: colors.textPrimary,
                    },
                  ]}
                >
                  Appearance
                </Text>
                <Text
                  style={[
                    styles.subtitle,
                    {
                      fontFamily: typography.caption.fontFamily,
                      fontSize: fontSize.xs,
                      color: colors.textMuted,
                    },
                  ]}
                >
                  Select your visual theme preference
                </Text>
              </View>
              <Pressable
                onPress={onClose}
                hitSlop={8}
                style={({ pressed }) => [styles.closeBtn, { backgroundColor: colors.surfaceElevated || colors.background, opacity: pressed ? 0.7 : 1 }]}
              >
                <Ionicons name="close" size={18} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          {/* Theme Selection List */}
          <View style={[styles.optionsList, { paddingHorizontal: spacing.xl, paddingVertical: spacing.md }]}>
            {themeOptions.map((opt) => {
              const isSelected = themeMode === opt.id;
              return (
                <Pressable
                  key={opt.id}
                  onPress={() => handleSelectTheme(opt.id)}
                  style={({ pressed }) => [
                    styles.optionCard,
                    {
                      backgroundColor: isSelected
                        ? `${colors.accent}12`
                        : colors.surfaceElevated || colors.background,
                      borderColor: isSelected ? colors.accent : colors.border,
                      borderRadius: borderRadius.xl || 16,
                      opacity: pressed ? 0.85 : 1,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.optIconWrap,
                      {
                        backgroundColor: isSelected ? colors.accent : 'transparent',
                        borderColor: isSelected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={isSelected ? opt.selectedIcon : opt.icon}
                      size={18}
                      color={isSelected ? '#FFFFFF' : colors.textSecondary}
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text
                      style={[
                        styles.optLabel,
                        {
                          fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.bodyMedium.fontFamily,
                          fontSize: fontSize.sm,
                          color: isSelected ? colors.textPrimary : colors.textSecondary,
                        },
                      ]}
                    >
                      {opt.label}
                    </Text>
                    <Text
                      style={[
                        styles.optDesc,
                        {
                          fontFamily: typography.caption.fontFamily,
                          fontSize: fontSize.xs,
                          color: colors.textMuted,
                        },
                      ]}
                    >
                      {opt.desc}
                    </Text>
                  </View>
                  {isSelected && (
                    <View style={[styles.checkBadge, { backgroundColor: colors.accent }]}>
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>

          {/* Action Footer */}
          <View style={[styles.footer, { paddingHorizontal: spacing.xl, paddingBottom: spacing.xl, paddingTop: spacing.xs }]}>
            <Button title="Done" onPress={onClose} variant="primary" />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  container: {
    width: '100%',
    maxWidth: 400,
    overflow: 'hidden',
  },
  topBar: {
    height: 4,
    width: '100%',
  },
  header: {},
  headerTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontWeight: '700',
  },
  subtitle: {
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionsList: {
    gap: 10,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
  },
  optIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optLabel: {
    fontWeight: '600',
  },
  optDesc: {
    marginTop: 2,
  },
  checkBadge: {
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {},
});

export default AppearanceModal;
