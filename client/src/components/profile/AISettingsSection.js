import React, { useState } from 'react';
import { View, Text, StyleSheet, Switch, Alert } from 'react-native';
import { useDispatch } from 'react-redux';
import { useTheme } from '../../theme';
import { clearChatHistory } from '../../redux/slices/fynnSlice';
import { showToast } from '../../redux/slices/uiSlice';
import ProfileCard, { triggerHaptic } from './ProfileCard';

const AISettingsSection = ({ user }) => {
  const { colors, typography, fontSize } = useTheme();
  const dispatch = useDispatch();

  // AI Assistant States
  const [enableAI, setEnableAI] = useState(user?.aiPrefs?.enableAI ?? true);
  const [voiceMode, setVoiceMode] = useState(user?.aiPrefs?.voiceMode ?? false);
  const [smartCategorization, setSmartCategorization] = useState(user?.aiPrefs?.smartCategorization ?? true);
  const [autoInsights, setAutoInsights] = useState(user?.aiPrefs?.autoInsights ?? true);

  // AI Privacy States
  const [rememberConvos, setRememberConvos] = useState(user?.aiPrefs?.rememberConvos ?? true);
  const [saveHistory, setSaveHistory] = useState(user?.aiPrefs?.saveHistory ?? true);

  const handleToggle = (setter, label, value) => {
    triggerHaptic('light');
    setter(value);
    dispatch(showToast({ message: `${label} ${value ? 'enabled ✨' : 'disabled'}`, type: 'info' }));
  };

  const handleClearHistory = () => {
    triggerHaptic('warning');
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
        AI ASSISTANT & PRIVACY
      </Text>

      {/* Group 1: AI Assistant */}
      <Text style={[styles.subGroupHeader, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs - 1, color: colors.accent }]}>
        AI ASSISTANT
      </Text>

      <View style={styles.cardGroup}>
        <ProfileCard
          icon="sparkles-outline"
          iconBg="rgba(129, 140, 248, 0.15)"
          iconColor="#818CF8"
          title="Enable AI Assistant"
          subtitle="Fynn personal financial intelligence"
          rightComponent={
            <Switch
              value={enableAI}
              onValueChange={(val) => handleToggle(setEnableAI, 'AI Assistant', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        <ProfileCard
          icon="mic-outline"
          iconBg="rgba(236, 72, 153, 0.15)"
          iconColor="#EC4899"
          title="Voice Assistant Mode"
          subtitle="Speak with Fynn via voice input"
          rightComponent={
            <Switch
              value={voiceMode}
              disabled={!enableAI}
              onValueChange={(val) => handleToggle(setVoiceMode, 'Voice Mode', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        <ProfileCard
          icon="pricetag-outline"
          iconBg="rgba(16, 185, 129, 0.15)"
          iconColor="#10B981"
          title="Smart Categorization"
          subtitle="Auto-detect expense & income tags"
          rightComponent={
            <Switch
              value={smartCategorization}
              disabled={!enableAI}
              onValueChange={(val) => handleToggle(setSmartCategorization, 'Smart Categorization', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />

        <ProfileCard
          icon="bulb-outline"
          iconBg="rgba(245, 158, 11, 0.15)"
          iconColor="#F59E0B"
          title="Auto Insights"
          subtitle="Proactive spending alerts & advice"
          rightComponent={
            <Switch
              value={autoInsights}
              disabled={!enableAI}
              onValueChange={(val) => handleToggle(setAutoInsights, 'Auto Insights', val)}
              trackColor={{ false: colors.border, true: colors.accent }}
            />
          }
        />
      </View>

      {/* Group 2: AI Privacy */}
      <Text style={[styles.subGroupHeader, { fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs - 1, color: colors.accent, marginTop: 12 }]}>
        AI PRIVACY & MEMORY
      </Text>

      <View style={styles.cardGroup}>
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
      </View>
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
  subGroupHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
    paddingLeft: 4,
    fontWeight: '700',
  },
  cardGroup: {},
});

export default AISettingsSection;
