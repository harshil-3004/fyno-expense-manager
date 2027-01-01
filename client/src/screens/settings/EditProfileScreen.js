import React, { useState } from 'react';
import { View, Text, StyleSheet, Pressable, TextInput, ScrollView, Image, Alert, KeyboardAvoidingView, Platform, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import Button from '../../components/ui/Button';

const AVATARS = ['👤', '🦁', '🐱', '🦊', '🐨', '🐼', '🐻', '🦄', '🚀'];
const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
];

const EditProfileScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  // Form States
  const [editName, setEditName] = useState(user?.name || '');
  const [editAvatar, setEditAvatar] = useState(user?.avatar || '👤');
  const [editMobile, setEditMobile] = useState(user?.mobile || '');
  const [editCurrency, setEditCurrency] = useState(user?.currency || 'INR');
  const [loading, setLoading] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  // Check if changes have been made
  const hasChanges =
    editName.trim() !== (user?.name || '') ||
    editAvatar !== (user?.avatar || '') ||
    editMobile.trim() !== (user?.mobile || '') ||
    editCurrency !== (user?.currency || '');

  // Select profile image from gallery
  const handlePickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert(
          'Permission Required',
          'We need gallery permissions to let you upload a profile photo.'
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.5,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const base64Str = `data:image/jpeg;base64,${result.assets[0].base64}`;
        setEditAvatar(base64Str);
      }
    } catch (e) {
      Alert.alert('Error', 'Something went wrong while picking the image.');
    }
  };

  // Remove current avatar (reset to default silhouette)
  const handleRemoveAvatar = () => {
    setEditAvatar('👤');
  };

  // Save changes
  const handleSaveProfile = () => {
    // Validations
    if (!editName.trim()) {
      dispatch(showToast({ message: 'Name is required', type: 'error' }));
      return;
    }
    if (editName.trim().length < 2 || editName.trim().length > 50) {
      dispatch(showToast({ message: 'Name must be between 2 and 50 characters', type: 'error' }));
      return;
    }
    if (!editMobile.trim()) {
      dispatch(showToast({ message: 'Mobile number is required', type: 'error' }));
      return;
    }

    const cleanedPhone = editMobile.trim().replace(/\D/g, '');
    if (cleanedPhone.length < 8 || cleanedPhone.length > 15) {
      dispatch(showToast({ message: 'Please enter a valid mobile number (8-15 digits)', type: 'error' }));
      return;
    }

    setLoading(true);
    dispatch(
      updateProfile({
        name: editName.trim(),
        avatar: editAvatar,
        mobile: editMobile.trim(),
        currency: editCurrency,
      })
    ).then((result) => {
      setLoading(false);
      if (!result.error) {
        dispatch(showToast({ message: 'Profile updated successfully! ✅', type: 'success' }));
        navigation.goBack();
      } else {
        const errorMsg = result.payload || result.error?.message || 'Failed to update profile';
        dispatch(showToast({ message: errorMsg, type: 'error' }));
      }
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={{ paddingBottom: insets.bottom + spacing['3xl'] }}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="close" size={24} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
            Edit Profile
          </Text>
          <Pressable onPress={handleSaveProfile} disabled={loading || !hasChanges} style={styles.saveHeaderBtn}>
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: (loading || !hasChanges) ? colors.textMuted : colors.accent }}>
              Save
            </Text>
          </Pressable>
        </View>

        <View style={{ padding: spacing.xl }}>
          {/* Avatar selection */}
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.sm }}>
            Profile Picture
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.md, paddingVertical: spacing.xs, marginBottom: spacing.lg }}
          >
            <Pressable
              onPress={handlePickImage}
              style={{
                width: 48,
                height: 48,
                borderRadius: 24,
                justifyContent: 'center',
                alignItems: 'center',
                backgroundColor: editAvatar.startsWith('data:image/') ? `${colors.accent}20` : colors.surfaceElevated,
                borderWidth: 2,
                borderColor: editAvatar.startsWith('data:image/') ? colors.accent : colors.border,
              }}
            >
              <Ionicons name="camera-outline" size={22} color={editAvatar.startsWith('data:image/') ? colors.accent : colors.textSecondary} />
            </Pressable>
            {AVATARS.map((av) => {
              const isSelected = editAvatar === av;
              return (
                <Pressable
                  key={av}
                  onPress={() => setEditAvatar(av)}
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    justifyContent: 'center',
                    alignItems: 'center',
                    backgroundColor: isSelected ? `${colors.accent}20` : colors.surfaceElevated,
                    borderWidth: 2,
                    borderColor: isSelected ? colors.accent : colors.border,
                  }}
                >
                  <Text style={{ fontSize: 24 }}>{av}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Picture Preview & Remove Option */}
          <View style={{ alignItems: 'center', marginBottom: spacing.lg }}>
            <View style={{ position: 'relative' }}>
              <View
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: 48,
                  backgroundColor: `${colors.accent}15`,
                  justifyContent: 'center',
                  alignItems: 'center',
                  borderWidth: 2,
                  borderColor: colors.accent,
                  overflow: 'hidden',
                }}
              >
                {editAvatar.startsWith('http') || editAvatar.startsWith('data:image/') ? (
                  <Image source={{ uri: editAvatar }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Text style={{ fontSize: 44 }}>{editAvatar}</Text>
                )}
              </View>

              {editAvatar !== '👤' && (
                <Pressable
                  onPress={handleRemoveAvatar}
                  style={{
                    position: 'absolute',
                    bottom: -4,
                    right: -4,
                    backgroundColor: colors.danger,
                    width: 28,
                    height: 28,
                    borderRadius: 14,
                    justifyContent: 'center',
                    alignItems: 'center',
                    borderWidth: 2,
                    borderColor: colors.background,
                  }}
                >
                  <Ionicons name="trash-outline" size={14} color="#FFFFFF" />
                </Pressable>
              )}
            </View>
            {editAvatar !== '👤' && (
              <Pressable onPress={handleRemoveAvatar} style={{ marginTop: spacing.sm }}>
                <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.xs, color: colors.danger }}>
                  Remove profile photo
                </Text>
              </Pressable>
            )}
          </View>

          {/* Name Input */}
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.xs }}>
            Full Name
          </Text>
          <TextInput
            value={editName}
            onChangeText={setEditName}
            placeholder="Full Name"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.textInput,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                color: colors.textPrimary,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.md,
                marginBottom: spacing.md,
                borderWidth: 1.5,
              },
            ]}
          />

          {/* Email (Read only) */}
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm, color: colors.textMuted, marginBottom: spacing.xs }}>
            Email Address (Cannot be updated)
          </Text>
          <View
            style={[
              styles.disabledInput,
              {
                backgroundColor: colors.borderLight,
                borderColor: colors.border,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: spacing.md,
                borderWidth: 1.5,
              },
            ]}
          >
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.md, color: colors.textMuted }}>
              {user?.email}
            </Text>
            <Ionicons name="lock-closed" size={16} color={colors.textMuted} />
          </View>

          {/* Mobile Phone (Editable) */}
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.xs }}>
            Mobile Number
          </Text>
          <TextInput
            value={editMobile}
            onChangeText={setEditMobile}
            placeholder="Enter mobile number"
            placeholderTextColor={colors.textMuted}
            keyboardType="phone-pad"
            style={[
              styles.textInput,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                color: colors.textPrimary,
                borderRadius: borderRadius.lg,
                padding: spacing.md,
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.md,
                marginBottom: spacing.md,
                borderWidth: 1.5,
              },
            ]}
          />

          {/* Preferred Currency Selector */}
          <Text style={{ fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.xs }}>
            Preferred Currency
          </Text>
          <Pressable
            onPress={() => setShowCurrencyModal(true)}
            style={{
              backgroundColor: colors.surfaceElevated,
              borderColor: colors.border,
              borderRadius: borderRadius.lg,
              padding: spacing.md,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: spacing.xl,
              borderWidth: 1.5,
            }}
          >
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
              {editCurrency} - {CURRENCIES.find((c) => c.code === editCurrency)?.name || editCurrency}
            </Text>
            <Ionicons name="chevron-down" size={18} color={colors.textMuted} />
          </Pressable>

          {/* Change Password Navigation Row */}
          <Pressable
            onPress={() => navigation.navigate('Security')}
            style={({ pressed }) => [
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: borderRadius.lg,
                borderWidth: 1.5,
                padding: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: spacing.xl,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: 10,
                  backgroundColor: `${colors.accent}15`,
                  justifyContent: 'center',
                  alignItems: 'center',
                  marginRight: spacing.md,
                }}
              >
                <Ionicons name="lock-closed" size={20} color={colors.accent} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                  🔒 Change Password
                </Text>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 }}>
                  Update or reset your account password.
                </Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </Pressable>

          {/* Action Buttons */}
          <View style={{ flexDirection: 'row', gap: spacing.md }}>
            <Button
              title="Cancel"
              variant="secondary"
              onPress={() => navigation.goBack()}
              style={{ flex: 1 }}
            />
            <Button
              title="Save Changes"
              variant="accent"
              loading={loading}
              disabled={loading || !hasChanges}
              onPress={handleSaveProfile}
              style={{ flex: 1 }}
            />
          </View>
        </View>
      </ScrollView>

      {/* Currency Modal Dropdown */}
      <Modal
        visible={showCurrencyModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setShowCurrencyModal(false)}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderTopLeftRadius: borderRadius['2xl'], borderTopRightRadius: borderRadius['2xl'], paddingBottom: insets.bottom + spacing['2xl'] }]}>
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg }}>
                Select Currency
              </Text>
              <Pressable onPress={() => setShowCurrencyModal(false)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={{ maxHeight: 350, paddingHorizontal: spacing.xl }}>
              {CURRENCIES.map((c) => {
                const isSelected = editCurrency === c.code;
                return (
                  <Pressable
                    key={c.code}
                    onPress={() => {
                      setEditCurrency(c.code);
                      setShowCurrencyModal(false);
                    }}
                    style={[styles.optionItem, { borderBottomColor: colors.border }]}
                  >
                    <Text
                      style={{
                        fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily,
                        fontSize: fontSize.md,
                        color: isSelected ? colors.accent : colors.textPrimary,
                      }}
                    >
                      {c.symbol} {c.code} - {c.name}
                    </Text>
                    {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  saveHeaderBtn: { paddingHorizontal: 8, paddingVertical: 4 },
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  textInput: {},
  disabledInput: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
  },
  closeBtn: {
    padding: 4,
  },
  optionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 0.5,
  },
});

export default EditProfileScreen;
