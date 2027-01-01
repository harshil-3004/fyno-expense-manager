import React, { useEffect, useCallback } from 'react';
import { ScrollView, RefreshControl, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme';
import { useDispatch, useSelector } from 'react-redux';
import { fetchSummary, submitReflection } from '../../redux/slices/dashboardSlice';
import { fetchExpenses } from '../../redux/slices/expenseSlice';
import { fetchIncomes } from '../../redux/slices/incomeSlice';
import { loadNotifications } from '../../redux/slices/notificationSlice';
import { showToast } from '../../redux/slices/uiSlice';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import GreetingHeader from '../../components/pulse/GreetingHeader';
import BalanceCard from '../../components/pulse/BalanceCard';
import QuickActions from '../../components/pulse/QuickActions';
import PlanSummaryCard from '../../components/pulse/PlanSummaryCard';
import RecentActivity from '../../components/pulse/RecentActivity';
import { CardSkeleton } from '../../components/ui/LoadingSkeleton';
import { isEvening } from '../../utils/greeting';

const PulseScreen = ({ navigation }) => {
  const { colors, spacing } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);
  const { summary, reflection, streak, loading } = useSelector((state) => state.dashboard);
  const { unreadCount } = useSelector((state) => state.notifications);

  const [refreshing, setRefreshing] = React.useState(false);

  const loadData = useCallback(() => {
    dispatch(fetchSummary());
    dispatch(fetchExpenses({ sort: '-date', limit: 50 }));
    dispatch(fetchIncomes({ sort: '-date', limit: 50 }));
    dispatch(loadNotifications());
  }, [dispatch]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      dispatch(fetchSummary()),
      dispatch(fetchExpenses({ sort: '-date', limit: 50 })),
      dispatch(fetchIncomes({ sort: '-date', limit: 50 })),
      dispatch(loadNotifications()),
    ]);
    setRefreshing(false);
  }, [dispatch]);

  const handleReflection = (mood) => {
    dispatch(submitReflection({ mood })).then((result) => {
      if (!result.error) {
        dispatch(showToast({ message: 'Got it 👍', type: 'success' }));
      }
    });
  };

  const handleTransactionPress = (transaction) => {
    navigation.navigate('TransactionDetail', { transaction });
  };

  const currency = user?.currency || 'INR';

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: spacing['5xl'] + 20, paddingTop: insets.top + spacing.md }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={onRefresh}
          tintColor={colors.accent}
          colors={[colors.accent]}
        />
      }
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Premium Header: Greeting + Avatar + Notification + Streak */}
      <GreetingHeader
        name={user?.name?.split(' ')[0] || 'Friend'}
        avatar={user?.avatar}
        unreadCount={unreadCount}
        onAvatarPress={() => navigation.navigate('Profile')}
        onNotificationPress={() => navigation.navigate('NotificationCenter')}
        onStreakPress={() => navigation.navigate('Streak')}
        currentStreak={streak?.currentStreak || 0}
      />

      {loading && !summary ? (
        <View style={{ paddingHorizontal: spacing.xl, marginTop: spacing.xl }}>
          <CardSkeleton />
          <CardSkeleton />
          <CardSkeleton />
        </View>
      ) : (
        <>
          {/* 2. Iconic Pulse Card (Balance) */}
          <BalanceCard
            balance={summary?.balance || 0}
            income={summary?.totalIncome || 0}
            expenses={summary?.totalExpenses || 0}
            savings={summary?.savings || 0}
            currency={currency}
            monthlyIncome={summary?.monthly?.income || 0}
            monthlyExpenses={summary?.monthly?.expenses || 0}
          />

          {/* 3. Quick Actions */}
          <QuickActions navigation={navigation} />

          {/* 4. This Month / Monthly Summary + Goals/Budgets */}
          <PlanSummaryCard
            activeGoals={summary?.planningSummary?.activeGoals || 0}
            nearLimitBudgets={summary?.planningSummary?.nearLimitBudgets || 0}
            monthlyIncome={summary?.monthly?.income || 0}
            monthlyExpenses={summary?.monthly?.expenses || 0}
            monthlySavings={summary?.monthly?.savings || 0}
            currency={currency}
          />

          {/* 6. Recent Transactions */}
          <RecentActivity
            transactions={summary?.recentTransactions || []}
            currency={currency}
            loading={loading}
            onPress={handleTransactionPress}
            onSeeAll={() => navigation.navigate('History')}
            onAddTransaction={() => navigation.navigate('AddTransaction')}
          />
        </>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
});

export default PulseScreen;
