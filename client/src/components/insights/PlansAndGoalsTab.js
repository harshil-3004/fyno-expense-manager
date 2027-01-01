import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  Animated,
  Dimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { createGoal, updateGoal, deleteGoal, fetchGoals } from '../../redux/slices/goalSlice';
import Card from '../ui/Card';
import Button from '../ui/Button';
import BottomSheet from '../ui/BottomSheet';
import { formatCurrency } from '../../utils/formatCurrency';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

// ── Financial Plan Templates ──
const FINANCIAL_PLAN_TEMPLATES = [
  {
    id: 'emergency',
    title: 'Emergency Fund',
    emoji: '🛡️',
    icon: 'shield-checkmark-outline',
    color: '#10B981',
    description: 'Build 3 to 6 months of essential living expenses for safety.',
    type: 'Emergency Fund',
    recommendedMonthly: 5000,
    estimatedMonths: '6 - 12 Months',
    defaultTarget: 50000,
  },
  {
    id: 'vacation',
    title: 'Vacation & Travel',
    emoji: '✈️',
    icon: 'airplane-outline',
    color: '#3B82F6',
    description: 'Fund your dream getaway without credit card debt.',
    type: 'Travel',
    recommendedMonthly: 3000,
    estimatedMonths: '4 - 6 Months',
    defaultTarget: 25000,
  },
  {
    id: 'gadget',
    title: 'New Gadget / Tech',
    emoji: '📱',
    icon: 'laptop-outline',
    color: '#8B5CF6',
    description: 'Self-finance your next laptop, phone, or tablet upgrade.',
    type: 'Purchase',
    recommendedMonthly: 2500,
    estimatedMonths: '3 - 5 Months',
    defaultTarget: 20000,
  },
  {
    id: 'education',
    title: 'Education & Upskilling',
    emoji: '🎓',
    icon: 'school-outline',
    color: '#F59E0B',
    description: 'Invest in online courses, certifications, or workshops.',
    type: 'Savings',
    recommendedMonthly: 4000,
    estimatedMonths: '6 Months',
    defaultTarget: 30000,
  },
  {
    id: 'home',
    title: 'Home & Down Payment',
    emoji: '🏠',
    icon: 'home-outline',
    color: '#EC4899',
    description: 'Save towards registration, down payment, or interior design.',
    type: 'Savings',
    recommendedMonthly: 15000,
    estimatedMonths: '2 - 3 Years',
    defaultTarget: 200000,
  },
  {
    id: 'wedding',
    title: 'Wedding & Celebration',
    emoji: '🎉',
    icon: 'heart-outline',
    color: '#F43F5E',
    description: 'Plan for major life celebrations with structured milestone savings.',
    type: 'Savings',
    recommendedMonthly: 10000,
    estimatedMonths: '12 Months',
    defaultTarget: 120000,
  },
  {
    id: 'debt',
    title: 'Debt Repayment Plan',
    emoji: '💳',
    icon: 'card-outline',
    color: '#6366F1',
    description: 'Structured savings buffer to eliminate high-interest liabilities.',
    type: 'Savings',
    recommendedMonthly: 8000,
    estimatedMonths: '8 Months',
    defaultTarget: 60000,
  },
];

// Curated Goal Icons
const GOAL_ICONS = [
  { name: 'shield-checkmark-outline', label: 'Shield' },
  { name: 'airplane-outline', label: 'Travel' },
  { name: 'phone-portrait-outline', label: 'Phone' },
  { name: 'laptop-outline', label: 'Tech' },
  { name: 'home-outline', label: 'Home' },
  { name: 'car-outline', label: 'Car' },
  { name: 'school-outline', label: 'Education' },
  { name: 'heart-outline', label: 'Health' },
  { name: 'trophy-outline', label: 'Trophy' },
  { name: 'sparkles-outline', label: 'Sparkles' },
];

const PlansAndGoalsTab = () => {
  const { colors, spacing, typography, fontSize, borderRadius, shadows } = useTheme();
  const dispatch = useDispatch();

  const { items: goals = [], loading } = useSelector((state) => state.goals || { items: [] });
  const { user } = useSelector((state) => state.auth || {});

  const currency = user?.currency || 'INR';

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedGoalDetails, setSelectedGoalDetails] = useState(null);
  const [showContributionModal, setShowContributionModal] = useState(false);
  const [contributionAmount, setContributionAmount] = useState('');

  // Custom App UI Delete Confirmation Modal state
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deletingGoalObj, setDeletingGoalObj] = useState(null);

  // Form states for Create/Edit Goal
  const [editingGoalId, setEditingGoalId] = useState(null);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalType, setGoalType] = useState('Savings');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('flag-outline');
  const [formErrorMsg, setFormErrorMsg] = useState('');

  // Animation refs for celebration
  const scaleAnim = useRef(new Animated.Value(1)).current;

  // ── Overview Summary Computations ──
  const activeGoals = useMemo(() => goals.filter((g) => g.currentAmount < g.targetAmount), [goals]);
  const completedGoals = useMemo(() => goals.filter((g) => g.currentAmount >= g.targetAmount), [goals]);
  const totalTargetAmount = useMemo(() => goals.reduce((sum, g) => sum + (g.targetAmount || 0), 0), [goals]);
  const totalSaved = useMemo(() => goals.reduce((sum, g) => sum + (g.currentAmount || 0), 0), [goals]);
  const overallProgress = totalTargetAmount > 0 ? Math.min(Math.round((totalSaved / totalTargetAmount) * 100), 100) : 0;

  // ── Smart AI Suggestions Generation ──
  const aiSuggestions = useMemo(() => {
    if (goals.length === 0) return [];
    const suggestions = [];

    activeGoals.forEach((goal) => {
      const remaining = goal.targetAmount - goal.currentAmount;
      if (remaining > 0) {
        const estMonths = Math.ceil(remaining / 2000);
        if (estMonths > 1) {
          suggestions.push({
            emoji: '💡',
            title: goal.title,
            text: `You can reach your ${goal.title} goal ${Math.min(2, estMonths - 1)} months earlier by depositing ${formatCurrency(500, currency)} more each month.`,
          });
        }
      }
    });

    if (completedGoals.length > 0) {
      suggestions.push({
        emoji: '🎉',
        title: 'Milestone Reached',
        text: `Congratulations! You have completed ${completedGoals.length} financial milestone${completedGoals.length > 1 ? 's' : ''}!`,
      });
    }

    if (activeGoals.length > 0 && totalSaved > 0) {
      const topGoal = activeGoals[0];
      const pct = Math.round((topGoal.currentAmount / topGoal.targetAmount) * 100);
      if (pct >= 50) {
        suggestions.push({
          emoji: '🚀',
          title: topGoal.title,
          text: `You are over halfway there! ${pct}% saved for ${topGoal.title}. Keep up the momentum!`,
        });
      }
    }

    return suggestions;
  }, [goals, activeGoals, completedGoals, totalSaved, currency]);

  // ── Reset Form ──
  const resetForm = () => {
    setEditingGoalId(null);
    setGoalTitle('');
    setGoalType('Savings');
    setTargetAmount('');
    setCurrentAmount('');
    setTargetDate('');
    setSelectedIcon('flag-outline');
    setFormErrorMsg('');
  };

  const handleOpenCreate = () => {
    resetForm();
    const defaultDate = new Date();
    defaultDate.setMonth(defaultDate.getMonth() + 6);
    setTargetDate(defaultDate.toISOString().split('T')[0]);
    setShowCreateModal(true);
  };

  const handleStartPlan = (template) => {
    resetForm();
    setGoalTitle(template.title);
    setGoalType(template.type);
    setTargetAmount(String(template.defaultTarget));
    setCurrentAmount('0');
    setSelectedIcon(template.icon);

    const defaultDate = new Date();
    defaultDate.setMonth(defaultDate.getMonth() + 6);
    setTargetDate(defaultDate.toISOString().split('T')[0]);
    setShowCreateModal(true);
  };

  const handleOpenEdit = (goal) => {
    setEditingGoalId(goal._id);
    setGoalTitle(goal.title);
    setGoalType(goal.type || 'Savings');
    setTargetAmount(String(goal.targetAmount));
    setCurrentAmount(String(goal.currentAmount || 0));
    setTargetDate(goal.targetDate ? new Date(goal.targetDate).toISOString().split('T')[0] : '');
    setSelectedIcon(goal.icon || 'flag-outline');
    setFormErrorMsg('');
    setSelectedGoalDetails(null);
    setShowCreateModal(true);
  };

  const handleSaveGoal = async () => {
    setFormErrorMsg('');
    if (!goalTitle.trim()) {
      setFormErrorMsg('Please enter a name for your goal.');
      return;
    }
    const target = parseFloat(targetAmount);
    if (isNaN(target) || target <= 0) {
      setFormErrorMsg('Please enter a valid target amount.');
      return;
    }

    const current = parseFloat(currentAmount) || 0;
    if (current > target) {
      setFormErrorMsg('Current saved amount cannot exceed target amount.');
      return;
    }

    const payload = {
      title: goalTitle.trim(),
      type: goalType,
      targetAmount: target,
      currentAmount: current,
      targetDate: targetDate ? new Date(targetDate).toISOString() : new Date().toISOString(),
      icon: selectedIcon,
    };

    if (editingGoalId) {
      await dispatch(updateGoal({ id: editingGoalId, data: payload }));
    } else {
      await dispatch(createGoal(payload));
    }

    setShowCreateModal(false);
    resetForm();
    dispatch(fetchGoals());
  };

  // Custom In-App UI Delete Confirmation
  const handleInitiateDeleteGoal = (goal) => {
    setDeletingGoalObj(goal);
    setShowDeleteConfirmModal(true);
  };

  const confirmDeleteGoal = async () => {
    if (!deletingGoalObj) return;
    await dispatch(deleteGoal(deletingGoalObj._id));
    setShowDeleteConfirmModal(false);
    setDeletingGoalObj(null);
    setSelectedGoalDetails(null);
    dispatch(fetchGoals());
  };

  const handleAddContribution = async () => {
    if (!selectedGoalDetails) return;
    const amount = parseFloat(contributionAmount);
    if (isNaN(amount) || amount <= 0) {
      return;
    }

    const newCurrent = Math.min(selectedGoalDetails.currentAmount + amount, selectedGoalDetails.targetAmount);

    const res = await dispatch(
      updateGoal({
        id: selectedGoalDetails._id,
        data: { currentAmount: newCurrent },
      })
    );

    if (res.payload) {
      setSelectedGoalDetails(res.payload);
      if (newCurrent >= selectedGoalDetails.targetAmount) {
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1.2, duration: 200, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 1, duration: 200, useNativeDriver: true }),
        ]).start();
      }
    }

    setShowContributionModal(false);
    setContributionAmount('');
    dispatch(fetchGoals());
  };

  const formatTypeIcon = (iconName, typeStr) => {
    if (iconName) return iconName;
    switch (typeStr) {
      case 'Travel': return 'airplane-outline';
      case 'Purchase': return 'laptop-outline';
      case 'Emergency Fund': return 'shield-checkmark-outline';
      default: return 'wallet-outline';
    }
  };

  return (
    <View style={styles.tabContainer}>
      {/* ── HEADER ── */}
      <View style={styles.headerBox}>
        <Text style={[styles.title, { color: colors.textPrimary, fontFamily: typography.h2.fontFamily, fontSize: fontSize.xl }]}>
          Plans & Goals
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary, fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs }]}>
          "Plan today. Achieve tomorrow."
        </Text>
      </View>

      {/* ── OVERVIEW SUMMARY CARD ── */}
      <Card style={[styles.overviewCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }, shadows.md]}>
        <View style={styles.overviewTopRow}>
          <View>
            <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted, textTransform: 'uppercase', letterSpacing: 0.8 }}>
              Overall Progress
            </Text>
            <Text style={{ fontFamily: typography.amountLarge.fontFamily, fontSize: fontSize['2xl'], color: colors.accent, marginTop: 2 }}>
              {overallProgress}%
            </Text>
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.pillBadge, { backgroundColor: `${colors.accent}15` }]}>
              <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 11, color: colors.accentDark }}>
                {activeGoals.length} Active
              </Text>
            </View>
            {completedGoals.length > 0 && (
              <View style={[styles.pillBadge, { backgroundColor: `${colors.success}15` }]}>
                <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 11, color: colors.success }}>
                  {completedGoals.length} Done 🎉
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Progress Bar Meter */}
        <View style={[styles.meterTrack, { backgroundColor: 'rgba(255, 255, 255, 0.08)' }]}>
          <View style={[styles.meterFill, { width: `${overallProgress}%`, backgroundColor: colors.accent }]} />
        </View>

        <View style={[styles.dividerLine, { backgroundColor: colors.divider }]} />

        <View style={styles.statsGrid}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>TOTAL SAVED</Text>
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.income, marginTop: 2 }}>
              {formatCurrency(totalSaved, currency)}
            </Text>
          </View>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>TARGET GOAL</Text>
            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, marginTop: 2 }}>
              {formatCurrency(totalTargetAmount, currency)}
            </Text>
          </View>
        </View>
      </Card>

      {/* ── GOALS SECTION ── */}
      <View style={styles.sectionHeaderRow}>
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }]}>
          Active Goals ({goals.length})
        </Text>
        <Pressable onPress={handleOpenCreate} style={[styles.createCtaBtn, { backgroundColor: colors.accent }]}>
          <Ionicons name="add" size={16} color={colors.primary} />
          <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.primary, marginLeft: 4 }}>
            Create Goal
          </Text>
        </Pressable>
      </View>

      {/* Goals Cards or Empty State */}
      {goals.length === 0 ? (
        <Card style={[styles.emptyCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
          <Text style={{ fontSize: 36, marginBottom: 8 }}>🎯</Text>
          <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, textAlign: 'center', marginBottom: 4 }}>
            No Financial Goals Yet
          </Text>
          <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center', marginBottom: 16, paddingHorizontal: 20 }}>
            Start your first financial goal and let Fynn help you achieve it.
          </Text>
          <Button title="Create Your First Goal" onPress={handleOpenCreate} variant="accent" size="md" />
        </Card>
      ) : (
        <View style={{ gap: spacing.md, marginBottom: spacing.xl }}>
          {goals.map((goal) => {
            const isCompleted = goal.currentAmount >= goal.targetAmount;
            const pct = goal.targetAmount > 0 ? Math.min(Math.round((goal.currentAmount / goal.targetAmount) * 100), 100) : 0;
            const remaining = Math.max((goal.targetAmount || 0) - (goal.currentAmount || 0), 0);
            const iconName = formatTypeIcon(goal.icon, goal.type);

            return (
              <Pressable key={goal._id} onPress={() => setSelectedGoalDetails(goal)}>
                <Card style={[styles.goalCard, { backgroundColor: colors.surfaceElevated, borderColor: isCompleted ? `${colors.success}50` : colors.border }]}>
                  <View style={styles.goalCardHeader}>
                    <View style={styles.goalHeaderLeft}>
                      <View style={[styles.goalIconTile, { backgroundColor: isCompleted ? `${colors.success}15` : `${colors.accent}15` }]}>
                        <Ionicons name={iconName} size={20} color={isCompleted ? colors.success : colors.accentDark} />
                      </View>
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }} numberOfLines={1}>
                          {goal.title}
                        </Text>
                        <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
                          Target: {goal.targetDate ? new Date(goal.targetDate).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'Flexible'}
                        </Text>
                      </View>
                    </View>

                    {isCompleted ? (
                      <View style={[styles.statusTag, { backgroundColor: `${colors.success}15` }]}>
                        <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 10, color: colors.success }}>
                          COMPLETED 🎉
                        </Text>
                      </View>
                    ) : (
                      <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.accentDark }}>
                        {pct}%
                      </Text>
                    )}
                  </View>

                  {/* Progress bar */}
                  <View style={styles.goalProgressTrack}>
                    <View style={[styles.goalProgressFill, { width: `${pct}%`, backgroundColor: isCompleted ? colors.success : colors.accent }]} />
                  </View>

                  <View style={styles.goalCardFooter}>
                    <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary }}>
                      Saved {formatCurrency(goal.currentAmount || 0, currency)} of {formatCurrency(goal.targetAmount || 0, currency)}
                    </Text>
                    <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: isCompleted ? colors.success : colors.textMuted }}>
                      {isCompleted ? 'Goal Achieved!' : `${formatCurrency(remaining, currency)} left`}
                    </Text>
                  </View>
                </Card>
              </Pressable>
            );
          })}
        </View>
      )}

      {/* ── FINANCIAL PLANS (STRUCTURED TEMPLATES) ── */}
      <View style={[styles.sectionHeaderRow, { marginTop: spacing.lg }]}>
        <View>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md }]}>
            Financial Plans
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 11, color: colors.textMuted, marginTop: 1 }}>
            Structured planning templates to accelerate your goals
          </Text>
        </View>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md, paddingVertical: 4, marginBottom: spacing.xl }}>
        {FINANCIAL_PLAN_TEMPLATES.map((tmpl) => (
          <Card key={tmpl.id} style={[styles.templateCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <View style={[styles.tmplIconBox, { backgroundColor: `${tmpl.color}15` }]}>
                <Text style={{ fontSize: 20 }}>{tmpl.emoji}</Text>
              </View>
              <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 10, color: tmpl.color, textTransform: 'uppercase' }}>
                {tmpl.estimatedMonths}
              </Text>
            </View>

            <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textPrimary, marginBottom: 4 }}>
              {tmpl.title}
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: 11, color: colors.textSecondary, lineHeight: 16, height: 32, marginBottom: 12 }} numberOfLines={2}>
              {tmpl.description}
            </Text>

            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
              <View>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 9, color: colors.textMuted }}>REC. MONTHLY</Text>
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary }}>
                  {formatCurrency(tmpl.recommendedMonthly, currency)}
                </Text>
              </View>
              <Pressable onPress={() => handleStartPlan(tmpl)} style={[styles.startPlanBtn, { backgroundColor: `${tmpl.color}20`, borderColor: tmpl.color }]}>
                <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 11, color: tmpl.color }}>
                  Start Plan
                </Text>
              </Pressable>
            </View>
          </Card>
        ))}
      </ScrollView>

      {/* ── FYNN AI SUGGESTIONS ── */}
      {aiSuggestions.length > 0 && (
        <View style={{ marginTop: spacing.md, marginBottom: spacing.xl }}>
          <Text style={[styles.sectionTitle, { color: colors.textPrimary, fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, marginBottom: spacing.sm }]}>
            Fynn Recommendations
          </Text>
          <View style={{ gap: spacing.sm }}>
            {aiSuggestions.map((sug, idx) => (
              <Card key={idx} style={[styles.aiCard, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}>
                <Text style={{ fontSize: 18, marginRight: 10 }}>{sug.emoji}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.accent, marginBottom: 2 }}>
                    {sug.title}
                  </Text>
                  <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, lineHeight: 18 }}>
                    {sug.text}
                  </Text>
                </View>
              </Card>
            ))}
          </View>
        </View>
      )}

      {/* ── GOAL DETAILS BOTTOM SHEET ── */}
      {selectedGoalDetails && (
        <BottomSheet
          visible={!!selectedGoalDetails}
          onClose={() => setSelectedGoalDetails(null)}
          title={selectedGoalDetails.title}
        >
          <View style={{ paddingVertical: 12 }}>
            <View style={{ alignItems: 'center', marginBottom: 16 }}>
              <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                <View style={[styles.detailIconCircle, { backgroundColor: `${colors.accent}15` }]}>
                  <Ionicons name={formatTypeIcon(selectedGoalDetails.icon, selectedGoalDetails.type)} size={32} color={colors.accentDark} />
                </View>
              </Animated.View>
              <Text style={{ fontFamily: typography.amountLarge.fontFamily, fontSize: fontSize['3xl'], color: colors.accent, marginTop: 8 }}>
                {formatCurrency(selectedGoalDetails.currentAmount || 0, currency)}
              </Text>
              <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
                Target: {formatCurrency(selectedGoalDetails.targetAmount || 0, currency)}
              </Text>
            </View>

            {/* Smart Progress Timeline */}
            <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: 10, color: colors.textMuted, textTransform: 'uppercase', marginBottom: 8 }}>
              Smart Progress Timeline
            </Text>
            <View style={styles.timelineRow}>
              {[0, 25, 50, 75, 100].map((step) => {
                const currentPct = Math.round(((selectedGoalDetails.currentAmount || 0) / (selectedGoalDetails.targetAmount || 1)) * 100);
                const reached = currentPct >= step;
                return (
                  <View key={step} style={{ alignItems: 'center', flex: 1 }}>
                    <View style={[styles.timelineDot, { backgroundColor: reached ? colors.accent : 'rgba(255,255,255,0.1)' }]}>
                      {reached && <Ionicons name="checkmark" size={10} color={colors.primary} />}
                    </View>
                    <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 9, color: reached ? colors.textPrimary : colors.textMuted, marginTop: 4 }}>
                      {step}%
                    </Text>
                  </View>
                );
              })}
            </View>

            {/* Quick Actions */}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 24, marginBottom: 12 }}>
              <Pressable
                onPress={() => setShowContributionModal(true)}
                style={[styles.actionBtn, { backgroundColor: colors.accent, flex: 2 }]}
              >
                <Ionicons name="add-circle-outline" size={18} color={colors.primary} />
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.primary, marginLeft: 6 }}>
                  Deposit Money
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleOpenEdit(selectedGoalDetails)}
                style={[styles.actionBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border, borderWidth: 1, flex: 1 }]}
              >
                <Ionicons name="create-outline" size={18} color={colors.textPrimary} />
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.textPrimary, marginLeft: 4 }}>
                  Edit
                </Text>
              </Pressable>

              <Pressable
                onPress={() => handleInitiateDeleteGoal(selectedGoalDetails)}
                style={[styles.actionBtn, { backgroundColor: `${colors.danger}15`, flex: 1 }]}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: colors.danger, marginLeft: 4 }}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
        </BottomSheet>
      )}

      {/* ── CREATE / EDIT GOAL MODAL ── */}
      <Modal visible={showCreateModal} transparent animationType="slide" onRequestClose={() => setShowCreateModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: colors.surface, borderRadius: borderRadius['2xl'] }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }}>
                {editingGoalId ? 'Edit Financial Goal' : 'Create Financial Goal'}
              </Text>
              <Pressable onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={colors.textMuted} />
              </Pressable>
            </View>

            {formErrorMsg ? (
              <View style={[styles.errorBanner, { backgroundColor: `${colors.danger}15`, borderColor: `${colors.danger}30` }]}>
                <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.danger, marginLeft: 6 }}>
                  {formErrorMsg}
                </Text>
              </View>
            ) : null}

            <ScrollView style={{ maxHeight: 420 }} showsVerticalScrollIndicator={false}>
              {/* Title */}
              <Text style={styles.inputLabel}>Goal Name</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="e.g. Emergency Fund, New Laptop"
                placeholderTextColor={colors.textMuted}
                value={goalTitle}
                onChangeText={setGoalTitle}
              />

              {/* Target Amount */}
              <Text style={styles.inputLabel}>Target Amount ({currency})</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="e.g. 50000"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={targetAmount}
                onChangeText={setTargetAmount}
              />

              {/* Initial Saved Amount */}
              <Text style={styles.inputLabel}>Current Saved Amount ({currency})</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="0"
                placeholderTextColor={colors.textMuted}
                keyboardType="numeric"
                value={currentAmount}
                onChangeText={setCurrentAmount}
              />

              {/* Icon Selection */}
              <Text style={styles.inputLabel}>Choose Goal Icon</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4, marginBottom: 12 }}>
                {GOAL_ICONS.map((ic) => {
                  const isSel = selectedIcon === ic.name;
                  return (
                    <Pressable
                      key={ic.name}
                      onPress={() => setSelectedIcon(ic.name)}
                      style={[styles.iconChip, { backgroundColor: isSel ? `${colors.accent}25` : colors.background, borderColor: isSel ? colors.accent : colors.border }]}
                    >
                      <Ionicons name={ic.name} size={18} color={isSel ? colors.accentDark : colors.textMuted} />
                    </Pressable>
                  );
                })}
              </ScrollView>

              {/* Target Date */}
              <Text style={styles.inputLabel}>Target Date (YYYY-MM-DD)</Text>
              <TextInput
                style={[styles.textInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border }]}
                placeholder="2026-12-31"
                placeholderTextColor={colors.textMuted}
                value={targetDate}
                onChangeText={setTargetDate}
              />
            </ScrollView>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button title="Cancel" onPress={() => setShowCreateModal(false)} variant="secondary" style={{ flex: 1 }} />
              <Button title={editingGoalId ? 'Save Changes' : 'Create Goal'} onPress={handleSaveGoal} variant="accent" style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── CUSTOM APP UI DELETE CONFIRMATION MODAL ── */}
      <Modal visible={showDeleteConfirmModal} transparent animationType="fade" onRequestClose={() => setShowDeleteConfirmModal(false)}>
        <View style={styles.modalOverlayCenter}>
          <View style={[styles.deleteModalContent, { backgroundColor: colors.surface, borderRadius: borderRadius.xl || 20, borderColor: colors.border, borderWidth: 1 }]}>
            <View style={[styles.deleteIconCircle, { backgroundColor: `${colors.danger}15` }]}>
              <Ionicons name="trash-outline" size={28} color={colors.danger} />
            </View>

            <Text style={{ fontFamily: typography.h2.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, textAlign: 'center', marginTop: 12, marginBottom: 6 }}>
              Delete Financial Goal?
            </Text>
            <Text style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center', marginBottom: 20, lineHeight: 18 }}>
              Are you sure you want to delete "{deletingGoalObj?.title}"? All saved progress for this goal will be permanently removed.
            </Text>

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={() => setShowDeleteConfirmModal(false)}
                style={[styles.cancelDeleteBtn, { backgroundColor: colors.surfaceElevated, borderColor: colors.border }]}
              >
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: colors.textSecondary }}>
                  Keep Goal
                </Text>
              </Pressable>

              <Pressable
                onPress={confirmDeleteGoal}
                style={[styles.confirmDeleteBtn, { backgroundColor: colors.danger }]}
              >
                <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.sm, color: '#FFFFFF' }}>
                  Delete Goal
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── DEPOSIT CONTRIBUTION MODAL ── */}
      <Modal visible={showContributionModal} transparent animationType="fade" onRequestClose={() => setShowContributionModal(false)}>
        <View style={styles.modalOverlayCenter}>
          <View style={[styles.contribContent, { backgroundColor: colors.surface, borderRadius: borderRadius.xl }]}>
            <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary, textAlign: 'center', marginBottom: 4 }}>
              Deposit Contribution
            </Text>
            <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'center', marginBottom: 16 }}>
              Add savings to "{selectedGoalDetails?.title}"
            </Text>

            <TextInput
              style={[styles.textInput, { backgroundColor: colors.background, color: colors.textPrimary, borderColor: colors.border, textAlign: 'center', fontSize: fontSize.lg }]}
              placeholder={`Amount in ${currency}`}
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              value={contributionAmount}
              onChangeText={setContributionAmount}
              autoFocus
            />

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Button title="Cancel" onPress={() => setShowContributionModal(false)} variant="secondary" style={{ flex: 1 }} />
              <Button title="Deposit" onPress={handleAddContribution} variant="accent" style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  tabContainer: { flex: 1, paddingBottom: 20 },
  headerBox: { marginBottom: 16 },
  title: { fontWeight: '700' },
  subtitle: { marginTop: 2 },
  overviewCard: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 24,
  },
  overviewTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  badgeRow: { flexDirection: 'row', gap: 6 },
  pillBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  meterTrack: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 14,
  },
  meterFill: { height: '100%', borderRadius: 4 },
  dividerLine: { height: 1, marginBottom: 12 },
  statsGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontWeight: '700' },
  createCtaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  emptyCard: {
    padding: 24,
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    marginBottom: 24,
  },
  goalCard: {
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
  },
  goalCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  goalHeaderLeft: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  goalIconTile: {
    width: 38,
    height: 38,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  goalProgressTrack: {
    height: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: 3,
    overflow: 'hidden',
    marginBottom: 8,
  },
  goalProgressFill: { height: '100%', borderRadius: 3 },
  goalCardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  templateCard: {
    width: 220,
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
  },
  tmplIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  startPlanBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
  },
  aiCard: {
    flexDirection: 'row',
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  detailIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12,
  },
  timelineDot: {
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    padding: 20,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9CA3AF',
    marginBottom: 4,
    marginTop: 8,
  },
  textInput: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    fontSize: 14,
  },
  iconChip: {
    width: 40,
    height: 40,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  contribContent: {
    width: '100%',
    maxWidth: 340,
    padding: 20,
  },
  deleteModalContent: {
    width: '100%',
    maxWidth: 340,
    padding: 22,
    alignItems: 'center',
  },
  deleteIconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  confirmDeleteBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    marginBottom: 10,
  },
});

export default PlansAndGoalsTab;
