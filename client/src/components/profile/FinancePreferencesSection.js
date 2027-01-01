import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard, { triggerHaptic } from './ProfileCard';
import Button from '../ui/Button';

const CURRENCIES = [
  { code: 'INR', symbol: '₹', name: 'Indian Rupee' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'AED', symbol: 'د.إ', name: 'UAE Dirham' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar' },
];

const EXPENSE_CATEGORIES = ['Food & Dining', 'Shopping', 'Bills & Utilities', 'Transportation', 'Entertainment', 'Health', 'Travel'];
const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Business', 'Gifts', 'Other'];

const FinancePreferencesSection = ({ user, navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();

  // Preferences local / store states
  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [firstDay, setFirstDay] = useState(user?.preferences?.firstDayOfWeek || 'Monday');
  const [resetDay, setResetDay] = useState(user?.preferences?.budgetResetDay || '1st of Month');
  const [defaultExpenseCat, setDefaultExpenseCat] = useState(user?.preferences?.defaultExpenseCategory || 'Food & Dining');
  const [defaultIncomeCat, setDefaultIncomeCat] = useState(user?.preferences?.defaultIncomeCategory || 'Salary');
  const [monthlyIncome, setMonthlyIncome] = useState(user?.preferences?.monthlyIncome ? String(user.preferences.monthlyIncome) : '');

  // Modals
  const [activeModal, setActiveModal] = useState(null); // 'currency' | 'firstDay' | 'resetDay' | 'expenseCat' | 'incomeCat' | 'income'
  const [tempIncomeInput, setTempIncomeInput] = useState(monthlyIncome);

  const currencyObj = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const handleSavePreference = (key, value) => {
    triggerHaptic('success');
    let updatedPrefs = {
      ...(user?.preferences || {}),
      [key]: value,
    };

    let payload = { preferences: updatedPrefs };
    if (key === 'currency') {
      payload.currency = value;
      setCurrency(value);
    }

    dispatch(updateProfile(payload)).then((res) => {
      if (!res.error) {
        dispatch(showToast({ message: 'Preference updated! ⚡', type: 'success' }));
      }
    });
    setActiveModal(null);
  };

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionHeader,
          {
            fontFamily: typography.captionMedium.fontFamily,
            fontSize: fontSize.xs,
            color: colors.textMuted,
          },
        ]}
      >
        FINANCE PREFERENCES
      </Text>

      <View style={styles.cardGroup}>
        {/* Currency */}
        <ProfileCard
          icon="cash-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Currency"
          subtitle={`${currencyObj.name} (${currencyObj.symbol})`}
          value={currencyObj.code}
          onPress={() => setActiveModal('currency')}
        />

        {/* First Day of Week */}
        <ProfileCard
          icon="calendar-outline"
          iconBg="rgba(59, 130, 246, 0.15)"
          iconColor="#3B82F6"
          title="First Day of Week"
          subtitle="Used for weekly charts & reports"
          value={firstDay}
          onPress={() => setActiveModal('firstDay')}
        />

        {/* Budget Reset Day */}
        <ProfileCard
          icon="refresh-circle-outline"
          iconBg="rgba(245, 158, 11, 0.15)"
          iconColor="#F59E0B"
          title="Budget Reset Day"
          subtitle="Monthly cycle calculation"
          value={resetDay}
          onPress={() => setActiveModal('resetDay')}
        />

        {/* Default Expense Category */}
        <ProfileCard
          icon="arrow-down-circle-outline"
          iconBg="rgba(244, 63, 94, 0.15)"
          iconColor="#F43F5E"
          title="Default Expense Category"
          subtitle="Pre-selected when logging"
          value={defaultExpenseCat}
          onPress={() => setActiveModal('expenseCat')}
        />

        {/* Default Income Category */}
        <ProfileCard
          icon="arrow-up-circle-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Default Income Category"
          subtitle="Pre-selected for earnings"
          value={defaultIncomeCat}
          onPress={() => setActiveModal('incomeCat')}
        />

        {/* Monthly Income Target */}
        <ProfileCard
          icon="wallet-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Monthly Income Target"
          subtitle="Target for budget health"
          value={monthlyIncome ? `${currencyObj.symbol}${monthlyIncome}` : 'Set Target'}
          onPress={() => {
            setTempIncomeInput(monthlyIncome);
            setActiveModal('income');
          }}
        />

        {/* Financial Goals Link */}
        <ProfileCard
          icon="trophy-outline"
          iconBg="rgba(236, 72, 153, 0.15)"
          iconColor="#EC4899"
          title="Financial Goals"
          subtitle="View & manage active goals"
          onPress={() => navigation.navigate('GoalScreen')}
        />
      </View>

      {/* Dynamic Preference Modal */}
      <Modal
        visible={!!activeModal}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveModal(null)}
      >
        <Pressable style={styles.modalOverlay} onPress={() => setActiveModal(null)}>
          <View
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                borderTopLeftRadius: borderRadius['2xl'] || 24,
                borderTopRightRadius: borderRadius['2xl'] || 24,
              },
            ]}
          >
            {/* Header */}
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text
                style={{
                  fontFamily: typography.h3.fontFamily,
                  fontSize: fontSize.lg,
                  color: colors.textPrimary,
                }}
              >
                {activeModal === 'currency' && 'Select Currency'}
                {activeModal === 'firstDay' && 'First Day of Week'}
                {activeModal === 'resetDay' && 'Budget Reset Day'}
                {activeModal === 'expenseCat' && 'Default Expense Category'}
                {activeModal === 'incomeCat' && 'Default Income Category'}
                {activeModal === 'income' && 'Monthly Income Target'}
              </Text>
              <Pressable onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={{ paddingHorizontal: 20, maxHeight: 380 }}>
              {/* Currency Options */}
              {activeModal === 'currency' &&
                CURRENCIES.map((c) => {
                  const isSelected = currency === c.code;
                  return (
                    <Pressable
                      key={c.code}
                      onPress={() => handleSavePreference('currency', c.code)}
                      style={[styles.optionItem, { borderBottomColor: colors.border }]}
                    >
                      <Text style={{ fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: isSelected ? colors.accent : colors.textPrimary, fontSize: fontSize.md }}>
                        {c.symbol} {c.code} — {c.name}
                      </Text>
                      {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                    </Pressable>
                  );
                })}

              {/* First Day Options */}
              {activeModal === 'firstDay' &&
                ['Monday', 'Sunday'].map((day) => {
                  const isSelected = firstDay === day;
                  return (
                    <Pressable
                      key={day}
                      onPress={() => {
                        setFirstDay(day);
                        handleSavePreference('firstDayOfWeek', day);
                      }}
                      style={[styles.optionItem, { borderBottomColor: colors.border }]}
                    >
                      <Text style={{ fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: isSelected ? colors.accent : colors.textPrimary, fontSize: fontSize.md }}>
                        {day}
                      </Text>
                      {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                    </Pressable>
                  );
                })}

              {/* Reset Day Options */}
              {activeModal === 'resetDay' &&
                ['1st of Month', '15th of Month', 'Last Day of Month'].map((rDay) => {
                  const isSelected = resetDay === rDay;
                  return (
                    <Pressable
                      key={rDay}
                      onPress={() => {
                        setResetDay(rDay);
                        handleSavePreference('budgetResetDay', rDay);
                      }}
                      style={[styles.optionItem, { borderBottomColor: colors.border }]}
                    >
                      <Text style={{ fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: isSelected ? colors.accent : colors.textPrimary, fontSize: fontSize.md }}>
                        {rDay}
                      </Text>
                      {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                    </Pressable>
                  );
                })}

              {/* Expense Category Options */}
              {activeModal === 'expenseCat' &&
                EXPENSE_CATEGORIES.map((cat) => {
                  const isSelected = defaultExpenseCat === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        setDefaultExpenseCat(cat);
                        handleSavePreference('defaultExpenseCategory', cat);
                      }}
                      style={[styles.optionItem, { borderBottomColor: colors.border }]}
                    >
                      <Text style={{ fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: isSelected ? colors.accent : colors.textPrimary, fontSize: fontSize.md }}>
                        {cat}
                      </Text>
                      {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                    </Pressable>
                  );
                })}

              {/* Income Category Options */}
              {activeModal === 'incomeCat' &&
                INCOME_CATEGORIES.map((cat) => {
                  const isSelected = defaultIncomeCat === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => {
                        setDefaultIncomeCat(cat);
                        handleSavePreference('defaultIncomeCategory', cat);
                      }}
                      style={[styles.optionItem, { borderBottomColor: colors.border }]}
                    >
                      <Text style={{ fontFamily: isSelected ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: isSelected ? colors.accent : colors.textPrimary, fontSize: fontSize.md }}>
                        {cat}
                      </Text>
                      {isSelected && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                    </Pressable>
                  );
                })}

              {/* Monthly Income Input Modal Content */}
              {activeModal === 'income' && (
                <View style={{ paddingVertical: 16 }}>
                  <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: 8 }}>
                    Target Monthly Earnings ({currencyObj.symbol})
                  </Text>
                  <TextInput
                    value={tempIncomeInput}
                    onChangeText={setTempIncomeInput}
                    keyboardType="numeric"
                    placeholder="e.g. 50000"
                    placeholderTextColor={colors.textMuted}
                    style={{
                      height: 50,
                      borderWidth: 1.5,
                      borderColor: colors.border,
                      borderRadius: borderRadius.lg || 12,
                      paddingHorizontal: 16,
                      fontSize: 18,
                      fontWeight: '600',
                      color: colors.textPrimary,
                      backgroundColor: colors.surfaceElevated || colors.background,
                      marginBottom: 20,
                    }}
                  />
                  <Button
                    title="Save Target"
                    variant="accent"
                    onPress={() => {
                      setMonthlyIncome(tempIncomeInput);
                      handleSavePreference('monthlyIncome', Number(tempIncomeInput) || 0);
                    }}
                  />
                </View>
              )}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
  },
  cardGroup: {},
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    paddingBottom: 32,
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

export default FinancePreferencesSection;
