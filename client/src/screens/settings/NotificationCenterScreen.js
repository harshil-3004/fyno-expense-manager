import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Pressable,
  FlatList,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import {
  loadNotifications,
  markAllNotificationsAsRead,
  deleteNotificationById,
  clearAllNotifications,
} from '../../redux/slices/notificationSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ConfirmModal from '../../components/ui/ConfirmModal';

// Helper to format notification date & time
const formatNotifDate = (dateString) => {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();

  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();

  const timeStr = date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });

  if (isToday) return `Today • ${timeStr}`;
  if (isYesterday) return `Yesterday • ${timeStr}`;
  return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })} • ${timeStr}`;
};

// Group notifications into Today, Yesterday, Earlier
const groupNotificationsByDate = (items) => {
  const groups = { Today: [], Yesterday: [], Earlier: [] };
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  items.forEach((item) => {
    const itemDate = new Date(item.createdAt);
    if (itemDate.toDateString() === now.toDateString()) {
      groups.Today.push(item);
    } else if (itemDate.toDateString() === yesterday.toDateString()) {
      groups.Yesterday.push(item);
    } else {
      groups.Earlier.push(item);
    }
  });

  return groups;
};

// Icon & Color mapping per notification type
const getNotificationTypeConfig = (type, colors) => {
  switch (type) {
    case 'announcement':
    case 'admin_announcement':
      return { icon: 'megaphone-outline', color: '#818CF8', bgColor: 'rgba(129, 140, 248, 0.15)', label: 'Announcement' };
    case 'update':
      return { icon: 'arrow-up-circle-outline', color: '#A855F7', bgColor: 'rgba(168, 85, 247, 0.15)', label: 'Update' };
    case 'reminder':
    case 'daily_reminder':
      return { icon: 'alarm-outline', color: '#3B82F6', bgColor: 'rgba(59, 130, 246, 0.15)', label: 'Reminder' };
    case 'promotion':
      return { icon: 'gift-outline', color: '#10B981', bgColor: 'rgba(16, 185, 129, 0.15)', label: 'Promotion' };
    case 'security':
      return { icon: 'shield-checkmark-outline', color: '#EF4444', bgColor: 'rgba(239, 68, 68, 0.15)', label: 'Security' };
    case 'maintenance':
      return { icon: 'construct-outline', color: '#F59E0B', bgColor: 'rgba(245, 158, 11, 0.15)', label: 'Maintenance' };
    case 'weekly_summary':
      return { icon: 'bar-chart-outline', color: '#F97316', bgColor: 'rgba(249, 115, 22, 0.15)', label: 'Weekly Summary' };
    case 'monthly_report':
      return { icon: 'document-text-outline', color: '#0EA5E9', bgColor: 'rgba(14, 165, 233, 0.15)', label: 'Monthly Report' };
    case 'budget_reminder':
      return { icon: 'alert-circle-outline', color: '#EF4444', bgColor: 'rgba(239, 68, 68, 0.15)', label: 'Budget Alert' };
    case 'bill_reminder':
      return { icon: 'receipt-outline', color: '#EC4899', bgColor: 'rgba(236, 72, 153, 0.15)', label: 'Bill Reminder' };
    default:
      return { icon: 'notifications-outline', color: colors.accent, bgColor: `${colors.accent}15`, label: 'Notification' };
  }
};

const NotificationCenterScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const { serverItems, localItems, loading } = useSelector((state) => state.notifications);
  const [refreshing, setRefreshing] = useState(false);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Combine server & local items ONLY at the UI layer, sorted chronologically
  const allNotifications = useMemo(() => {
    const combined = [...(serverItems || []), ...(localItems || [])];
    return combined.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [serverItems, localItems]);

  // Auto-mark notifications as read when viewing screen
  useEffect(() => {
    dispatch(loadNotifications());
    const timer = setTimeout(() => {
      dispatch(markAllNotificationsAsRead());
    }, 400);
    return () => clearTimeout(timer);
  }, [dispatch]);

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(loadNotifications());
    dispatch(markAllNotificationsAsRead());
    setRefreshing(false);
  };

  const handleDeleteItem = (id) => {
    dispatch(deleteNotificationById(id));
    dispatch(showToast({ message: 'Notification removed', type: 'info' }));
  };

  const handleClearAll = () => {
    dispatch(clearAllNotifications());
    setShowClearConfirm(false);
    dispatch(showToast({ message: 'Notification history cleared', type: 'success' }));
  };

  // Grouped items
  const groupedData = useMemo(() => groupNotificationsByDate(allNotifications), [allNotifications]);

  // Transform grouped data into FlatList sections array
  const flatSections = useMemo(() => {
    const sections = [];
    if (groupedData.Today.length > 0) sections.push({ header: 'Today', data: groupedData.Today });
    if (groupedData.Yesterday.length > 0) sections.push({ header: 'Yesterday', data: groupedData.Yesterday });
    if (groupedData.Earlier.length > 0) sections.push({ header: 'Earlier', data: groupedData.Earlier });
    return sections;
  }, [groupedData]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Top Bar Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
            Notification Center
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
            Your inbox for reminders & announcements
          </Text>
        </View>

        {allNotifications.length > 0 && (
          <Pressable
            onPress={() => setShowClearConfirm(true)}
            style={({ pressed }) => [
              styles.clearBtn,
              { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.danger || '#EF4444' }}>
              Clear All
            </Text>
          </Pressable>
        )}
      </View>

      {/* Main Inbox View */}
      {allNotifications.length === 0 && !loading ? (
        /* Empty Inbox State */
        <View style={styles.emptyStateContainer}>
          <View style={[styles.emptyIconBox, { backgroundColor: `${colors.accent}15`, borderColor: `${colors.accent}30` }]}>
            <Ionicons name="notifications-off-outline" size={44} color={colors.accent} />
          </View>
          <Text style={[styles.emptyTitle, { fontFamily: typography.h2.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
            No notifications yet
          </Text>
          <Text style={[styles.emptySubtitle, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary }]}>
            Admin announcements and reminder notifications will appear here.
          </Text>
        </View>
      ) : (
        /* Grouped Timeline Inbox List */
        <FlatList
          data={flatSections}
          keyExtractor={(item) => item.header}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.accent}
              colors={[colors.accent]}
            />
          }
          contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing['4xl'] }}
          renderItem={({ item: section }) => (
            <View key={section.header} style={{ marginTop: spacing.md }}>
              {/* Timeline Group Header */}
              <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
                {section.header}
              </Text>

              {/* Notification Cards */}
              {section.data.map((notif) => {
                const config = getNotificationTypeConfig(notif.type, colors);
                return (
                  <View
                    key={notif.id}
                    style={[
                      styles.card,
                      {
                        backgroundColor: colors.surface,
                        borderColor: notif.read ? colors.border : colors.accent,
                        borderRadius: borderRadius.xl || 16,
                      },
                    ]}
                  >
                    <View style={styles.cardContent}>
                      {/* Icon */}
                      <View style={[styles.typeIconBox, { backgroundColor: config.bgColor }]}>
                        <Ionicons name={config.icon} size={20} color={config.color} />
                      </View>

                      {/* Main Message */}
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <View style={styles.titleRow}>
                          <Text style={[styles.notifTitle, { fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary }]}>
                            {notif.title}
                          </Text>
                          {!notif.read && <View style={[styles.unreadDot, { backgroundColor: colors.accent }]} />}
                        </View>

                        <Text style={[styles.notifMessage, { fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary }]}>
                          {notif.message}
                        </Text>

                        <Text style={[styles.notifTime, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs - 2, color: colors.textMuted }]}>
                          {formatNotifDate(notif.createdAt)}
                        </Text>
                      </View>

                      {/* Delete Item Button */}
                      <Pressable
                        onPress={() => handleDeleteItem(notif.id)}
                        style={({ pressed }) => [styles.deleteBtn, { opacity: pressed ? 0.6 : 1 }]}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      >
                        <Ionicons name="close-circle-outline" size={20} color={colors.textMuted} />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        />
      )}

      {/* Clear All Confirmation Modal */}
      <ConfirmModal
        visible={showClearConfirm}
        title="Clear Notification History?"
        message="Are you sure you want to delete all notifications from your inbox?"
        confirmText="Clear All"
        cancelText="Cancel"
        onConfirm={handleClearAll}
        onCancel={() => setShowClearConfirm(false)}
        danger
      />
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600' },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    borderWidth: 1,
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyIconBox: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontWeight: '700',
    marginBottom: 6,
    textAlign: 'center',
  },
  emptySubtitle: {
    textAlign: 'center',
    lineHeight: 18,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
    fontWeight: '700',
  },
  card: {
    borderWidth: 1,
    marginBottom: 10,
    overflow: 'hidden',
  },
  cardContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
  },
  typeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  notifTitle: {
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 6,
  },
  notifMessage: {
    lineHeight: 18,
  },
  notifTime: {
    marginTop: 6,
  },
  deleteBtn: {
    padding: 2,
  },
});

export default NotificationCenterScreen;
