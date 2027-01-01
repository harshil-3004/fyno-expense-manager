import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, Alert, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { clearChatHistory } from '../../redux/slices/fynnSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard from '../../components/profile/ProfileCard';

const AIPrivacyScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { user } = useSelector((state) => state.auth);

  const [rememberConvos, setRememberConvos] = useState(user?.aiPrefs?.rememberConvos ?? true);
  const [saveHistory, setSaveHistory] = useState(user?.aiPrefs?.saveHistory ?? true);

  const handleToggle = (setter, label, value) => {
    setter(value);
    dispatch(showToast({ message: `${label} ${value ? 'enabled ✨' : 'disabled'}`, type: 'info' }));
  };

  const handleClearHistory = () => {
    Alert.alert(
      'Clear AI History',
      'Are you sure you want to delete all Fynn chat history? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete History',
          style: 'destructive',
          onPress: () => {
            dispatch(clearChatHistory()).then((res) => {
              if (!res.error) {
                dispatch(showToast({ message: 'AI Chat History cleared 🧹', type: 'success' }));
              }
            });
          },
        },
      ]
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          AI Privacy & Memory
        </Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }}>
        <ProfileCard
          icon="hardware-chip-outline"
          iconBg="rgba(139, 92, 246, 0.15)"
          iconColor="#8B5CF6"
          title="Remember Conversations"
          subtitle="Retain financial context across chats"
          rightComponent={
            <Switch
              value={rememberConvos}
              onValueChange={(val) => handleToggle(setRememberConvos, 'AI Memory', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        <ProfileCard
          icon="time-outline"
          iconBg="rgba(14, 165, 233, 0.15)"
          iconColor="#0EA5E9"
          title="Save Chat History"
          subtitle="Store past session logs securely"
          rightComponent={
            <Switch
              value={saveHistory}
              onValueChange={(val) => handleToggle(setSaveHistory, 'Save Chat History', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        <ProfileCard
          icon="trash-outline"
          iconBg="rgba(239, 68, 68, 0.15)"
          iconColor="#EF4444"
          title="Delete AI History"
          subtitle="Permanently erase all chat memory"
          isDanger
          onPress={handleClearHistory}
        />
      </ScrollView>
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
});

export default AIPrivacyScreen;
