import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import Button from '../ui/Button';
import { triggerHaptic } from './ProfileCard';

const DeleteAccountModal = ({ visible, onClose, onDeleteConfirm, loading }) => {
  const { colors, typography, fontSize, borderRadius } = useTheme();
  const [typedKeyword, setTypedKeyword] = useState('');

  const isConfirmed = typedKeyword.trim().toUpperCase() === 'DELETE';

  const handleConfirm = () => {
    if (!isConfirmed) return;
    triggerHaptic('heavy');
    onDeleteConfirm?.();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <View
          style={[
            styles.modalContent,
            {
              backgroundColor: colors.surface,
              borderColor: `${colors.danger || '#EF4444'}60`,
              borderRadius: borderRadius['2xl'] || 24,
            },
          ]}
        >
          {/* Danger Warning Icon */}
          <View style={[styles.iconBox, { backgroundColor: `${colors.danger || '#EF4444'}18` }]}>
            <Ionicons name="warning-outline" size={32} color={colors.danger || '#EF4444'} />
          </View>

          <Text
            style={[
              styles.title,
              {
                fontFamily: typography.h2.fontFamily,
                fontSize: fontSize.xl,
                color: colors.danger || '#EF4444',
              },
            ]}
          >
            Delete Account?
          </Text>

          <Text
            style={[
              styles.description,
              {
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.xs,
                color: colors.textSecondary,
              },
            ]}
          >
            This action is permanent and irreversible. All your transactions, budgets, savings goals, and Fynn AI conversation history will be erased.
          </Text>

          <View style={[styles.inputBox, { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border }]}>
            <Text
              style={[
                styles.inputLabel,
                {
                  fontFamily: typography.caption.fontFamily,
                  fontSize: fontSize.xs - 1,
                  color: colors.textMuted,
                },
              ]}
            >
              Type <Text style={{ color: colors.danger, fontWeight: '700' }}>DELETE</Text> to confirm:
            </Text>

            <TextInput
              value={typedKeyword}
              onChangeText={setTypedKeyword}
              placeholder="DELETE"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="characters"
              style={[
                styles.textInput,
                {
                  color: colors.textPrimary,
                  borderColor: isConfirmed ? colors.danger : colors.border,
                },
              ]}
            />
          </View>

          <View style={styles.actionsRow}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={onClose}
              style={{ flex: 1 }}
            />

            <Button
              title="Delete Forever"
              variant="danger"
              disabled={!isConfirmed || loading}
              loading={loading}
              onPress={handleConfirm}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  modalContent: {
    width: '100%',
    maxWidth: 380,
    padding: 24,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  iconBox: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 20,
  },
  inputBox: {
    width: '100%',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 24,
  },
  inputLabel: {
    marginBottom: 8,
  },
  textInput: {
    height: 46,
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
  },
});

export default DeleteAccountModal;
