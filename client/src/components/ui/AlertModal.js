import React from 'react';
import { View, Text, Modal, StyleSheet } from 'react-native';
import { useTheme } from '../../theme';
import Button from './Button';

/**
 * Fyno-Themed Alert Modal
 * Premium dialog with custom icons/emojis, clean typography,
 * and a single action button.
 */
const AlertModal = ({ visible, title, message, icon = '⚙️', buttonText = 'Dismiss', onClose, onConfirm, cancelButtonText = 'Cancel' }) => {
  const { colors, borderRadius, spacing, typography, fontSize } = useTheme();

  const handleAction = () => {
    if (onConfirm) {
      onConfirm();
    } else if (onClose) {
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.overlay || 'rgba(15, 23, 42, 0.4)' }]}>
        <View
          style={[
            styles.modal,
            {
              backgroundColor: colors.surface || '#FFFFFF',
              borderRadius: borderRadius['2xl'] || 24,
              padding: spacing['2xl'] || 24,
              marginHorizontal: spacing['2xl'] || 24,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.1,
              shadowRadius: 24,
              elevation: 10,
            },
          ]}
        >
          {icon && <Text style={styles.icon}>{icon}</Text>}
          
          <Text
            style={[
              styles.title,
              {
                color: colors.textPrimary || '#0F172A',
                fontFamily: typography.h3.fontFamily,
                fontSize: fontSize.xl || 20,
                marginTop: icon ? spacing.sm : 0,
              },
            ]}
          >
            {title}
          </Text>
          
          <Text
            style={[
              styles.message,
              {
                color: colors.textSecondary || '#64748B',
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.md || 14,
                marginTop: spacing.md || 16,
                lineHeight: 22,
              },
            ]}
          >
            {message}
          </Text>
          
          <View style={[styles.actions, { marginTop: spacing.xl || 24 }]}>
            {onConfirm && (
              <View style={{ flex: 1, marginRight: spacing.sm || 8 }}>
                <Button
                  title={cancelButtonText}
                  onPress={onClose}
                  variant="secondary"
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Button
                title={buttonText}
                onPress={handleAction}
                variant={onConfirm ? 'danger' : 'primary'}
              />
            </View>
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
  },
  modal: {
    width: '85%',
    maxWidth: 320,
    alignItems: 'center',
  },
  icon: {
    fontSize: 48,
    textAlign: 'center',
  },
  title: {
    textAlign: 'center',
    fontWeight: '700',
  },
  message: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    width: '100%',
  },
});

export default AlertModal;
