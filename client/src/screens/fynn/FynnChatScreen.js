import React, { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Keyboard,
  ActivityIndicator,
  Alert,
  Dimensions,
  Animated,
  Easing,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import { useTheme } from '../../theme';
import {
  fetchChatHistory,
  fetchFynnSummary,
  sendChatMessage,
  clearChatHistory,
  retryChatMessage,
  fetchSessions,
  createNewSession,
  renameSession,
  deleteSession,
  setSessionDraft,
  setSessionScrollOffset,
  removeLastFailedMessage,
  appendUserMessage,
  appendStreamChunk,
  finalizeStreamMessage,
} from '../../redux/slices/fynnSlice';
import { fetchExpenses } from '../../redux/slices/expenseSlice';
import { fetchIncomes } from '../../redux/slices/incomeSlice';

import FynnMessage from '../../components/fynn/FynnMessage';
import FynnTypingIndicator from '../../components/fynn/FynnTypingIndicator';
import FynnSuggestionChips from '../../components/fynn/FynnSuggestionChips';
import VoiceAssistantOverlay from '../../components/fynn/VoiceAssistantOverlay';
import VoiceService from '../../services/VoiceService';
import fynnService from '../../services/fynnService';

// Phase 6.2 Premium Fintech Aesthetic Colors
const customColors = {
  background: '#0B0F19',
  surface: '#171B27',
  accent: '#7C6CFF',
  accentDark: '#6050E0',
  textPrimary: '#FFFFFF',
  textSecondary: '#8A91A8',
  textMuted: '#5F677A',
  border: '#22283A',
  overlay: 'rgba(0, 0, 0, 0.75)',
  danger: '#EF4444',
  success: '#10B981',
};

const QUICK_SUGGESTIONS = [
  { label: '💰 Biggest expense', message: 'What is my biggest expense?' },
  { label: '📊 Monthly summary', message: 'Give me a monthly summary.' },
  { label: '🎯 Goal progress', message: 'How is my goal progress?' },
  { label: '🍔 Food spending', message: 'How much did I spend on food?' },
];

// Subcomponent: Suggestion Pill with Press Animation
const SuggestionPill = ({ label, message, onPress, fontFamily, fontSize }) => {
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    Animated.spring(scale, {
      toValue: 0.95,
      useNativeDriver: true,
    }).start();
  };

  const handlePressOut = () => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
    }).start();
  };

  return (
    <Pressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={() => onPress(message)}
      style={styles.pillWrapper}
    >
      <Animated.View
        style={[
          styles.suggestionPill,
          {
            backgroundColor: customColors.surface,
            borderColor: customColors.border,
            transform: [{ scale }],
          }
        ]}
      >
        <Text style={[styles.suggestionPillText, { fontFamily: fontFamily.medium, color: customColors.textPrimary, fontSize: fontSize.xs }]}>
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

// Subcomponent: Voice Waveform Recording visualizer
const VoiceWaveform = React.memo(() => {
  const anim1 = useRef(new Animated.Value(1)).current;
  const anim2 = useRef(new Animated.Value(1)).current;
  const anim3 = useRef(new Animated.Value(1)).current;
  const anim4 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const createAnim = (val, delay) => {
      return Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, {
            toValue: 2.5,
            duration: 350,
            useNativeDriver: true,
          }),
          Animated.timing(val, {
            toValue: 1,
            duration: 350,
            useNativeDriver: true,
          }),
        ])
      );
    };

    const l1 = createAnim(anim1, 0);
    const l2 = createAnim(anim2, 100);
    const l3 = createAnim(anim3, 200);
    const l4 = createAnim(anim4, 300);

    Animated.parallel([l1, l2, l3, l4]).start();

    return () => {
      l1.stop();
      l2.stop();
      l3.stop();
      l4.stop();
    };
  }, []);

  return (
    <View style={styles.waveformContainer}>
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: anim1 }] }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: anim2 }] }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: anim3 }] }]} />
      <Animated.View style={[styles.waveBar, { transform: [{ scaleY: anim4 }] }]} />
    </View>
  );
});

/**
 * Fynn Chat Screen
 * Full-screen premium minimal chat interface for Fynn AI companion
 */
const FynnChatScreen = () => {
  const { borderRadius, spacing, fontSize, fontFamily } = useTheme();
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef(null);

  const hasInitialScrolled = useRef(false);
  const isUserNearBottomRef = useRef(true);

  const {
    messages,
    loading,
    typing,
    suggestions,
    sessions,
    activeSession,
    drafts,
    scrollOffsets
  } = useSelector((state) => state.fynn);

  const [inputText, setInputText] = useState('');
  const [voiceOverlayVisible, setVoiceOverlayVisible] = useState(false);
  const [historyVisible, setHistoryVisible] = useState(false);
  const [searchText, setSearchText] = useState('');

  // Custom rename modal state
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renamingSessionId, setRenamingSessionId] = useState(null);
  const [renameTitleText, setRenameTitleText] = useState('');

  // Custom delete modal state
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingSession, setDeletingSession] = useState(null);

  // Custom long-press actions menu modal state
  const [optionsModalVisible, setOptionsModalVisible] = useState(false);
  const [selectedSession, setSelectedSession] = useState(null);

  // Inline recording states
  const [isRecording, setIsRecording] = useState(false);
  const [partialTranscript, setPartialTranscript] = useState('');
  const [voiceRecordingTimer, setVoiceRecordingTimer] = useState(0);
  const voiceTimerRef = useRef(null);

  // Animations
  const headerFadeAnim = useRef(new Animated.Value(0)).current;
  const welcomeAnim = useRef(new Animated.Value(messages.length > 0 ? 0 : 1)).current;
  const micPulseAnim = useRef(new Animated.Value(1)).current;

  // Sidebar history sliding options
  const sidebarAnim = useRef(new Animated.Value(0)).current;
  const [renderSidebar, setRenderSidebar] = useState(false);

  // Scroll Helper
  const scrollToBottom = useCallback((animated = true) => {
    if (flatListRef.current && messages.length > 0) {
      flatListRef.current.scrollToEnd({ animated });
    }
  }, [messages.length]);

  // Track near-bottom scroll position
  const handleScroll = useCallback((e) => {
    const { layoutMeasurement, contentOffset, contentSize } = e.nativeEvent;
    const paddingToBottom = 80;
    const isNearBottom = layoutMeasurement.height + contentOffset.y >= contentSize.height - paddingToBottom;
    isUserNearBottomRef.current = isNearBottom;

    if (activeSession) {
      dispatch(setSessionScrollOffset({ sessionId: activeSession._id, offset: contentOffset.y }));
    }
  }, [activeSession, dispatch]);

  // Fetch initial chat sessions and active conversation
  useEffect(() => {
    dispatch(fetchChatHistory());
    dispatch(fetchSessions());
    dispatch(fetchFynnSummary());
  }, [dispatch]);

  // Load draft for activeSession on change
  useEffect(() => {
    if (activeSession) {
      const savedDraft = drafts[activeSession._id] || '';
      setInputText(savedDraft);
    }
  }, [activeSession?._id]);

  // Reset scroll tracker if messages list is cleared
  useEffect(() => {
    if (messages.length === 0) {
      hasInitialScrolled.current = false;
      isUserNearBottomRef.current = true;
    }
  }, [messages]);

  // Auto-scroll to bottom when messages or typing changes (if near bottom)
  useEffect(() => {
    if (messages.length > 0 && flatListRef.current) {
      if (isUserNearBottomRef.current || !hasInitialScrolled.current) {
        const timer = setTimeout(() => {
          scrollToBottom(hasInitialScrolled.current);
          hasInitialScrolled.current = true;
        }, 60);
        return () => clearTimeout(timer);
      }
    }
  }, [messages.length, typing, scrollToBottom]);

  // Manual keyboard height tracking with instant focus boost for Android
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const lastKeyboardHeightRef = useRef(290);

  const handleInputFocus = useCallback(() => {
    if (keyboardHeight === 0) {
      setKeyboardHeight(lastKeyboardHeightRef.current);
      setTimeout(() => scrollToBottom(true), 100);
    }
  }, [keyboardHeight, scrollToBottom]);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';

    const showSub = Keyboard.addListener(showEvent, (e) => {
      if (e && e.endCoordinates && e.endCoordinates.height > 0) {
        const height = e.endCoordinates.height;
        lastKeyboardHeightRef.current = height;
        setKeyboardHeight(height);
      }
      setTimeout(() => scrollToBottom(true), 100);
    });

    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardHeight(0);
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [scrollToBottom]);

  // Header fade-in on mount
  useEffect(() => {
    Animated.timing(headerFadeAnim, {
      toValue: 1,
      duration: 400,
      useNativeDriver: true,
    }).start();
  }, []);

  // Smooth fade/collapse transition of the welcome state
  useEffect(() => {
    Animated.timing(welcomeAnim, {
      toValue: messages.length > 0 ? 0 : 1,
      duration: 350,
      useNativeDriver: false,
    }).start();
  }, [messages.length > 0]);

  // Mic pulse loop while recording
  useEffect(() => {
    let loop;
    if (isRecording) {
      loop = Animated.loop(
        Animated.sequence([
          Animated.timing(micPulseAnim, {
            toValue: 1.2,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(micPulseAnim, {
            toValue: 1.0,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      loop.start();
    } else {
      micPulseAnim.setValue(1);
    }
    return () => {
      if (loop) loop.stop();
    };
  }, [isRecording]);

  // Sidebar slide-from-right animation trigger
  useEffect(() => {
    if (historyVisible) {
      setRenderSidebar(true);
      Animated.timing(sidebarAnim, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(sidebarAnim, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.linear),
        useNativeDriver: true,
      }).start(() => {
        setRenderSidebar(false);
      });
    }
  }, [historyVisible]);

  const switchSession = useCallback(
    async (session) => {
      if (!session) return;
      if (activeSession) {
        dispatch(setSessionDraft({ sessionId: activeSession._id, draft: inputText }));
      }
      await dispatch(fetchChatHistory(session._id));
      dispatch(fetchSessions());
      setHistoryVisible(false);
      setSearchText('');
      isUserNearBottomRef.current = true;
      hasInitialScrolled.current = false;
    },
    [activeSession, inputText, dispatch]
  );

  const handleSend = useCallback(
    async (text) => {
      const messageText = (text || inputText).trim();
      if (!messageText) return;

      setInputText('');
      if (activeSession) {
        dispatch(setSessionDraft({ sessionId: activeSession._id, draft: '' }));
      }

      isUserNearBottomRef.current = true;
      setTimeout(() => scrollToBottom(true), 30);

      const generateUUID = () => {
        return 'text-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
          const r = (Math.random() * 16) | 0;
          const v = c === 'x' ? r : (r & 0x3) | 0x8;
          return v.toString(16);
        });
      };
      const requestId = generateUUID();

      // Append user message & streaming placeholder
      dispatch(appendUserMessage({ text: messageText, requestId }));

      await fynnService.chatStream(
        messageText,
        requestId,
        activeSession?._id,
        (chunk) => {
          dispatch(appendStreamChunk(chunk));
          if (isUserNearBottomRef.current) scrollToBottom(true);
        },
        (donePayload) => {
          dispatch(finalizeStreamMessage(donePayload));
          dispatch(fetchSessions());

          if (donePayload && (
            donePayload.intent === 'transaction_added' ||
            donePayload.intent === 'transaction_updated' ||
            donePayload.intent === 'transaction_deleted' ||
            donePayload.intent === 'transaction_cancelled'
          )) {
            dispatch(fetchExpenses({ sort: '-date', limit: 50 }));
            dispatch(fetchIncomes({ sort: '-date', limit: 50 }));
            dispatch(fetchFynnSummary());
          }
        }
      );
    },
    [dispatch, inputText, activeSession, scrollToBottom]
  );

  const handleSendVoiceMessage = useCallback(
    async (voiceText, requestId) => {
      const resultAction = await dispatch(
        sendChatMessage({
          messageText: voiceText,
          requestId,
          sessionId: activeSession?._id
        })
      );
      if (sendChatMessage.fulfilled.match(resultAction)) {
        const payload = resultAction.payload;
        dispatch(fetchSessions());
        if (payload && (
          payload.intent === 'transaction_added' ||
          payload.intent === 'transaction_updated' ||
          payload.intent === 'transaction_deleted' ||
          payload.intent === 'transaction_cancelled'
        )) {
          dispatch(fetchExpenses({ sort: '-date', limit: 50 }));
          dispatch(fetchIncomes({ sort: '-date', limit: 50 }));
          dispatch(fetchFynnSummary());
        }
        return payload;
      }
      throw new Error('Failed to send voice message');
    },
    [dispatch, activeSession]
  );

  const startVoiceRecording = () => {
    if (!VoiceService.isSupported()) {
      Alert.alert(
        'Voice Assistant Unavailable',
        'Voice features are not supported in standard Expo Go because they require a custom native module.\n\nUse a development client or run the application on Web to test voice functionality.',
        [{ text: 'OK' }]
      );
      return;
    }

    setPartialTranscript('');
    setVoiceRecordingTimer(0);
    setIsRecording(true);

    voiceTimerRef.current = setInterval(() => {
      setVoiceRecordingTimer(prev => prev + 1);
    }, 1000);

    VoiceService.startListening(
      (text) => {
        if (voiceTimerRef.current) {
          clearInterval(voiceTimerRef.current);
          voiceTimerRef.current = null;
        }
        setIsRecording(false);
        if (!text || text.trim() === '') {
          return;
        }
        setInputText(text);
        if (activeSession) {
          dispatch(setSessionDraft({ sessionId: activeSession._id, draft: text }));
        }
      },
      (error) => {
        console.error('[Composer Voice] STT Error:', error);
        if (voiceTimerRef.current) {
          clearInterval(voiceTimerRef.current);
          voiceTimerRef.current = null;
        }
        setIsRecording(false);
        Alert.alert('Voice Transcription Error', 'Failed to transcribe speech. Please try again.');
      },
      (state) => {
        if (state === 'idle') {
          if (voiceTimerRef.current) {
            clearInterval(voiceTimerRef.current);
            voiceTimerRef.current = null;
          }
          setIsRecording(false);
        }
      },
      (partialText) => {
        if (partialText) {
          setPartialTranscript(partialText);
        }
      }
    );
  };

  const stopVoiceRecording = () => {
    if (voiceTimerRef.current) {
      clearInterval(voiceTimerRef.current);
      voiceTimerRef.current = null;
    }
    VoiceService.finalizeListening();
    setIsRecording(false);
  };

  const handleAttachmentPress = useCallback(() => {
    Alert.alert(
      'Quick Actions',
      'Select an action to record transactions or scan documents:',
      [
        {
          text: 'Scan Receipt (OCR)',
          onPress: () => navigation.navigate('ReceiptReview'),
        },
        {
          text: 'Add Expense',
          onPress: () => navigation.navigate('AddTransaction', { type: 'expense' }),
        },
        {
          text: 'Add Income',
          onPress: () => navigation.navigate('AddTransaction', { type: 'income' }),
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  }, [navigation]);

  const handleSuggestionPress = useCallback(
    (suggestion) => {
      handleSend(suggestion);
    },
    [handleSend]
  );

  const lastSuggestions = suggestions || [];
  const renderMessage = useCallback(({ item }) => <FynnMessage message={item} customColors={customColors} />, []);

  // Welcome Header inside FlatList header - collapses smoothly
  const renderWelcomeHeader = () => {
    const welcomeHeight = welcomeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 290],
      extrapolate: 'clamp',
    });

    const welcomeOpacity = welcomeAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [0, 1],
      extrapolate: 'clamp',
    });

    return (
      <Animated.View style={[styles.welcomeWrapper, { height: welcomeHeight, opacity: welcomeOpacity }]}>
        <View style={styles.emptyWelcomeState}>
          <Image
            source={require('../../../assets/fynn_avatar.png')}
            style={styles.welcomeAvatarImage}
            resizeMode="contain"
          />
          <Text style={[styles.welcomeHeaderTitle, { fontFamily: fontFamily.bold, color: customColors.textPrimary }]}>
            How can I help today?
          </Text>
          <Text style={[styles.welcomeHeaderSubtitle, { fontFamily: fontFamily.regular, color: customColors.textSecondary }]}>
            Your AI finance companion
          </Text>

          {/* Quick Suggestions Pills */}
          <View style={styles.suggestionsPillGrid}>
            {QUICK_SUGGESTIONS.map((item, idx) => (
              <SuggestionPill
                key={`pill_${idx}`}
                label={item.label}
                message={item.message}
                onPress={handleSend}
                fontFamily={fontFamily}
                fontSize={fontSize}
              />
            ))}
          </View>
        </View>
      </Animated.View>
    );
  };

  // Grouping timeline sessions
  const groupSessions = useCallback((sessionsList) => {
    const groups = {
      today: [],
      yesterday: [],
      thisWeek: [],
      thisMonth: [],
      older: []
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const startOfWeek = new Date(today);
    startOfWeek.setDate(startOfWeek.getDate() - today.getDay());

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    sessionsList.forEach(session => {
      const itemDate = new Date(session.updatedAt || session.createdAt);
      const itemDay = new Date(itemDate.getFullYear(), itemDate.getMonth(), itemDate.getDate());

      if (itemDay.getTime() === today.getTime()) {
        groups.today.push(session);
      } else if (itemDay.getTime() === yesterday.getTime()) {
        groups.yesterday.push(session);
      } else if (itemDay >= startOfWeek) {
        groups.thisWeek.push(session);
      } else if (itemDay >= startOfMonth) {
        groups.thisMonth.push(session);
      } else {
        groups.older.push(session);
      }
    });

    return groups;
  }, []);

  const handleSessionLongPress = useCallback((session) => {
    setSelectedSession(session);
    setOptionsModalVisible(true);
  }, []);

  const filteredSessions = useMemo(() => {
    if (!searchText.trim()) return sessions;
    const query = searchText.toLowerCase().trim();
    return sessions.filter((s) => {
      const titleMatch = s.title?.toLowerCase().includes(query);
      const dateMatch = new Date(s.updatedAt || s.createdAt).toLocaleDateString().includes(query);
      const messageMatch = s.lastMessage?.toLowerCase().includes(query);
      return titleMatch || dateMatch || messageMatch;
    });
  }, [sessions, searchText]);

  const grouped = groupSessions(filteredSessions);

  if (loading && messages.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: customColors.background, justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={customColors.accent} />
        <Text style={{ marginTop: 12, color: customColors.textSecondary, fontFamily: fontFamily.medium, fontSize: fontSize.sm }}>
          Analyzing transactions...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: customColors.background }]}>
      <View style={[styles.chatArea, { paddingBottom: keyboardHeight }]}>
        {/* Redesigned Premium Compact Header */}
        <View style={[styles.header, { backgroundColor: customColors.surface, borderBottomColor: customColors.border, paddingTop: Math.max(insets.top, 16) }]}>
          <View style={styles.headerLeft}>
            <Pressable
              onPress={() => navigation.goBack()}
              style={({ pressed }) => [
                styles.headerGlassButton,
                { opacity: pressed ? 0.6 : 1, marginRight: 12 }
              ]}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={20} color={customColors.textPrimary} />
            </Pressable>
            <View style={styles.headerAvatar}>
              <Image
                source={require('../../../assets/fynn_avatar.png')}
                style={styles.headerAvatarImage}
                resizeMode="contain"
              />
            </View>
            <View style={{ flexShrink: 1, marginRight: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={[styles.headerTitleText, { color: customColors.textPrimary, fontFamily: fontFamily.bold, fontSize: fontSize.md }]} numberOfLines={1}>
                  Fynn
                </Text>
                <View style={[styles.aiBadge, { backgroundColor: customColors.accent + '15', borderColor: customColors.accent + '30' }]}>
                  <Text style={[styles.aiBadgeText, { color: customColors.accent, fontFamily: fontFamily.bold }]}>
                    AI
                  </Text>
                </View>
              </View>
              <Text style={[styles.headerSubtitleText, { color: customColors.textSecondary, fontFamily: fontFamily.medium, fontSize: 11 }]} numberOfLines={1}>
                {activeSession ? activeSession.title : 'Your AI Financial Companion'}
              </Text>
            </View>
          </View>

          <View style={styles.headerRight}>
            {/* History Button */}
            <Pressable
              onPress={() => {
                dispatch(fetchSessions());
                setHistoryVisible(true);
              }}
              style={({ pressed }) => [
                styles.headerGlassButton,
                { opacity: pressed ? 0.6 : 1 }
              ]}
              hitSlop={8}
            >
              <Ionicons name="time-outline" size={18} color={customColors.textPrimary} />
            </Pressable>

            {/* New Chat Button */}
            <Pressable
              onPress={async () => {
                const action = await dispatch(createNewSession());
                if (createNewSession.fulfilled.match(action)) {
                  setInputText('');
                }
              }}
              style={({ pressed }) => [
                styles.headerGlassButton,
                { opacity: pressed ? 0.6 : 1 }
              ]}
              hitSlop={8}
            >
              <Ionicons name="add-outline" size={18} color={customColors.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Message List */}
        <FlatList
          ref={flatListRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item, index) => item.id || item._id || `msg_${index}`}
          ListHeaderComponent={renderWelcomeHeader}
          contentContainerStyle={[
            styles.messagesList,
            messages.length === 0 && styles.emptyList,
          ]}
          style={styles.chatArea}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          removeClippedSubviews={Platform.OS === 'android'}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          ListFooterComponent={() => {
            const hasError = messages.length > 0 && messages[messages.length - 1].id.includes('error');
            const lastUserMsgObj = [...messages].reverse().find(m => m.sender === 'user');

            return (
              <View>
                {typing && <FynnTypingIndicator />}
                {!typing && hasError && lastUserMsgObj && (
                  <View style={[styles.errorBubbleContainer, { borderColor: customColors.border, backgroundColor: customColors.surface }]}>
                    <Text style={{ fontFamily: fontFamily.regular, fontSize: fontSize.xs, color: customColors.danger, textAlign: 'center', marginBottom: spacing.sm }}>
                      Message failed to send. What would you like to do?
                    </Text>

                    <View style={styles.errorActionsRow}>
                      <Pressable
                        onPress={async () => {
                          const generateUUID = () => {
                            return 'text-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
                              const r = (Math.random() * 16) | 0;
                              const v = c === 'x' ? r : (r & 0x3) | 0x8;
                              return v.toString(16);
                            });
                          };
                          const reqId = lastUserMsgObj.requestId || generateUUID();

                          dispatch(removeLastFailedMessage());
                          const resultAction = await dispatch(retryChatMessage({
                            messageText: lastUserMsgObj.text,
                            requestId: reqId
                          }));
                          if (retryChatMessage.fulfilled.match(resultAction)) {
                            const payload = resultAction.payload;
                            dispatch(fetchSessions());
                            if (payload && (
                              payload.intent === 'transaction_added' ||
                              payload.intent === 'transaction_updated' ||
                              payload.intent === 'transaction_deleted' ||
                              payload.intent === 'transaction_cancelled'
                            )) {
                              dispatch(fetchExpenses({ sort: '-date', limit: 50 }));
                              dispatch(fetchIncomes({ sort: '-date', limit: 50 }));
                              dispatch(fetchFynnSummary());
                            }
                          }
                        }}
                        style={[styles.errorActionButton, { backgroundColor: customColors.accent }]}
                      >
                        <Ionicons name="refresh-outline" size={14} color="#1A1A2E" />
                        <Text style={[styles.errorActionText, { color: '#1A1A2E', fontFamily: fontFamily.semiBold }]}>Retry</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          setInputText(lastUserMsgObj.text);
                          dispatch(removeLastFailedMessage());
                        }}
                        style={[styles.errorActionButton, { backgroundColor: customColors.border }]}
                      >
                        <Ionicons name="create-outline" size={14} color={customColors.textPrimary} />
                        <Text style={[styles.errorActionText, { color: customColors.textPrimary, fontFamily: fontFamily.medium }]}>Edit</Text>
                      </Pressable>

                      <Pressable
                        onPress={() => {
                          dispatch(removeLastFailedMessage());
                        }}
                        style={[styles.errorActionButton, { backgroundColor: customColors.danger + '15' }]}
                      >
                        <Ionicons name="trash-outline" size={14} color={customColors.danger} />
                        <Text style={[styles.errorActionText, { color: customColors.danger, fontFamily: fontFamily.medium }]}>Delete</Text>
                      </Pressable>
                    </View>
                  </View>
                )}
                {!typing && !hasError && lastSuggestions.length > 0 && messages.length > 0 && (
                  <FynnSuggestionChips
                    suggestions={lastSuggestions}
                    onPress={handleSuggestionPress}
                    customColors={customColors}
                  />
                )}
              </View>
            );
          }}
        />

        {/* Composer Area */}
        <View style={[styles.floatingComposerContainer, { paddingBottom: keyboardHeight > 0 ? 60 : Math.max(insets.bottom, 8) }]}>
          <View style={[styles.floatingComposer, { backgroundColor: 'rgba(23, 27, 39, 0.95)', borderColor: customColors.border }]}>
            {isRecording ? (
              <View style={styles.recordingRow}>
                <Animated.View style={[styles.recordingIndicator, { transform: [{ scale: micPulseAnim }] }]} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.recordingText, { color: customColors.textSecondary, fontFamily: fontFamily.medium, fontSize: fontSize.xs }]} numberOfLines={1}>
                    {partialTranscript || 'Listening...'}
                  </Text>
                </View>
                <Text style={[styles.recordingTimerText, { color: customColors.textMuted, fontFamily: fontFamily.medium }]}>
                  {String(Math.floor(voiceRecordingTimer / 60)).padStart(2, '0')}:{String(voiceRecordingTimer % 60).padStart(2, '0')}
                </Text>
                <VoiceWaveform />
                <Pressable
                  onPress={stopVoiceRecording}
                  style={styles.recordingMicStopBtn}
                  hitSlop={8}
                >
                  <Ionicons name="stop" size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            ) : (
              <View style={styles.inputRow}>
                {/* Left Attachment / Quick Action Button */}
                <Pressable
                  onPress={handleAttachmentPress}
                  style={({ pressed }) => [
                    styles.composerIconButton,
                    { opacity: pressed ? 0.6 : 1 }
                  ]}
                  hitSlop={6}
                >
                  <Ionicons name="attach-outline" size={22} color={customColors.textSecondary} />
                </Pressable>

                {/* Center Text Input */}
                <TextInput
                  style={[
                    styles.composerInput,
                    {
                      color: customColors.textPrimary,
                      fontFamily: fontFamily.regular,
                      fontSize: fontSize.sm,
                    },
                  ]}
                  placeholder="Ask Fynn anything..."
                  placeholderTextColor={customColors.textMuted}
                  value={inputText}
                  onChangeText={(text) => {
                    setInputText(text);
                    if (activeSession) {
                      dispatch(setSessionDraft({ sessionId: activeSession._id, draft: text }));
                    }
                  }}
                  onFocus={handleInputFocus}
                  multiline
                  maxLength={1000}
                  textAlignVertical="center"
                  includeFontPadding={false}
                />

                {/* Right Action Button Container */}
                {inputText.trim().length > 0 ? (
                  <Pressable
                    onPress={() => handleSend()}
                    style={({ pressed }) => [
                      styles.composerIconButton,
                      styles.sendButton,
                      { opacity: pressed ? 0.8 : 1 }
                    ]}
                    hitSlop={6}
                  >
                    <Ionicons name="send" size={15} color="#0B0F19" />
                  </Pressable>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    {/* Headset Voice Agent button */}
                    <Pressable
                      onPress={() => {
                        if (VoiceService.isSupported()) {
                          setVoiceOverlayVisible(true);
                        } else {
                          Alert.alert(
                            'Voice Assistant Unavailable',
                            'Voice features are not supported in standard Expo Go because they require a custom native module.\n\nUse a development client or run the application on Web to test voice functionality.',
                            [{ text: 'OK' }]
                          );
                        }
                      }}
                      style={({ pressed }) => [
                        styles.composerIconButton,
                        { opacity: pressed ? 0.6 : 1 }
                      ]}
                      hitSlop={6}
                    >
                      <Ionicons name="headset-outline" size={20} color={customColors.textSecondary} />
                    </Pressable>

                    {/* Microphone button */}
                    <Pressable
                      onPress={startVoiceRecording}
                      onLongPress={() => {
                        if (VoiceService.isSupported()) setVoiceOverlayVisible(true);
                      }}
                      style={({ pressed }) => [
                        styles.composerIconButton,
                        styles.micButton,
                        { opacity: pressed ? 0.8 : 1 }
                      ]}
                      hitSlop={6}
                    >
                      <Ionicons name="mic-outline" size={20} color={customColors.textPrimary} />
                    </Pressable>
                  </View>
                )}
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Right Sidebar History Panel */}
      {renderSidebar && (
        <View style={StyleSheet.absoluteFill}>
          {/* Backdrop */}
          <Animated.View
            style={[
              StyleSheet.absoluteFill,
              {
                backgroundColor: '#000000',
                opacity: sidebarAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 0.6],
                }),
              },
            ]}
          >
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setHistoryVisible(false)} />
          </Animated.View>

          {/* Sidebar Drawer */}
          <Animated.View
            style={[
              styles.sidebarContainer,
              {
                backgroundColor: customColors.surface,
                borderLeftColor: customColors.border,
                transform: [
                  {
                    translateX: sidebarAnim.interpolate({
                      inputRange: [0, 1],
                      outputRange: [Dimensions.get('window').width * 0.8, 0],
                    }),
                  },
                ],
              },
            ]}
          >
            {/* Sidebar Header */}
            <View style={[styles.sidebarHeader, { paddingTop: Math.max(insets.top, 16) }]}>
              <Text style={[styles.sidebarTitle, { color: customColors.textPrimary, fontFamily: fontFamily.bold }]}>
                Conversation History
              </Text>
              <Pressable
                onPress={() => setHistoryVisible(false)}
                style={styles.sidebarCloseButton}
                hitSlop={8}
              >
                <Ionicons name="close" size={22} color={customColors.textSecondary} />
              </Pressable>
            </View>

            {/* Search Box */}
            <View style={styles.sidebarSearchContainer}>
              <View style={[styles.searchBarWrapper, { borderColor: customColors.border, backgroundColor: customColors.background }]}>
                <Ionicons name="search-outline" size={16} color={customColors.textMuted} style={{ marginRight: 8 }} />
                <TextInput
                  style={{ flex: 1, color: customColors.textPrimary, fontFamily: fontFamily.regular, fontSize: fontSize.xs, padding: 0 }}
                  placeholder="Search threads..."
                  placeholderTextColor={customColors.textMuted}
                  value={searchText}
                  onChangeText={setSearchText}
                />
                {searchText.length > 0 && (
                  <Pressable onPress={() => setSearchText('')}>
                    <Ionicons name="close-circle" size={16} color={customColors.textMuted} />
                  </Pressable>
                )}
              </View>
            </View>

            {/* Grouped Lists */}
            <FlatList
              data={Object.keys(grouped).filter(key => grouped[key].length > 0)}
              keyExtractor={(item) => item}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 40, paddingHorizontal: 16 }}
              renderItem={({ item: groupKey }) => {
                const labelMap = {
                  today: 'Today',
                  yesterday: 'Yesterday',
                  thisWeek: 'Earlier This Week',
                  thisMonth: 'Earlier This Month',
                  older: 'Older'
                };

                return (
                  <View style={{ marginBottom: 16 }}>
                    <Text style={[styles.historyGroupTitle, { color: customColors.accent, fontFamily: fontFamily.semiBold }]}>
                      {labelMap[groupKey]}
                    </Text>

                    {grouped[groupKey].map((s) => {
                      const isActive = activeSession && activeSession._id === s._id;

                      return (
                        <Pressable
                          key={s._id}
                          onPress={() => switchSession(s)}
                          onLongPress={() => handleSessionLongPress(s)}
                          style={({ pressed }) => [
                            styles.historyItemCard,
                            {
                              backgroundColor: isActive ? 'rgba(124, 108, 255, 0.15)' : customColors.surface,
                              borderColor: isActive ? customColors.accent : customColors.border,
                              borderRadius: borderRadius.md,
                              opacity: pressed ? 0.8 : 1,
                              paddingVertical: 14,
                              paddingHorizontal: 16,
                            }
                          ]}
                        >
                          <Text style={{ fontFamily: fontFamily.bold, fontSize: fontSize.sm, color: customColors.textPrimary }} numberOfLines={1}>
                            {s.title || 'New Conversation'}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                );
              }}
              ListEmptyComponent={() => (
                <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                  <Ionicons name="chatbubbles-outline" size={28} color={customColors.textMuted} />
                  <Text style={{ fontFamily: fontFamily.medium, fontSize: fontSize.xs, color: customColors.textMuted, marginTop: 8 }}>
                    No conversations found.
                  </Text>
                </View>
              )}
            />
          </Animated.View>
        </View>
      )}

      {/* Options Modal */}
      {optionsModalVisible && (
        <View style={styles.inlineModalContainer}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOptionsModalVisible(false)} />
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContent}>
              <Text style={{ fontFamily: fontFamily.bold, fontSize: fontSize.md, color: customColors.textPrimary, marginBottom: spacing.md, textAlign: 'center' }}>
                {selectedSession ? (selectedSession.title || 'Conversation') : 'Conversation Options'}
              </Text>

              <View style={{ gap: 10, marginBottom: spacing.md }}>
                <Pressable
                  onPress={() => {
                    setOptionsModalVisible(false);
                    if (selectedSession) {
                      setRenamingSessionId(selectedSession._id);
                      setRenameTitleText(selectedSession.title || '');
                      setRenameModalVisible(true);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.optionButtonRow,
                    {
                      backgroundColor: pressed ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                      borderColor: customColors.border,
                      borderRadius: 12,
                    }
                  ]}
                >
                  <Ionicons name="create-outline" size={18} color={customColors.accent} />
                  <Text style={{ fontFamily: fontFamily.medium, fontSize: fontSize.sm, color: customColors.textPrimary, marginLeft: 12 }}>
                    Rename Conversation
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setOptionsModalVisible(false);
                    if (selectedSession) {
                      setDeletingSession(selectedSession);
                      setDeleteModalVisible(true);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.optionButtonRow,
                    {
                      backgroundColor: pressed ? 'rgba(255, 255, 255, 0.04)' : 'transparent',
                      borderColor: customColors.border,
                      borderRadius: 12,
                    }
                  ]}
                >
                  <Ionicons name="trash-outline" size={18} color={customColors.danger} />
                  <Text style={{ fontFamily: fontFamily.medium, fontSize: fontSize.sm, color: customColors.danger, marginLeft: 12 }}>
                    Delete Conversation
                  </Text>
                </Pressable>
              </View>

              <Pressable
                onPress={() => setOptionsModalVisible(false)}
                style={({ pressed }) => [
                  styles.modalCancelButtonStretched,
                  {
                    backgroundColor: customColors.border,
                    opacity: pressed ? 0.8 : 1,
                  }
                ]}
              >
                <Text style={{ fontFamily: fontFamily.medium, fontSize: fontSize.sm, color: customColors.textSecondary }}>Cancel</Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}

      {/* Rename Modal */}
      {renameModalVisible && (
        <View style={styles.inlineModalContainer}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setRenameModalVisible(false)} />
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContent}>
              <Text style={{ fontFamily: fontFamily.bold, fontSize: fontSize.lg, color: customColors.textPrimary, marginBottom: spacing.md, textAlign: 'center' }}>
                Rename Conversation
              </Text>
              <TextInput
                style={[
                  styles.modalInput,
                  {
                    borderColor: customColors.border,
                    backgroundColor: customColors.background,
                    color: customColors.textPrimary,
                    fontFamily: fontFamily.regular,
                    fontSize: fontSize.sm,
                  }
                ]}
                value={renameTitleText}
                onChangeText={setRenameTitleText}
                placeholder="Enter new title..."
                placeholderTextColor={customColors.textMuted}
                autoFocus
              />
              <View style={styles.modalButtonRow}>
                <Pressable
                  onPress={() => setRenameModalVisible(false)}
                  style={({ pressed }) => [
                    styles.modalButton,
                    {
                      backgroundColor: customColors.border,
                      opacity: pressed ? 0.8 : 1,
                    }
                  ]}
                >
                  <Text style={{ fontFamily: fontFamily.medium, fontSize: fontSize.sm, color: customColors.textSecondary }}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (renameTitleText.trim() && renamingSessionId) {
                      dispatch(renameSession({ id: renamingSessionId, title: renameTitleText.trim() }));
                      setRenameModalVisible(false);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.modalButton,
                    {
                      backgroundColor: customColors.accent,
                      opacity: pressed ? 0.8 : 1,
                    }
                  ]}
                >
                  <Text style={{ fontFamily: fontFamily.bold, fontSize: fontSize.sm, color: '#FFFFFF' }}>Rename</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Delete Modal */}
      {deleteModalVisible && (
        <View style={styles.inlineModalContainer}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setDeleteModalVisible(false)} />
          <View style={styles.modalBackdrop}>
            <View style={styles.modalContent}>
              <Text style={{ fontFamily: fontFamily.bold, fontSize: fontSize.lg, color: customColors.textPrimary, marginBottom: spacing.xs, textAlign: 'center' }}>
                Delete Conversation?
              </Text>
              <Text style={{ fontFamily: fontFamily.regular, fontSize: fontSize.xs, color: customColors.textSecondary, marginBottom: spacing.xl, lineHeight: 18, textAlign: 'center' }}>
                Are you sure you want to delete this conversation and all its messages? This action cannot be undone.
              </Text>
              <View style={styles.modalButtonRow}>
                <Pressable
                  onPress={() => setDeleteModalVisible(false)}
                  style={({ pressed }) => [
                    styles.modalButton,
                    {
                      backgroundColor: customColors.border,
                      opacity: pressed ? 0.8 : 1,
                    }
                  ]}
                >
                  <Text style={{ fontFamily: fontFamily.medium, fontSize: fontSize.sm, color: customColors.textSecondary }}>Cancel</Text>
                </Pressable>
                <Pressable
                  onPress={() => {
                    if (deletingSession) {
                      dispatch(deleteSession(deletingSession._id));
                      setDeleteModalVisible(false);
                      setDeletingSession(null);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.modalButton,
                    {
                      backgroundColor: customColors.danger,
                      opacity: pressed ? 0.8 : 1,
                    }
                  ]}
                >
                  <Text style={{ fontFamily: fontFamily.bold, fontSize: fontSize.sm, color: '#FFFFFF' }}>Delete</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}

      {/* Voice Assistant Overlay */}
      <VoiceAssistantOverlay
        visible={voiceOverlayVisible}
        onClose={() => setVoiceOverlayVisible(false)}
        onSendVoiceMessage={handleSendVoiceMessage}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerGlassButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerAvatar: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  headerAvatarImage: {
    width: 36,
    height: 36,
  },
  headerTitleText: {
    letterSpacing: 0.3,
  },
  headerSubtitleText: {
    marginTop: 1,
    letterSpacing: 0.2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  aiBadge: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 5,
    borderWidth: 0.5,
  },
  aiBadgeText: {
    fontSize: 9,
    letterSpacing: 0.5,
  },
  chatArea: {
    flex: 1,
  },
  messagesList: {
    paddingVertical: 16,
  },
  emptyList: {
    flexGrow: 1,
  },
  welcomeWrapper: {
    overflow: 'hidden',
    justifyContent: 'center',
  },
  emptyWelcomeState: {
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingTop: 16,
  },
  welcomeAvatarImage: {
    width: 54,
    height: 54,
    marginBottom: 10,
  },
  welcomeHeaderTitle: {
    fontSize: 18,
    marginBottom: 6,
  },
  welcomeHeaderSubtitle: {
    fontSize: 13,
    marginBottom: 20,
  },
  suggestionsPillGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    paddingHorizontal: 8,
  },
  pillWrapper: {
    alignSelf: 'flex-start',
  },
  suggestionPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1,
  },
  suggestionPillText: {
    letterSpacing: 0.1,
  },
  floatingComposerContainer: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  floatingComposer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 26,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minHeight: 52,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    elevation: 3,
  },
  inputRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  composerInput: {
    flex: 1,
    paddingTop: Platform.OS === 'ios' ? 8 : 4,
    paddingBottom: Platform.OS === 'ios' ? 8 : 4,
    paddingHorizontal: 8,
    minHeight: 24,
    maxHeight: 120,
    textAlignVertical: 'center',
  },
  composerIconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendButton: {
    backgroundColor: '#7C6CFF',
  },
  micButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  recordingRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordingIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF4A4A',
    marginRight: 8,
  },
  recordingText: {
    flex: 1,
    fontStyle: 'italic',
  },
  recordingMicStopBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FF4A4A',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  waveformContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 24,
    gap: 3,
    paddingHorizontal: 4,
  },
  waveBar: {
    width: 3,
    height: 10,
    backgroundColor: '#FF4A4A',
    borderRadius: 1.5,
  },
  errorBubbleContainer: {
    padding: 16,
    marginHorizontal: 16,
    marginVertical: 8,
    borderWidth: 0.5,
    borderRadius: 8,
  },
  errorActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
    gap: 8,
  },
  errorActionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 6,
    gap: 6,
  },
  errorActionText: {
    fontSize: 11,
    letterSpacing: 0.3,
  },
  searchBarContainer: {
    marginBottom: 16,
  },
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  historyGroupTitle: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
    marginTop: 8,
  },
  historyItemCard: {
    padding: 12,
    borderWidth: 1,
    marginBottom: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(5, 8, 16, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '88%',
    maxWidth: 340,
    padding: 24,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#22283A',
    backgroundColor: '#171B27',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
  },
  modalInput: {
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 20,
    height: 48,
  },
  modalButtonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
    width: '100%',
  },
  modalButton: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCancelButtonStretched: {
    height: 44,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'stretch',
    marginTop: 8,
  },
  optionButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
  },
  recordingTimerText: {
    fontSize: 11,
    marginRight: 8,
    letterSpacing: 0.5,
  },
  inlineModalContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 1000,
    elevation: 1000,
  },
  sidebarContainer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: Dimensions.get('window').width * 0.8,
    borderLeftWidth: 1,
    zIndex: 999,
    elevation: 999,
  },
  sidebarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 0.5,
    borderBottomColor: '#22283A',
  },
  sidebarTitle: {
    fontSize: 16,
  },
  sidebarCloseButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sidebarSearchContainer: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
});

export default FynnChatScreen;
