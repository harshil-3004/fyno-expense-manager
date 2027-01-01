import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  ScrollView,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Pressable,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { createExpense } from '../../redux/slices/expenseSlice';
import { showToast } from '../../redux/slices/uiSlice';
import Button from '../../components/ui/Button';
import CategoryChip from '../../components/ui/CategoryChip';
import ReceiptItemsList from '../../components/receipt/ReceiptItemsList';
import { CATEGORIES } from '../../constants/categories';
import { Ionicons } from '@expo/vector-icons';

const ReceiptReviewScreen = ({ route, navigation }) => {
  const { receiptData } = route.params || {};
  const { colors, spacing, typography, borderRadius, fontSize } = useTheme();
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);

  // Editable Form States
  const [title, setTitle] = useState(receiptData?.title || '');
  const [amount, setAmount] = useState(receiptData?.amount ? String(receiptData.amount) : '');
  const [date, setDate] = useState(receiptData?.date ? receiptData.date.split('T')[0] : new Date().toISOString().split('T')[0]);
  const [category, setCategory] = useState(receiptData?.category || 'other');
  const [paymentMethod, setPaymentMethod] = useState(receiptData?.paymentMethod || '');
  const [notes, setNotes] = useState(receiptData?.notes || '');
  const [items] = useState(receiptData?.items || []);
  const [loading, setLoading] = useState(false);

  // Field validation issues (highlighting fields that AI might have failed to extract)
  const warnings = [];
  if (!title.trim()) warnings.push('title');
  if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) warnings.push('amount');
  if (!date || isNaN(Date.parse(date))) warnings.push('date');

  const currency = user?.currency || 'INR';
  const currencySymbols = { INR: '₹', USD: '$', EUR: '€', GBP: '£', JPY: '¥', AUD: 'A$', CAD: 'C$', SGD: 'S$', AED: 'د.إ' };
  const sym = currencySymbols[currency] || '₹';

  const handleSave = async () => {
    if (warnings.length > 0) {
      Alert.alert(
        'Incomplete Fields',
        'Please fix the highlighted fields before saving the expense.',
        [{ text: 'OK' }]
      );
      return;
    }

    setLoading(true);
    try {
      const categoryObj = CATEGORIES.find((c) => c.id === category);
      await dispatch(
        createExpense({
          title: title.trim() || categoryObj?.label || 'Expense',
          amount: parseFloat(amount),
          category,
          notes: notes.trim(),
          date: new Date(date).toISOString(),
          source: 'receipt',
          paymentMethod: paymentMethod.trim() || undefined,
          items: items.length > 0 ? items : undefined,
        })
      ).unwrap();

      dispatch(showToast({ message: 'Expense saved successfully! 🚀', type: 'success' }));
      // Pop all scanner screens and return to transaction dashboard
      navigation.navigate('Tabs', { screen: 'Pulse' });
    } catch (err) {
      dispatch(showToast({ message: err || 'Failed to save expense', type: 'error' }));
    } finally {
      setLoading(false);
    }
  };

  const handleDiscard = () => {
    Alert.alert(
      'Discard Receipt?',
      'Are you sure you want to discard this receipt draft?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Discard', style: 'destructive', onPress: () => navigation.navigate('Tabs', { screen: 'Pulse' }) },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View style={{ flex: 1, paddingTop: insets.top }}>
        
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: spacing.xl, paddingVertical: spacing.base }]}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily }]}>
            Review Expense
          </Text>
          <Pressable onPress={handleDiscard} style={styles.discardTextBtn}>
            <Text style={[styles.discardText, { color: colors.danger, fontFamily: typography.bodyMedium.fontFamily }]}>
              Discard
            </Text>
          </Pressable>
        </View>

        {/* Scrollable form */}
        <ScrollView
          contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: spacing.xl }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Amount Field (Large display) */}
          <View style={styles.amountContainer}>
            <Text style={[styles.amountLabel, { color: colors.textSecondary, fontFamily: typography.bodyMedium.fontFamily }]}>
              Amount
            </Text>
            <View style={[
              styles.amountInputRow,
              warnings.includes('amount') && { borderBottomColor: colors.danger }
            ]}>
              <Text style={[styles.currencySymbol, { color: colors.textSecondary, fontFamily: typography.amount.fontFamily }]}>
                {sym}
              </Text>
              <TextInput
                value={amount}
                onChangeText={(text) => setAmount(text.replace(/[^0-9.]/g, ''))}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={[styles.amountInput, { color: colors.textPrimary, fontFamily: typography.amountLarge.fontFamily }]}
              />
            </View>
            {warnings.includes('amount') && (
              <Text style={[styles.warningText, { color: colors.danger }]}>* Please enter a valid amount</Text>
            )}
          </View>

          {/* Title (Merchant) */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: typography.bodySemiBold.fontFamily }]}>
              Merchant / Title
            </Text>
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="e.g. Starbucks, Walmart"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  color: colors.textPrimary,
                  borderColor: warnings.includes('title') ? colors.danger : colors.border,
                  borderRadius: borderRadius.lg,
                  padding: spacing.base,
                },
              ]}
            />
            {warnings.includes('title') && (
              <Text style={[styles.warningText, { color: colors.danger }]}>* Merchant title is required</Text>
            )}
          </View>

          {/* Date */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: typography.bodySemiBold.fontFamily }]}>
              Date
            </Text>
            <View style={[
              styles.dateInputWrapper,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: warnings.includes('date') ? colors.danger : colors.border,
                borderRadius: borderRadius.lg,
              }
            ]}>
              <Ionicons name="calendar-outline" size={20} color={colors.textSecondary} style={{ marginLeft: spacing.base }} />
              <TextInput
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                style={[styles.dateInput, { color: colors.textPrimary, fontFamily: typography.body.fontFamily, padding: spacing.base }]}
              />
            </View>
            {warnings.includes('date') && (
              <Text style={[styles.warningText, { color: colors.danger }]}>* Valid date (YYYY-MM-DD) is required</Text>
            )}
          </View>

          {/* Category Chips */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: typography.bodySemiBold.fontFamily, marginBottom: spacing.sm }]}>
              Category
            </Text>
            <View style={styles.chipGrid}>
              {CATEGORIES.map((cat) => (
                <CategoryChip
                  key={cat.id}
                  category={cat}
                  selected={category === cat.id}
                  onPress={() => setCategory(cat.id)}
                  size="md"
                />
              ))}
            </View>
          </View>

          {/* Payment Method */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: typography.bodySemiBold.fontFamily }]}>
              Payment Method
            </Text>
            <TextInput
              value={paymentMethod}
              onChangeText={setPaymentMethod}
              placeholder="e.g. Credit Card, Cash, UPI"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.textInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  borderRadius: borderRadius.lg,
                  padding: spacing.base,
                },
              ]}
            />
          </View>

          {/* Notes */}
          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary, fontFamily: typography.bodySemiBold.fontFamily }]}>
              Notes
            </Text>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="Add extra comments..."
              placeholderTextColor={colors.textMuted}
              multiline
              numberOfLines={3}
              style={[
                styles.textAreaInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  color: colors.textPrimary,
                  borderColor: colors.border,
                  borderRadius: borderRadius.lg,
                  padding: spacing.base,
                },
              ]}
            />
          </View>

          {/* Purchased Line Items (Collapsible List) */}
          <ReceiptItemsList items={items} currencySymbol={sym} />

        </ScrollView>

        {/* Action Buttons */}
        <View style={[styles.bottomBar, { paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing.base }]}>
          <View style={{ flexDirection: 'row', gap: spacing.base }}>
            <Button
              title="Retake"
              onPress={() => navigation.navigate('ReceiptScanner')}
              variant="secondary"
              style={{ flex: 1 }}
              icon={<Ionicons name="camera" size={18} color={colors.textPrimary} />}
            />
            <Button
              title="Save Expense"
              onPress={handleSave}
              variant="accent"
              loading={loading}
              style={{ flex: 2 }}
            />
          </View>
        </View>

      </View>
    </KeyboardAvoidingView>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 0.5,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
  },
  discardTextBtn: {
    paddingVertical: 4,
  },
  discardText: {
    fontSize: 15,
  },
  amountContainer: {
    alignItems: 'center',
    marginVertical: 20,
  },
  amountLabel: {
    fontSize: 13,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
    paddingHorizontal: 10,
    width: '60%',
    marginTop: 6,
  },
  currencySymbol: {
    fontSize: 32,
    marginRight: 4,
  },
  amountInput: {
    fontSize: 38,
    textAlign: 'center',
    minWidth: 100,
    fontWeight: 'bold',
  },
  inputGroup: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1.5,
    fontSize: 15,
  },
  dateInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  dateInput: {
    flex: 1,
    fontSize: 15,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  textAreaInput: {
    borderWidth: 1.5,
    fontSize: 15,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  warningText: {
    fontSize: 12,
    marginTop: 4,
    alignSelf: 'flex-start',
  },
  bottomBar: {
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
    paddingTop: 12,
  },
});

export default ReceiptReviewScreen;
