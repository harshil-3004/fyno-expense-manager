import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  AppState,
  Platform,
} from 'react-native';
import { BlurView } from 'expo-blur';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  withSequence,
  withSpring,
  Easing,
  cancelAnimation,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch } from 'react-redux';
import { createExpense } from '../../redux/slices/expenseSlice';
import { createIncome } from '../../redux/slices/incomeSlice';
import VoiceService from '../../services/VoiceService';
import fynnService from '../../services/fynnService';
import normalizeFinanceTranscript from '../../services/voice/financeNormalizer';
import parseLocalFinanceCommand from '../../services/voice/localFinanceParser';

/**
 * Speech Queue & Lock Manager for Sentence-Level TTS Streaming
 */
class SpeechQueueManager {
  constructor() {
    this.queue = [];
    this.isSpeaking = false;
    this.ttsStartTime = null;
  }

  enqueue(sentence, onStart, onComplete) {
    if (!sentence || sentence.trim() === '') return;
    this.queue.push({ sentence: sentence.trim(), onStart, onComplete });
    this.processNext();
  }

  processNext() {
    if (this.isSpeaking || this.queue.length === 0) return;

    this.isSpeaking = true;
    const item = this.queue.shift();

    if (!this.ttsStartTime) {
      this.ttsStartTime = Date.now();
    }

    const cleanText = item.sentence
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1F6D0}-\u{1F6FF}]/gu, '')
      .replace(/[\uD800-\uDBFF][\uDC00-\uDFFF]/g, '')
      .replace(/[\u2600-\u27BF]/g, '')
      .trim();

    if (!cleanText) {
      this.isSpeaking = false;
      if (item.onComplete && this.queue.length === 0) {
        item.onComplete();
      } else {
        this.processNext();
      }
      return;
    }

    VoiceService.speak(
      cleanText,
      () => {
        if (item.onStart) item.onStart();
      },
      () => {
        this.isSpeaking = false;
        if (item.onComplete && this.queue.length === 0) {
          item.onComplete();
        } else {
          this.processNext();
        }
      },
      (err) => {
        console.error('[SpeechQueueManager] TTS Error:', err);
        this.isSpeaking = false;
        if (item.onComplete && this.queue.length === 0) {
          item.onComplete();
        } else {
          this.processNext();
        }
      }
    );
  }

  clear() {
    this.queue = [];
    this.isSpeaking = false;
    this.ttsStartTime = null;
    VoiceService.cancelSpeech();
  }
}

const COLORS = {
  bg: '#0B1020',
  primaryGlow: '#5EA0FF',
  secondaryGlow: '#8B7CFF',
  accentCyan: '#06B6D4',
  text: '#FFFFFF',
  subtext: '#A7B0C0',
  surfaceGlass: 'rgba(255, 255, 255, 0.08)',
  borderGlass: 'rgba(255, 255, 255, 0.12)',
};

/**
 * Single WaveBar component animating ONLY scaleY on the UI thread
 */
const SingleWaveBar = ({ active, index }) => {
  const scaleY = useSharedValue(0.2);

  useEffect(() => {
    cancelAnimation(scaleY);
    if (active) {
      // Staggered heights for 8 bars (center bars taller)
      const heights = [0.6, 1.2, 1.9, 2.5, 2.5, 1.9, 1.2, 0.6];
      const targetScale = heights[index] || 1.0;
      const delay = index * 45;

      scaleY.value = withRepeat(
        withSequence(
          withTiming(0.25, { duration: 150 + delay }),
          withSpring(targetScale, { damping: 18, stiffness: 180 }),
          withTiming(0.3, { duration: 200 })
        ),
        -1,
        true
      );
    } else {
      scaleY.value = withTiming(0.2, { duration: 220 });
    }
  }, [active, index]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: scaleY.value }],
  }));

  return (
    <Animated.View
      style={[
        styles.waveBar,
        { backgroundColor: index % 2 === 0 ? COLORS.primaryGlow : COLORS.secondaryGlow },
        animatedStyle,
      ]}
    />
  );
};

/**
 * VoiceAssistantOverlay
 * Ultra-smooth Apple / ChatGPT Voice inspired interface.
 * Exactly 3 animated elements (Orb, Outer Ring, 8 Wave Bars).
 */
const VoiceAssistantOverlay = ({ visible, onClose, onSendVoiceMessage }) => {
  const [voiceState, setVoiceState] = useState('idle'); // 'idle' | 'listening' | 'processing' | 'speaking'
  const [displayText, setDisplayText] = useState('Ask Fynn anything');
  const [subText, setSubText] = useState('Expenses, budgets, insights, reminders');
  const [transcribedInput, setTranscribedInput] = useState('');

  const currentRequestId = useRef('');
  const appStateTimeoutRef = useRef(null);
  const isVoiceActiveRef = useRef(false);
  const autoRestartTimerRef = useRef(null);
  const isMounted = useRef(true);

  // ── Reanimated Shared Values (Strictly transform & opacity) ────────────────
  const orbScale = useSharedValue(1);
  const ringScale = useSharedValue(1);
  const ringOpacity = useSharedValue(0.18);

  // AppState background handler
  useEffect(() => {
    isMounted.current = true;
    const handleAppStateChange = (nextAppState) => {
      if (nextAppState === 'background') {
        if (appStateTimeoutRef.current) clearTimeout(appStateTimeoutRef.current);
        appStateTimeoutRef.current = setTimeout(() => {
          if (AppState.currentState === 'background') {
            cleanupFlow();
            onClose();
          }
          appStateTimeoutRef.current = null;
        }, 2000);
      } else if (appStateTimeoutRef.current) {
        clearTimeout(appStateTimeoutRef.current);
        appStateTimeoutRef.current = null;
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);
    return () => {
      isMounted.current = false;
      subscription.remove();
      if (appStateTimeoutRef.current) clearTimeout(appStateTimeoutRef.current);
    };
  }, []);

  // Visibility lifecycle
  useEffect(() => {
    if (visible) {
      isVoiceActiveRef.current = true;
      startListeningFlow();
    } else {
      isVoiceActiveRef.current = false;
      cleanupFlow();
    }
    return () => {
      isVoiceActiveRef.current = false;
      cleanupFlow();
    };
  }, [visible]);

  // Handle Motion Animations per State
  useEffect(() => {
    cancelAnimation(orbScale);
    cancelAnimation(ringScale);
    cancelAnimation(ringOpacity);

    if (voiceState === 'idle') {
      // 1. Idle: Single breathing orb (4000ms, Easing.inOut)
      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.04, { duration: 2000, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 2000, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      ringScale.value = withTiming(1.0, { duration: 220 });
      ringOpacity.value = withTiming(0.18, { duration: 220 });
    } else if (voiceState === 'listening') {
      // 2. Listening: Orb scale reacts to audio (clamped 1.0 - 1.08)
      orbScale.value = withRepeat(
        withSequence(
          withTiming(1.08, { duration: 600, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 600, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.16, { duration: 750, easing: Easing.out(Easing.ease) }),
          withTiming(1.02, { duration: 750, easing: Easing.in(Easing.ease) })
        ),
        -1,
        true
      );
      ringOpacity.value = withTiming(0.3, { duration: 220 });
    } else if (voiceState === 'processing') {
      // 3. Thinking: Slow pulse of outer ring opacity (2200ms duration, no blob morphing)
      orbScale.value = withTiming(1.0, { duration: 220 });
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
          withTiming(1.0, { duration: 1100, easing: Easing.inOut(Easing.ease) })
        ),
        -1,
        true
      );
      ringOpacity.value = withRepeat(
        withSequence(
          withTiming(0.45, { duration: 1100 }),
          withTiming(0.1, { duration: 1100 })
        ),
        -1,
        true
      );
    } else if (voiceState === 'speaking') {
      // 4. Speaking: Orb scales with speech amplitude, Outer ring 1.0 -> 1.12, Opacity 0.25 -> 0
      orbScale.value = withRepeat(
        withSequence(
          withSpring(1.08, { damping: 14, stiffness: 160 }),
          withSpring(1.0, { damping: 14, stiffness: 160 })
        ),
        -1,
        true
      );
      ringScale.value = withRepeat(
        withSequence(
          withTiming(1.12, { duration: 500, easing: Easing.out(Easing.ease) }),
          withTiming(1.0, { duration: 500, easing: Easing.in(Easing.ease) })
        ),
        -1,
        true
      );
      ringOpacity.value = withRepeat(
        withSequence(
          withTiming(0.25, { duration: 500 }),
          withTiming(0.0, { duration: 500 })
        ),
        -1,
        true
      );
    }
  }, [voiceState]);

  // Reanimated Animated Styles
  const orbStyle = useAnimatedStyle(() => ({
    transform: [{ scale: orbScale.value }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    transform: [{ scale: ringScale.value }],
    opacity: ringOpacity.value,
  }));

  const generateUUID = () => {
    return 'voice-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };

  const triggerHaptic = (type = 'light') => {
    try {
      if (type === 'light') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      } else if (type === 'medium') {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
    } catch (_) {}
  };

  const startListeningFlow = () => {
    triggerHaptic('light');
    setTranscribedInput('');
    setDisplayText('Listening...');
    setSubText('Speak naturally');
    setVoiceState('listening');

    VoiceService.startListening(
      async (text) => {
        if (!text || text.trim() === '') {
          setDisplayText("I didn't catch that");
          setSubText('Tap the mic to try again');
          setVoiceState('idle');
          return;
        }
        setTranscribedInput(text);
        await processUserVoice(text);
      },
      (error) => {
        console.error('[VoiceAssistantOverlay] STT Error:', error);
        setDisplayText('Listening interrupted');
        setSubText('Tap mic to retry');
        setVoiceState('idle');
      },
      (state) => {
        if (state === 'idle' && voiceState === 'listening') {
          setVoiceState('idle');
        }
      },
      (partialText, isWaiting) => {
        if (partialText) {
          setTranscribedInput(partialText);
        }
        if (isWaiting) {
          setDisplayText('Processing speech...');
        } else {
          setDisplayText('Listening...');
        }
      }
    );
  };

  const dispatch = useDispatch();

  const processUserVoice = async (rawText) => {
    // 1. Normalize Indian English / Gujarati speech
    const normalizedText = normalizeFinanceTranscript(rawText);
    setTranscribedInput(normalizedText);

    // 2. Local Smart Command Parser (< 300ms execution, zero AI round-trip)
    const localResult = parseLocalFinanceCommand(normalizedText);

    if (localResult.isLocalCommand) {
      setDisplayText('Heard clearly');
      setSubText(localResult.confirmationText);

      try {
        if (localResult.type === 'expense') {
          dispatch(
            createExpense({
              title: localResult.title,
              amount: localResult.amount,
              category: localResult.category,
              date: new Date().toISOString(),
              source: 'ai',
            })
          );
        } else {
          dispatch(
            createIncome({
              sourceName: localResult.sourceName || localResult.title,
              amount: localResult.amount,
              category: localResult.category,
              date: new Date().toISOString(),
              source: 'ai',
            })
          );
        }
      } catch (err) {
        console.error('[VoiceAssistantOverlay] Local save error:', err);
      }

      // Instant Voice Confirmation (< 300ms)
      triggerHaptic('light');
      VoiceService.speak(
        localResult.confirmationText,
        () => {
          setVoiceState('speaking');
        },
        () => {
          triggerHaptic('light');
          if (isMounted.current && isVoiceActiveRef.current) {
            startListeningFlow();
          } else {
            setVoiceState('idle');
            setDisplayText('Ask Fynn anything');
            setSubText('Expenses, budgets, insights, reminders');
          }
        },
        () => {
          setVoiceState('idle');
        }
      );
      return;
    }

    // 3. Fallback: Complex financial questions handled via Gemini AI with streaming TTS
    setVoiceState('processing');
    setDisplayText('Thinking...');
    setSubText('');

    currentRequestId.current = generateUUID();
    const sttEndTime = Date.now();
    let sentenceBuffer = '';
    const queueManager = new SpeechQueueManager();
    let ttsStartLatency = null;

    try {
      let accumulatedResponse = '';

      const finalResult = await fynnService.chatStream(
        normalizedText,
        currentRequestId.current,
        null,
        (chunk) => {
          accumulatedResponse += chunk;
          sentenceBuffer += chunk;
          setSubText(accumulatedResponse);

          // Sentence boundary detection using regex (. ! ? or newline)
          const sentenceMatches = sentenceBuffer.match(/([^.!?\n]+[.!?\n]+)/g);
          if (sentenceMatches) {
            for (const sent of sentenceMatches) {
              if (!ttsStartLatency) {
                ttsStartLatency = Date.now() - sttEndTime;
                console.log(`[LATENCY] Voice TTS Playback Started in: ${ttsStartLatency}ms after STT finalization`);
              }

              triggerHaptic('light');
              queueManager.enqueue(
                sent,
                () => {
                  setVoiceState('speaking');
                  setDisplayText('Fynn is speaking');
                },
                () => {
                  triggerHaptic('light');
                  if (isMounted.current && isVoiceActiveRef.current) {
                    startListeningFlow();
                  } else {
                    setVoiceState('idle');
                    setDisplayText('Ask Fynn anything');
                    setSubText('Expenses, budgets, insights, reminders');
                  }
                }
              );

              sentenceBuffer = sentenceBuffer.slice(sent.length);
            }
          }
        },
        (donePayload) => {
          // Flush any remaining buffer text
          if (sentenceBuffer.trim()) {
            if (!ttsStartLatency) {
              ttsStartLatency = Date.now() - sttEndTime;
              console.log(`[LATENCY] Voice TTS Playback Started in: ${ttsStartLatency}ms after STT finalization`);
            }
            triggerHaptic('light');
            queueManager.enqueue(
              sentenceBuffer,
              () => {
                setVoiceState('speaking');
                setDisplayText('Fynn is speaking');
              },
              () => {
                triggerHaptic('light');
                if (isMounted.current && isVoiceActiveRef.current) {
                  startListeningFlow();
                } else {
                  setVoiceState('idle');
                  setDisplayText('Ask Fynn anything');
                  setSubText('Expenses, budgets, insights, reminders');
                }
              }
            );
          }

          const totalVoiceLatency = Date.now() - sttEndTime;
          console.log('[LATENCY INSTRUMENTATION]', {
            sttFinalizedAt: sttEndTime,
            ttsStartLatencyMs: ttsStartLatency,
            totalVoiceLatencyMs: totalVoiceLatency,
            backendMetrics: donePayload?.metrics
          });
        }
      );

      if (!accumulatedResponse && (!finalResult || !finalResult.response)) {
        setDisplayText('No response');
        setSubText('Please try asking again');
        setVoiceState('idle');
      }
    } catch (err) {
      console.error('[VoiceAssistantOverlay] Processing error:', err);
      setDisplayText('Connection failed');
      setSubText('Tap to retry');
      setVoiceState('idle');
    }
  };

  const cleanupFlow = () => {
    isVoiceActiveRef.current = false;
    if (autoRestartTimerRef.current) {
      clearTimeout(autoRestartTimerRef.current);
      autoRestartTimerRef.current = null;
    }
    VoiceService.stopListening();
    VoiceService.cancelSpeech();
    setVoiceState('idle');
    setDisplayText('Ask Fynn anything');
    setSubText('Expenses, budgets, insights, reminders');
    setTranscribedInput('');
  };

  const handleOrbPress = () => {
    triggerHaptic('light');
    if (voiceState === 'speaking') {
      VoiceService.cancelSpeech();
      setVoiceState('idle');
      setDisplayText('Ask Fynn anything');
      setSubText('Expenses, budgets, insights, reminders');
    } else if (voiceState === 'idle') {
      startListeningFlow();
    } else if (voiceState === 'listening') {
      VoiceService.finalizeListening();
    }
  };

  const handleClose = () => {
    triggerHaptic('medium');
    cleanupFlow();
    onClose();
  };

  if (!visible) return null;

  return (
    <View style={styles.overlayWrapper}>
      <BlurView intensity={20} tint="dark" style={styles.fullBlur}>
        <View style={styles.container}>
          {/* Header Bar */}
          <View style={styles.headerRow}>
            <View style={styles.headerBadge}>
              <View style={styles.activeDot} />
              <Text style={styles.headerBadgeText}>FYNN VOICE</Text>
            </View>
            <TouchableOpacity
              onPress={handleClose}
              style={styles.closeBtn}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            >
              <Ionicons name="close" size={20} color={COLORS.text} />
            </TouchableOpacity>
          </View>

          {/* Central Focal Point: Orb & Outer Ring */}
          <View style={styles.centerArea}>
            {/* 1. Single Outer Ring */}
            <Animated.View
              style={[
                styles.outerRing,
                ringStyle,
                {
                  borderColor:
                    voiceState === 'listening'
                      ? COLORS.accentCyan
                      : voiceState === 'speaking'
                      ? COLORS.primaryGlow
                      : COLORS.secondaryGlow,
                },
              ]}
            />

            {/* 2. Center Orb */}
            <TouchableOpacity activeOpacity={0.88} onPress={handleOrbPress}>
              <Animated.View
                style={[
                  styles.centerOrb,
                  orbStyle,
                  {
                    backgroundColor:
                      voiceState === 'listening'
                        ? '#0284C7'
                        : voiceState === 'speaking'
                        ? '#3B82F6'
                        : '#6366F1',
                  },
                ]}
              >
                {/* Static Inner Highlight Dot */}
                <View style={styles.innerHighlight} />
              </Animated.View>
            </TouchableOpacity>
          </View>

          {/* Dynamic Status & Transcription Display */}
          <View style={styles.textContainer}>
            <Text style={styles.statusTitle}>{displayText}</Text>

            {transcribedInput.length > 0 && voiceState === 'listening' ? (
              <Text style={styles.liveTranscript} numberOfLines={2}>
                "{transcribedInput}"
              </Text>
            ) : (
              <Text style={styles.statusSubtitle} numberOfLines={3}>
                {subText}
              </Text>
            )}
          </View>

          {/* 3. Exactly 8 Waveform Bars (ScaleY transform on UI thread) */}
          <View style={styles.waveformRow}>
            {Array.from({ length: 8 }).map((_, i) => (
              <SingleWaveBar key={i} active={voiceState === 'listening'} index={i} />
            ))}
          </View>

          {/* Action Controls Row */}
          <View style={styles.controlsRow}>
            {/* Center Mic Action Button */}
            <TouchableOpacity
              onPress={handleOrbPress}
              style={[
                styles.mainMicBtn,
                voiceState === 'listening' && { backgroundColor: COLORS.accentCyan },
              ]}
            >
              <Ionicons
                name={
                  voiceState === 'listening'
                    ? 'mic'
                    : voiceState === 'speaking'
                    ? 'square'
                    : 'mic-outline'
                }
                size={26}
                color={COLORS.text}
              />
            </TouchableOpacity>

            {/* Stop / Cancel Button */}
            <TouchableOpacity onPress={handleClose} style={styles.controlBtn}>
              <Ionicons name="stop-outline" size={20} color={COLORS.subtext} />
            </TouchableOpacity>
          </View>
        </View>
      </BlurView>
    </View>
  );
};

const styles = StyleSheet.create({
  overlayWrapper: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 99999,
    elevation: 50,
  },
  fullBlur: {
    flex: 1,
    backgroundColor: '#0B1020',
  },
  container: {
    flex: 1,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 50,
    paddingHorizontal: 24,
  },
  headerRow: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceGlass,
    borderColor: COLORS.borderGlass,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  activeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: COLORS.accentCyan,
    marginRight: 8,
  },
  headerBadgeText: {
    color: COLORS.subtext,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.surfaceGlass,
    borderColor: COLORS.borderGlass,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerArea: {
    width: 180,
    height: 180,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  outerRing: {
    position: 'absolute',
    width: 135,
    height: 135,
    borderRadius: 67.5,
    borderWidth: 1.5,
  },
  centerOrb: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#5EA0FF',
        shadowOpacity: 0.18,
        shadowRadius: 20,
        shadowOffset: { width: 0, height: 0 },
      },
      android: {
        elevation: 8,
      },
    }),
  },
  innerHighlight: {
    position: 'absolute',
    top: 18,
    left: 20,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: 20,
    minHeight: 80,
  },
  statusTitle: {
    color: COLORS.text,
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: -0.3,
    marginBottom: 6,
    textAlign: 'center',
  },
  statusSubtitle: {
    color: COLORS.subtext,
    fontSize: 14,
    fontWeight: '400',
    textAlign: 'center',
    lineHeight: 20,
  },
  liveTranscript: {
    color: COLORS.primaryGlow,
    fontSize: 15,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  waveformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    height: 48,
    marginVertical: 10,
  },
  waveBar: {
    width: 5,
    height: 38,
    borderRadius: 2.5,
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
    width: '100%',
  },
  controlBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: COLORS.surfaceGlass,
    borderColor: COLORS.borderGlass,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  mainMicBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(94, 160, 255, 0.25)',
    borderColor: COLORS.primaryGlow,
    borderWidth: 1.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default VoiceAssistantOverlay;
