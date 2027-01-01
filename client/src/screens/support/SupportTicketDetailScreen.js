import React, { useEffect, useState, useRef } from 'react';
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
import { getStatusBadgeStyle } from './SupportInboxScreen';

const SupportTicketDetailScreen = ({ route, navigation }) => {
  const { ticketId } = route.params || {};
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef(null);

  const [ticket, setTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [replyMessage, setReplyMessage] = useState('');
  const [sending, setSending] = useState(false);

  const fetchTicket = async () => {
    try {
      const res = await api.get(`/support/tickets/${ticketId}`);
      setTicket(res.data?.ticket || null);
    } catch (err) {
      console.warn('Error fetching ticket detail:', err);
      dispatch(showToast({ message: 'Failed to load support request details', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (ticketId) {
      fetchTicket();
    }
  }, [ticketId]);

  const handleSendReply = async () => {
    if (!replyMessage.trim()) return;

    try {
      setSending(true);
      const res = await api.post(`/support/tickets/${ticketId}/reply`, {
        message: replyMessage.trim(),
      });

      setTicket(res.data?.ticket || ticket);
      setReplyMessage('');
      dispatch(showToast({ message: 'Reply sent', type: 'success' }));

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 200);
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to send reply';
      dispatch(showToast({ message: msg, type: 'error' }));
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.textPrimary }}>Request not found</Text>
      </View>
    );
  }

  const statusStyle = getStatusBadgeStyle(ticket.status);
  const isClosed = ticket.status === 'Closed';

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
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text
            style={[
              styles.headerTicketId,
              {
                fontFamily: typography.h3.fontFamily,
                fontSize: fontSize.md,
                color: colors.textPrimary,
              },
            ]}
          >
            {ticket.ticketId}
          </Text>
          <Text
            style={[
              styles.headerCategory,
              {
                fontFamily: typography.caption.fontFamily,
                fontSize: 10,
                color: colors.textMuted,
              },
            ]}
          >
            {ticket.category}
          </Text>
        </View>
        <View
          style={[
            styles.statusBadge,
            { backgroundColor: statusStyle.bg },
          ]}
        >
          <Text
            style={[
              styles.statusText,
              {
                fontFamily: typography.captionMedium.fontFamily,
                fontSize: 10,
                color: statusStyle.text,
              },
            ]}
          >
            {statusStyle.label}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{
          paddingHorizontal: spacing.xl,
          paddingTop: spacing.lg,
          paddingBottom: spacing['4xl'],
        }}
        onContentSizeChange={() => scrollViewRef.current?.scrollToEnd({ animated: false })}
        showsVerticalScrollIndicator={false}
      >
        {/* Ticket Title & Summary Banner */}
        <View
          style={[
            styles.summaryCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              borderRadius: borderRadius.xl || 16,
            },
          ]}
        >
          <Text
            style={[
              styles.subjectTitle,
              {
                fontFamily: typography.h2.fontFamily,
                fontSize: fontSize.lg,
                color: colors.textPrimary,
              },
            ]}
          >
            {ticket.subject}
          </Text>
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            Opened on {new Date(ticket.createdAt).toLocaleDateString()} by {ticket.userName || 'You'}
          </Text>
        </View>

        {/* Timeline Header */}
        <Text
          style={[
            styles.timelineHeader,
            {
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: colors.textMuted,
            },
          ]}
        >
          TIMELINE & MESSAGES
        </Text>

        {/* Timeline Messages Thread */}
        <View style={styles.threadContainer}>
          {ticket.messages?.map((msg, index) => {
            const isAdmin = msg.sender === 'admin';
            const timeFormatted = new Date(msg.createdAt).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            });
            const dateFormatted = new Date(msg.createdAt).toLocaleDateString([], {
              month: 'short',
              day: 'numeric',
            });

            return (
              <View
                key={index}
                style={[
                  styles.timelineMessageCard,
                  {
                    backgroundColor: isAdmin
                      ? isDarkColor(colors.background)
                        ? 'rgba(99, 102, 241, 0.12)'
                        : 'rgba(99, 102, 241, 0.06)'
                      : colors.surface,
                    borderColor: isAdmin ? 'rgba(99, 102, 241, 0.25)' : colors.border,
                    borderRadius: borderRadius.xl || 16,
                  },
                ]}
              >
                <View style={styles.msgCardHeader}>
                  <View
                    style={[
                      styles.avatarBadge,
                      {
                        backgroundColor: isAdmin
                          ? 'rgba(99, 102, 241, 0.2)'
                          : 'rgba(59, 130, 246, 0.15)',
                      },
                    ]}
                  >
                    <Ionicons
                      name={isAdmin ? 'headset' : 'person'}
                      size={14}
                      color={isAdmin ? colors.accent : '#3B82F6'}
                    />
                  </View>
                  <Text
                    style={[
                      styles.senderName,
                      {
                        fontFamily: typography.bodySemiBold.fontFamily,
                        fontSize: fontSize.xs,
                        color: isAdmin ? colors.accent : colors.textPrimary,
                      },
                    ]}
                  >
                    {isAdmin ? 'Fyno Support' : 'You'}
                  </Text>
                  <Text style={[styles.msgTime, { color: colors.textMuted }]}>
                    {dateFormatted} • {timeFormatted}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.msgBodyText,
                    {
                      fontFamily: typography.body.fontFamily,
                      fontSize: fontSize.sm,
                      color: colors.textPrimary,
                    },
                  ]}
                >
                  {msg.message}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>

      {/* Reply Composer Input Bar */}
      {!isClosed && (
        <View
          style={[
            styles.composerContainer,
            {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: Math.max(insets.bottom, 12),
            },
          ]}
        >
          <TextInput
            style={[
              styles.composerInput,
              {
                backgroundColor: colors.background,
                borderColor: colors.border,
                color: colors.textPrimary,
                borderRadius: borderRadius.lg || 12,
                fontFamily: typography.body.fontFamily,
                fontSize: fontSize.sm,
              },
            ]}
            placeholder="Type a follow-up reply..."
            placeholderTextColor={colors.textMuted}
            value={replyMessage}
            onChangeText={setReplyMessage}
            multiline
          />
          <Pressable
            onPress={handleSendReply}
            disabled={sending || !replyMessage.trim()}
            style={({ pressed }) => [
              styles.sendBtn,
              {
                backgroundColor: colors.accent,
                borderRadius: borderRadius.lg || 12,
                opacity: sending || !replyMessage.trim() ? 0.4 : pressed ? 0.8 : 1,
              },
            ]}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={16} color="#FFFFFF" />
            )}
          </Pressable>
        </View>
      )}
    </KeyboardAvoidingView>
  );
};

const isDarkColor = (colorHex) => {
  return colorHex === '#0B0D14' || colorHex?.includes('141724');
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTicketId: { fontWeight: '700' },
  headerCategory: { textTransform: 'uppercase', letterSpacing: 0.5 },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summaryCard: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 24,
  },
  subjectTitle: {
    fontWeight: '700',
    marginBottom: 6,
  },
  metaText: {
    fontSize: 11,
  },
  timelineHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 12,
    paddingLeft: 4,
  },
  threadContainer: {
    gap: 12,
  },
  timelineMessageCard: {
    borderWidth: 1,
    padding: 16,
  },
  msgCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  avatarBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  senderName: {
    fontWeight: '700',
    marginRight: 'auto',
  },
  msgTime: {
    fontSize: 10,
  },
  msgBodyText: {
    lineHeight: 20,
  },
  composerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: 1,
    gap: 10,
  },
  composerInput: {
    flex: 1,
    maxHeight: 100,
    minHeight: 44,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  sendBtn: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default SupportTicketDetailScreen;
