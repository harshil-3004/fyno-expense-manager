import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, Pressable, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { updateProfile } from '../../redux/slices/authSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard from '../../components/profile/ProfileCard';
import Button from '../../components/ui/Button';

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

const FinancePreferencesScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  const [currency, setCurrency] = useState(user?.currency || 'INR');
  const [budgetLimit, setBudgetLimit] = useState(user?.preferences?.budgetLimit ? String(user.preferences.budgetLimit) : '');
  const [resetDay, setResetDay] = useState(user?.preferences?.budgetResetDay || '1st of Month');
  const [firstDay, setFirstDay] = useState(user?.preferences?.firstDayOfWeek || 'Monday');
  const [defaultExpenseCat, setDefaultExpenseCat] = useState(user?.preferences?.defaultExpenseCategory || 'Food & Dining');
  const [defaultIncomeCat, setDefaultIncomeCat] = useState(user?.preferences?.defaultIncomeCategory || 'Salary');

  const [activeModal, setActiveModal] = useState(null);
  const [tempBudgetInput, setTempBudgetInput] = useState(budgetLimit);

  const currencyObj = CURRENCIES.find((c) => c.code === currency) || CURRENCIES[0];

  const handleSavePreference = (key, value) => {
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
        dispatch(showToast({ message: 'Finance preference saved! ✅', type: 'success' }));
      }
    });
    setActiveModal(null);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          Finance Preferences
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }} showsVerticalScrollIndicator={false}>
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

        {/* Monthly Budget */}
        <ProfileCard
          icon="wallet-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Monthly Budget"
          subtitle="Target monthly spending limit"
          value={budgetLimit ? `${currencyObj.symbol}${budgetLimit}` : 'Set Budget'}
          onPress={() => {
            setTempBudgetInput(budgetLimit);
            setActiveModal('budget');
          }}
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
      </ScrollView>

      {/* Modal Selection Dialog */}
      <Modal visible={!!activeModal} transparent animationType="slide" onRequestClose={() => setActiveModal(null)}>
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
            <View style={[styles.modalHeader, { borderBottomColor: colors.border }]}>
              <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }}>
                {activeModal === 'currency' && 'Select Currency'}
                {activeModal === 'budget' && 'Set Monthly Budget'}
                {activeModal === 'resetDay' && 'Budget Reset Day'}
                {activeModal === 'firstDay' && 'First Day of Week'}
                {activeModal === 'expenseCat' && 'Default Expense Category'}
                {activeModal === 'incomeCat' && 'Default Income Category'}
              </Text>
              <Pressable onPress={() => setActiveModal(null)} style={styles.closeBtn}>
                <Ionicons name="close" size={24} color={colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView style={{ paddingHorizontal: 20, maxHeight: 380 }}>
              {activeModal === 'currency' &&
                CURRENCIES.map((c) => (
                  <Pressable key={c.code} onPress={() => handleSavePreference('currency', c.code)} style={[styles.optionItem, { borderBottomColor: colors.border }]}>
                    <Text style={{ fontFamily: currency === c.code ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: currency === c.code ? colors.accent : colors.textPrimary }}>
                      {c.symbol} {c.code} — {c.name}
                    </Text>
                    {currency === c.code && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                ))}

              {activeModal === 'budget' && (
                <View style={{ paddingVertical: 16 }}>
                  <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginBottom: 8 }}>
                    Monthly Budget Target ({currencyObj.symbol})
                  </Text>
                  <TextInput
                    value={tempBudgetInput}
                    onChangeText={setTempBudgetInput}
                    keyboardType="numeric"
                    placeholder="e.g. 30000"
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
                    title="Save Budget"
                    variant="accent"
                    onPress={() => {
                      setBudgetLimit(tempBudgetInput);
                      handleSavePreference('budgetLimit', Number(tempBudgetInput) || 0);
                    }}
                  />
                </View>
              )}

              {activeModal === 'resetDay' &&
                ['1st of Month', '15th of Month', 'Last Day of Month'].map((rDay) => (
                  <Pressable key={rDay} onPress={() => { setResetDay(rDay); handleSavePreference('budgetResetDay', rDay); }} style={[styles.optionItem, { borderBottomColor: colors.border }]}>
                    <Text style={{ fontFamily: resetDay === rDay ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: resetDay === rDay ? colors.accent : colors.textPrimary }}>
                      {rDay}
                    </Text>
                    {resetDay === rDay && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                ))}

              {activeModal === 'firstDay' &&
                ['Monday', 'Sunday'].map((day) => (
                  <Pressable key={day} onPress={() => { setFirstDay(day); handleSavePreference('firstDayOfWeek', day); }} style={[styles.optionItem, { borderBottomColor: colors.border }]}>
                    <Text style={{ fontFamily: firstDay === day ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: firstDay === day ? colors.accent : colors.textPrimary }}>
                      {day}
                    </Text>
                    {firstDay === day && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                ))}

              {activeModal === 'expenseCat' &&
                EXPENSE_CATEGORIES.map((cat) => (
                  <Pressable key={cat} onPress={() => { setDefaultExpenseCat(cat); handleSavePreference('defaultExpenseCategory', cat); }} style={[styles.optionItem, { borderBottomColor: colors.border }]}>
                    <Text style={{ fontFamily: defaultExpenseCat === cat ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: defaultExpenseCat === cat ? colors.accent : colors.textPrimary }}>
                      {cat}
                    </Text>
                    {defaultExpenseCat === cat && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                ))}

              {activeModal === 'incomeCat' &&
                INCOME_CATEGORIES.map((cat) => (
                  <Pressable key={cat} onPress={() => { setDefaultIncomeCat(cat); handleSavePreference('defaultIncomeCategory', cat); }} style={[styles.optionItem, { borderBottomColor: colors.border }]}>
                    <Text style={{ fontFamily: defaultIncomeCat === cat ? typography.bodySemiBold.fontFamily : typography.body.fontFamily, color: defaultIncomeCat === cat ? colors.accent : colors.textPrimary }}>
                      {cat}
                    </Text>
                    {defaultIncomeCat === cat && <Ionicons name="checkmark" size={20} color={colors.accent} />}
                  </Pressable>
                ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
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
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalContent: { paddingBottom: 32, overflow: 'hidden' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 0.5 },
  closeBtn: { padding: 4 },
  optionItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 16, borderBottomWidth: 0.5 },
});

export default FinancePreferencesScreen;
