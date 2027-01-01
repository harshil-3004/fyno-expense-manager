import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useTheme } from '../../theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CURRENCIES } from '../../constants/emptyStates';
import ProfileHeroHeader from '../../components/profile/ProfileHeroHeader';
import FinancialHealthCard from '../../components/profile/FinancialHealthCard';
import AchievementsSection from '../../components/profile/AchievementsSection';
import QuickStatsGrid from '../../components/profile/QuickStatsGrid';
import { triggerHaptic } from '../../components/profile/ProfileCard';
import { fetchSummary } from '../../redux/slices/dashboardSlice';

const ProfileScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  const expensesState = useSelector((state) => state.expenses);
  const incomeState = useSelector((state) => state.income);
  const dashboardState = useSelector((state) => state.dashboard);
  const goalsState = useSelector((state) => state.goals);
  const fynnState = useSelector((state) => state.fynn);
  const budgetsState = useSelector((state) => state.budgets);

  useEffect(() => {
    dispatch(fetchSummary());
  }, [dispatch]);

  const expensesCount = expensesState?.items?.length || 0;
  const incomeCount = incomeState?.items?.length || 0;
  const currentStreak = dashboardState?.streak?.currentStreak || 0;
  const goalsCount = goalsState?.items?.length || 0;
  const fynnSessionsCount = fynnState?.sessions?.length || 0;
  const budgetsCount = budgetsState?.items?.length || 0;

  const currencyObj = CURRENCIES.find((c) => c.code === user?.currency) || CURRENCIES[0];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={{ paddingBottom: spacing['4xl'] || 64 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable
          onPress={() => {
            triggerHaptic('light');
            navigation.goBack();
          }}
          style={styles.backBtn}
        >
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>

        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          My Profile
        </Text>

        <Pressable
          onPress={() => {
            triggerHaptic('light');
            navigation.navigate('EditProfile');
          }}
          style={styles.editHeaderBtn}
        >
          <Ionicons name="create-outline" size={22} color={colors.accent} />
        </Pressable>
      </View>

      <View style={{ paddingHorizontal: spacing.xl, marginTop: spacing.md }}>
        {/* 1. Hero */}
        <ProfileHeroHeader
          user={user}
          onEditPress={() => navigation.navigate('EditProfile')}
        />

        {/* 2. Financial Health Summary Card */}
        <FinancialHealthCard
          summary={dashboardState?.summary}
          expensesCount={expensesCount}
          incomeCount={incomeCount}
          budgetsCount={budgetsCount}
          goalsCount={goalsCount}
          onLogTransactionPress={() => navigation.navigate('AddTransaction')}
        />

        {/* 3. Achievements Section */}
        <AchievementsSection
          currentStreak={currentStreak}
          goalsCount={goalsCount}
          fynnSessionsCount={fynnSessionsCount}
          expensesCount={expensesCount}
        />

        {/* 4. Activity Stats Grid */}
        <QuickStatsGrid
          expensesCount={expensesCount}
          incomeCount={incomeCount}
          currentStreak={currentStreak}
          goalsCount={goalsCount}
          fynnSessionsCount={fynnSessionsCount}
        />

        {/* 5. Account Info Box */}
        <Text
          style={[
            styles.sectionTitle,
            {
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs,
              color: colors.textMuted,
            },
          ]}
        >
          ACCOUNT DETAILS
        </Text>

        <View style={[styles.detailBox, { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: borderRadius.xl || 16 }]}>
          <DetailRow label="Mobile Number" value={user?.mobile || 'Not provided'} icon="call-outline" iconColor="#3B82F6" />
          <DetailRow label="Currency Setting" value={`${currencyObj.symbol} ${currencyObj.code} - ${currencyObj.name}`} icon="cash-outline" iconColor="#10B981" />
          <DetailRow label="Account Security" value={user?.securityPrefs?.biometrics ? 'Biometrics Enabled 🔒' : 'Standard PIN'} icon="shield-checkmark-outline" iconColor="#8B5CF6" />
        </View>

        {/* Action Button */}
        <Pressable
          onPress={() => {
            triggerHaptic('medium');
            navigation.navigate('EditProfile');
          }}
          style={({ pressed }) => [
            styles.updateBtn,
            {
              backgroundColor: colors.accent,
              borderRadius: borderRadius.lg || 12,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
        >
          <Text style={[styles.updateBtnText, { fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.primary }]}>
            Edit Profile Details
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

const DetailRow = ({ label, value, icon, iconColor }) => {
  const { colors, typography, fontSize } = useTheme();

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      <View style={[styles.iconWrapper, { backgroundColor: `${iconColor}18` }]}>
        <Ionicons name={icon} size={18} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.rowLabel, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
          {label}
        </Text>
        <Text style={[styles.rowValue, { fontFamily: typography.bodyMedium.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }]}>
          {value}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  editHeaderBtn: { padding: 4 },
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  sectionTitle: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
  },
  detailBox: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 0.5,
  },
  iconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  rowLabel: {
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  rowValue: {
    marginTop: 2,
  },
  updateBtn: {
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 24,
  },
  updateBtnText: {
    fontWeight: '600',
  },
});

export default ProfileScreen;
