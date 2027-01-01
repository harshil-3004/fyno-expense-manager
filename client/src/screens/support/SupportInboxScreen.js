import React, { useEffect, useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { useTheme } from '../../theme';
import api from '../../services/api';

export const getStatusBadgeStyle = (status) => {
  switch (status) {
    case 'Open':
    case 'Waiting for Admin':
      return { bg: 'rgba(245, 158, 11, 0.15)', text: '#F59E0B', label: status };
    case 'Waiting for User':
      return { bg: 'rgba(99, 102, 241, 0.15)', text: '#6366F1', label: 'Reply Received 📩' };
    case 'In Progress':
      return { bg: 'rgba(14, 165, 233, 0.15)', text: '#0EA5E9', label: status };
    case 'Resolved':
      return { bg: 'rgba(16, 185, 129, 0.15)', text: '#10B981', label: status };
    case 'Closed':
      return { bg: 'rgba(107, 114, 128, 0.15)', text: '#9CA3AF', label: status };
    default:
      return { bg: 'rgba(99, 102, 241, 0.15)', text: '#6366F1', label: status };
  }
};

const SupportInboxScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();

  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchTickets = async () => {
    try {
      const res = await api.get('/support/tickets');
      setTickets(res.data?.tickets || []);
    } catch (err) {
      console.warn('Failed to fetch support tickets:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchTickets();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    fetchTickets();
  };

  const renderTicketItem = ({ item }) => {
    const statusStyle = getStatusBadgeStyle(item.status);
    const dateStr = item.updatedAt
      ? new Date(item.updatedAt).toLocaleDateString(undefined, {
          month: 'short',
          day: 'numeric',
        })
      : '';

    return (
      <Pressable
        onPress={() => navigation.navigate('SupportTicketDetail', { ticketId: item._id })}
        style={({ pressed }) => [
          styles.ticketCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            borderRadius: borderRadius.xl || 16,
            opacity: pressed ? 0.9 : 1,
          },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={styles.ticketIdBadge}>
            <Text
              style={[
                styles.ticketIdText,
                {
                  fontFamily: typography.captionMedium.fontFamily,
                  fontSize: fontSize.xs,
                  color: colors.accent,
                },
              ]}
            >
              {item.ticketId || 'FY-000000'}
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

        <Text
          style={[
            styles.ticketSubject,
            {
              fontFamily: typography.h3?.fontFamily || typography.bodySemiBold.fontFamily,
              fontSize: fontSize.md,
              color: colors.textPrimary,
            },
          ]}
          numberOfLines={1}
        >
          {item.subject}
        </Text>

        <Text
          style={[
            styles.ticketDesc,
            {
              fontFamily: typography.body.fontFamily,
              fontSize: fontSize.xs,
              color: colors.textSecondary,
            },
          ]}
          numberOfLines={2}
        >
          {item.description}
        </Text>

        <View style={styles.cardFooter}>
          <Text style={[styles.categoryLabel, { color: colors.textMuted }]}>
            {item.category}
          </Text>
          <Text style={[styles.dateText, { color: colors.textMuted }]}>{dateStr}</Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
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
          Messages
        </Text>
        <Pressable
          onPress={() => navigation.navigate('ContactFyno')}
          style={styles.addBtn}
        >
          <Ionicons name="add-circle-outline" size={24} color={colors.accent} />
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.centerLoading}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      ) : (
        <FlatList
          data={tickets}
          keyExtractor={(item) => item._id}
          renderItem={renderTicketItem}
          contentContainerStyle={{
            paddingHorizontal: spacing.xl,
            paddingTop: spacing.lg,
            paddingBottom: spacing['4xl'],
          }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: 'rgba(99, 102, 241, 0.12)' },
                ]}
              >
                <Ionicons name="chatbubbles-outline" size={36} color={colors.accent} />
              </View>
              <Text
                style={[
                  styles.emptyTitle,
                  {
                    fontFamily: typography.h3.fontFamily,
                    fontSize: fontSize.lg,
                    color: colors.textPrimary,
                  },
                ]}
              >
                No Conversations Yet
              </Text>
              <Text
                style={[
                  styles.emptySubtitle,
                  {
                    fontFamily: typography.body.fontFamily,
                    fontSize: fontSize.xs,
                    color: colors.textSecondary,
                  },
                ]}
              >
                When you contact Fyno support, your requests and replies will appear here.
              </Text>
              <Pressable
                onPress={() => navigation.navigate('ContactFyno')}
                style={[styles.newBtn, { backgroundColor: colors.accent }]}
              >
                <Text
                  style={{
                    fontFamily: typography.bodySemiBold.fontFamily,
                    fontSize: fontSize.sm,
                    color: '#FFFFFF',
                  }}
                >
                  Contact Fyno
                </Text>
              </Pressable>
            </View>
          }
        />
      )}
    </View>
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
  addBtn: { padding: 4 },
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  centerLoading: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ticketCard: {
    borderWidth: 1,
    padding: 16,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  ticketIdBadge: {},
  ticketIdText: {
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  ticketSubject: {
    fontWeight: '700',
    marginBottom: 4,
  },
  ticketDesc: {
    lineHeight: 18,
    marginBottom: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateText: {
    fontSize: 11,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  newBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
});

export default SupportInboxScreen;
