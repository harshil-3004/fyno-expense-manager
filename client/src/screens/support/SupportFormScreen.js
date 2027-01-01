import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { showToast } from '../../redux/slices/uiSlice';
import api from '../../services/api';
import Button from '../../components/ui/Button';

const SupportFormScreen = ({ route, navigation }) => {
  const { category = 'General Feedback' } = route.params || {};
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [attachmentPlaceholder, setAttachmentPlaceholder] = useState(false);

  const handleSubmit = async () => {
    if (!subject.trim()) {
      dispatch(showToast({ message: 'Please enter a subject', type: 'error' }));
      return;
    }
    if (!description.trim()) {
      dispatch(showToast({ message: 'Please describe your request', type: 'error' }));
      return;
    }

    try {
      setSubmitting(true);
      const res = await api.post('/support/tickets', {
        category,
        subject: subject.trim(),
        description: description.trim(),
      });

      dispatch(
        showToast({
          message: `Request ${res.data?.ticket?.ticketId || ''} submitted successfully!`,
          type: 'success',
        })
      );

      if (res.data?.ticket?._id) {
        navigation.replace('SupportTicketDetail', { ticketId: res.data.ticket._id });
      } else {
        navigation.navigate('SupportInbox');
      }
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to submit request';
      dispatch(showToast({ message: msg, type: 'error' }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + spacing.base,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="close" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text
          style={[
            styles.headerTitle,
            {
              fontFamily: typography.h3.fontFamily,
              fontSize: fontSize.lg,
              color: colors.textPrimary,
            },
          ]}
        >
          New Support Ticket
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
          paddingBottom: spacing['4xl'],
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Category Pill Badge */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>CATEGORY</Text>
          <View
            style={[
              styles.categoryBadge,
              {
                backgroundColor: colors.surface,
                borderColor: colors.accent,
                borderRadius: borderRadius.lg || 12,
              },
            ]}
          >
            <Ionicons name="pricetag-outline" size={16} color={colors.accent} />
            <Text
              style={[
                styles.categoryText,
                {
                  fontFamily: typography.bodyMedium?.fontFamily || typography.body.fontFamily,
                  fontSize: fontSize.sm,
                  color: colors.textPrimary,
                },
              ]}
            >
              {category}
            </Text>
          </View>
        </View>

        {/* Subject Input */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>SUBJECT</Text>
          <TextInput
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textPrimary,
                borderRadius: borderRadius.lg || 12,
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.md,
              },
            ]}
            placeholder="Brief summary of your issue..."
            placeholderTextColor={colors.textMuted}
            value={subject}
            onChangeText={setSubject}
            maxLength={150}
          />
        </View>

        {/* Description Input */}
        <View style={styles.fieldGroup}>
          <Text style={[styles.fieldLabel, { color: colors.textMuted }]}>DESCRIPTION</Text>
          <TextInput
            style={[
              styles.input,
              styles.textArea,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textPrimary,
                borderRadius: borderRadius.lg || 12,
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.md,
              },
            ]}
            placeholder="Provide clear details about what happened or what you need..."
            placeholderTextColor={colors.textMuted}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            value={description}
            onChangeText={setDescription}
          />
        </View>

        {/* Screenshot Attachment Placeholder */}
        <Pressable
          onPress={() => {
            setAttachmentPlaceholder(true);
            dispatch(
              showToast({
                message: 'Image attachment is enabled for upcoming media release',
                type: 'info',
              })
            );
          }}
          style={[
            styles.attachmentBox,
            {
              backgroundColor: colors.surface,
              borderColor: attachmentPlaceholder ? colors.accent : colors.border,
              borderRadius: borderRadius.lg || 12,
            },
          ]}
        >
          <Ionicons
            name={attachmentPlaceholder ? 'checkmark-circle' : 'attach-outline'}
            size={20}
            color={attachmentPlaceholder ? colors.accent : colors.textMuted}
          />
          <Text
            style={[
              styles.attachmentText,
              {
                fontFamily: typography.caption.fontFamily,
                fontSize: fontSize.xs,
                color: attachmentPlaceholder ? colors.accent : colors.textMuted,
              },
            ]}
          >
            {attachmentPlaceholder
              ? 'Screenshot ready for upload'
              : 'Attach Screenshot (Optional)'}
          </Text>
        </Pressable>

        {/* Informational Note */}
        <View
          style={[
            styles.noteBox,
            {
              backgroundColor: isDarkColor(colors.background)
                ? 'rgba(99, 102, 241, 0.1)'
                : 'rgba(99, 102, 241, 0.06)',
              borderColor: 'rgba(99, 102, 241, 0.2)',
              borderRadius: borderRadius.lg || 12,
            },
          ]}
        >
          <Ionicons name="information-circle-outline" size={18} color={colors.accent} />
          <Text
            style={[
              styles.noteText,
              {
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.xs,
                color: colors.textSecondary,
              },
            ]}
          >
            We'll review your request and reply directly inside Fyno. You can track this in Messages.
          </Text>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionRow}>
          <Button
            title="Cancel"
            variant="ghost"
            onPress={() => navigation.goBack()}
            style={{ flex: 1, marginRight: 8 }}
          />
          <Button
            title={submitting ? 'Submitting...' : 'Send Request'}
            onPress={handleSubmit}
            disabled={submitting}
            style={{ flex: 2 }}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
};

const isDarkColor = (colorHex) => {
  return colorHex === '#0B0D14' || colorHex?.includes('141724');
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
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  fieldGroup: {
    marginBottom: 20,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 2,
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    gap: 8,
  },
  categoryText: {
    fontWeight: '600',
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  textArea: {
    minHeight: 120,
    paddingTop: 12,
  },
  attachmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 8,
    marginBottom: 20,
  },
  attachmentText: {
    fontWeight: '500',
  },
  noteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderWidth: 1,
    gap: 10,
    marginBottom: 28,
  },
  noteText: {
    flex: 1,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default SupportFormScreen;
