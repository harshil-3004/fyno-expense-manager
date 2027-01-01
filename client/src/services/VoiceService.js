import { Platform } from 'react-native';
import * as Speech from 'expo-speech';
import * as Haptics from 'expo-haptics';
import { normalizeFinanceTranscript } from './voice/financeNormalizer';
import formatTextForSpeech from './voice/speechFormatter';

// Configurable constants for Smart Pause & Grace Period Detection
export const SILENCE_TIMEOUT_MS = 1800;
export const FINALIZE_GRACE_MS = 1000;
export const CONFIRMATION_DELAY_MS = 500;
export const MAX_RECORDING_MS = 60000;

// Dynamic import for expo-speech-recognition since it contains native modules
// which are not available in standard Expo Go clients.
let ExpoSpeechRecognitionModule = null;
try {
  ExpoSpeechRecognitionModule = require('expo-speech-recognition').ExpoSpeechRecognitionModule;
} catch (error) {
  console.warn(
    '[VoiceService] expo-speech-recognition native module could not be loaded. ' +
    'If you are using Expo Go, this feature is disabled. Use a development client to enable it.'
  );
}

/**
 * Voice Service Interface (Phase 3 & 4)
 * Platform-agnostic speech-to-text and text-to-speech service.
 * Automatically delegates to browser Web Speech API on Web platforms,
 * and uses expo-speech-recognition and expo-speech on native iOS/Android.
 */
class VoiceService {
  constructor() {
    this.recognition = null;
    this.synthesis = null;
    this.currentUtterance = null;
    
    // Callback holders
    this.onResultCallback = null;
    this.onErrorCallback = null;
    this.onStateChangeCallback = null; // 'idle' | 'listening' | 'speaking'
    this.onPartialResultCallback = null;

    // Single Accumulated Transcript State
    this.allFinalText = '';
    this.currentInterimText = '';
    this.lastTranscript = '';
    this.finalTranscript = '';
    this.currentInterimTranscript = '';

    // Timers & Grace Period Tracking
    this.silenceTimer = null;
    this.pauseTimer = null;
    this.maxDurationTimer = null;
    this.confirmationTimer = null;
    this.isGraceActive = false;
    this.candidateTranscript = '';
    this.lastSpeechTimestamp = 0;
    this.lastTokenTimestamp = 0;
    this.hasFinalized = false;
    this.trailingTokensCaptured = [];

    // Confidence tracking (Phase 6.3)
    this.lastConfidence = null;

    // Subscriptions array for native event listeners
    this.nativeSubscriptions = [];

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = true;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-IN';

        this.recognition.onstart = () => {
          this._updateState('listening');
        };

        this.recognition.onresult = (event) => {
          this._handleSpeechEvent(event);
        };

        this.recognition.onerror = (event) => {
          console.error('[VoiceService Web STT Error]', event.error);
          if (this.onErrorCallback) {
            this.onErrorCallback(event.error);
          }
        };

        this.recognition.onend = () => {
          this._updateState('idle');
          this._handleRecognitionEnded();
        };
      }

      this.synthesis = window.speechSynthesis;
    }
  }

  /**
   * Internal helper to broadcast state updates
   */
  _updateState(state) {
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback(state);
    }
  }

  _clearTimers() {
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.maxDurationTimer) {
      clearTimeout(this.maxDurationTimer);
      this.maxDurationTimer = null;
    }
    if (this.confirmationTimer) {
      clearTimeout(this.confirmationTimer);
      this.confirmationTimer = null;
    }
    this.isGraceActive = false;
  }

  _trimOverlap(accumulated, next) {
    const accWords = accumulated.trim().split(/\s+/);
    const nextWords = next.trim().split(/\s+/);

    if (accWords.length === 0 || accWords[0] === "") return next;
    if (nextWords.length === 0 || nextWords[0] === "") return next;

    let maxOverlap = 0;
    const limit = Math.min(accWords.length, nextWords.length);

    for (let i = 1; i <= limit; i++) {
      const suffix = accWords.slice(accWords.length - i).join(' ').toLowerCase();
      const prefix = nextWords.slice(0, i).join(' ').toLowerCase();

      if (suffix === prefix) {
        maxOverlap = i;
      }
    }

    if (maxOverlap > 0) {
      return nextWords.slice(maxOverlap).join(' ');
    }
    return next;
  }

  _handleSpeechEvent(event) {
    if (this.hasFinalized) return;

    const now = Date.now();
    this.lastTokenTimestamp = now;
    this.lastSpeechTimestamp = now;

    let eventFinals = [];
    let eventInterim = '';

    if (event && event.results) {
      for (let i = 0; i < event.results.length; ++i) {
        const result = event.results[i];
        if (!result) continue;

        const text = (result.transcript || result[0]?.transcript || '').trim();
        if (!text) continue;

        if (result.isFinal) {
          eventFinals.push(text);
          const confidence = result.confidence ?? result[0]?.confidence ?? null;
          if (confidence !== null) {
            this.lastConfidence = confidence;
          }
        } else {
          eventInterim = text;
        }
      }
    }

    // 1. Process FINAL segments
    if (eventFinals.length > 0) {
      for (const nextFinal of eventFinals) {
        const trimmed = this._trimOverlap(this.allFinalText, nextFinal);
        if (trimmed) {
          this.allFinalText = (this.allFinalText + ' ' + trimmed).trim();
          this.finalTranscript = this.allFinalText;
          if (!this.trailingTokensCaptured.includes(trimmed)) {
            this.trailingTokensCaptured.push(trimmed);
          }
        }
      }

      console.log('[VoiceService FINAL_SEGMENT]', {
        eventFinals,
        allFinalText: this.allFinalText,
        timestamp: now
      });

      // If grace timer was active, cancel and restart
      if (this.isGraceActive) {
        console.log('[VoiceService GRACE_CANCELLED] (Restarted due to new final segment)', {
          allFinalText: this.allFinalText,
          timestamp: now
        });
        this.isGraceActive = false;
      }
    }

    // 2. Process INTERIM segments
    if (eventInterim) {
      const trimmedInterim = this._trimOverlap(this.allFinalText, eventInterim);
      this.currentInterimText = trimmedInterim || '';
      this.currentInterimTranscript = this.currentInterimText;

      if (trimmedInterim && !this.trailingTokensCaptured.includes(trimmedInterim)) {
        this.trailingTokensCaptured.push(trimmedInterim);
      }

      console.log('[VoiceService INTERIM_SEGMENT]', {
        eventInterim,
        trimmedInterim: this.currentInterimText,
        timestamp: now
      });

      // If grace period was running and an interim token arrives, cancel grace & continue listening
      if (this.isGraceActive) {
        console.log('[VoiceService GRACE_CANCELLED] (Interim token arrived)', {
          interim: this.currentInterimText,
          timestamp: now
        });
        this.isGraceActive = false;
      }
    }

    // Build accumulated transcript: (allFinalText + " " + currentInterimText).trim()
    const fullText = (this.allFinalText + ' ' + this.currentInterimText).trim();
    if (!fullText) return;

    this.lastTranscript = fullText;

    // Reset silence, pause, and confirmation timers
    if (this.silenceTimer) {
      clearTimeout(this.silenceTimer);
      this.silenceTimer = null;
    }
    if (this.pauseTimer) {
      clearTimeout(this.pauseTimer);
      this.pauseTimer = null;
    }
    if (this.confirmationTimer) {
      clearTimeout(this.confirmationTimer);
      this.confirmationTimer = null;
    }

    // Update partial result callback (actively speaking)
    if (this.onPartialResultCallback) {
      this.onPartialResultCallback(fullText, false);
    }

    // Set pauseTimer to trigger "Waiting for you to finish..." UI status
    this.pauseTimer = setTimeout(() => {
      if (this.onPartialResultCallback && !this.hasFinalized) {
        this.onPartialResultCallback(fullText, true);
      }
    }, 400);

    // Timed Finalization Logic:
    // Evaluate BOTH conditions:
    // 1) no speech activity for 500ms (SILENCE_TIMEOUT_MS)
    // 2) no new interim or final tokens for an additional 450ms (FINALIZE_GRACE_MS)
    const evaluateFinalization = () => {
      if (this.hasFinalized) return;
      const current = Date.now();
      const speechSilenceMs = current - this.lastSpeechTimestamp;
      const tokenQuietMs = current - this.lastTokenTimestamp;

      if (speechSilenceMs >= SILENCE_TIMEOUT_MS) {
        if (!this.isGraceActive) {
          this.isGraceActive = true;
          console.log('[VoiceService GRACE_STARTED]', {
            speechSilenceMs,
            tokenQuietMs,
            allFinalText: this.allFinalText,
            currentInterimText: this.currentInterimText,
            timestamp: current
          });
        }

        if (tokenQuietMs >= FINALIZE_GRACE_MS) {
          // Both conditions met! Trigger 300ms Delayed Confirmation Step
          this._triggerDelayedConfirmation();
          return;
        }
      }

      const nextWait = Math.max(SILENCE_TIMEOUT_MS - speechSilenceMs, FINALIZE_GRACE_MS - tokenQuietMs, 50);
      this.silenceTimer = setTimeout(evaluateFinalization, nextWait);
    };

    // Schedule finalization check
    this.silenceTimer = setTimeout(evaluateFinalization, SILENCE_TIMEOUT_MS);
  }

  /**
   * 300ms Delayed Confirmation Step (Requirement 8)
   */
  _triggerDelayedConfirmation() {
    if (this.hasFinalized) return;

    const candidate = (this.allFinalText + ' ' + this.currentInterimText).trim();
    if (!candidate) return;

    this.candidateTranscript = candidate;

    if (this.confirmationTimer) clearTimeout(this.confirmationTimer);

    this.confirmationTimer = setTimeout(() => {
      if (this.hasFinalized) return;

      const latestText = (this.allFinalText + ' ' + this.currentInterimText).trim();
      if (latestText === this.candidateTranscript) {
        // Transcript unchanged after 300ms confirmation step -> Final dispatch!
        this._finalizeSpeech(latestText);
      } else {
        // Transcript updated during 300ms confirmation window -> Cancel grace and resume listening!
        console.log('[VoiceService GRACE_CANCELLED] (Transcript updated during confirmation step)', {
          candidate: this.candidateTranscript,
          latest: latestText
        });
        this.isGraceActive = false;
      }
    }, CONFIRMATION_DELAY_MS);
  }

  _finalizeSpeech(fullText) {
    if (this.hasFinalized) return;
    this.hasFinalized = true;

    this._clearTimers();
    this.stopListening();

    const finalText = (fullText || (this.allFinalText + ' ' + this.currentInterimText) || this.lastTranscript || '').trim();
    if (!finalText) return;

    const normalized = normalizeFinanceTranscript(finalText);

    // Requirement 9 Log: FINAL_DISPATCH
    console.log('[VoiceService FINAL_DISPATCH]', {
      dispatchedTranscript: normalized,
      rawFinalText: finalText,
      allFinalText: this.allFinalText,
      currentInterimText: this.currentInterimText,
      trailingTokensCaptured: [...this.trailingTokensCaptured],
      confidence: this.lastConfidence
    });

    if (this.onResultCallback) {
      this.onResultCallback(normalized);
    }
  }

  _handleRecognitionEnded() {
    this._clearTimers();

    const finalResult = (this.allFinalText + ' ' + this.currentInterimText).trim() || this.lastTranscript;
    if (finalResult && !this.hasFinalized) {
      // Grace period for trailing speech/buffer flush before finalizing
      setTimeout(() => {
        if (!this.hasFinalized) {
          const updatedResult = (this.allFinalText + ' ' + this.currentInterimText).trim() || finalResult;
          this._finalizeSpeech(updatedResult);
        }
      }, FINALIZE_GRACE_MS);
    }
  }

  finalizeListening() {
    this._finalizeSpeech(this.lastTranscript);
  }

  /**
   * Helper to remove native event listeners and prevent memory leaks
   */
  _clearNativeSubscriptions() {
    if (this.nativeSubscriptions && this.nativeSubscriptions.length > 0) {
      this.nativeSubscriptions.forEach((sub) => {
        if (sub && typeof sub.remove === 'function') {
          sub.remove();
        }
      });
      this.nativeSubscriptions = [];
    }
  }

  /**
   * Checks if speech features are supported in the current environment
   */
  isSupported() {
    if (Platform.OS === 'web') {
      return !!(this.recognition && this.synthesis);
    }
    // Speech recognition requires the native module to be successfully loaded
    return !!ExpoSpeechRecognitionModule;
  }

  /**
   * Returns the confidence score from the last final recognition result.
   * Value is between 0 and 1, or null if unavailable.
   */
  getLastConfidence() {
    return this.lastConfidence;
  }

  /**
   * Starts listening for voice input
   * @param {function} onResult - callback (text) => {}
   * @param {function} onError - callback (errorStr) => {}
   * @param {function} onStateChange - callback (state) => {}
   */
  async startListening(onResult, onError, onStateChange, onPartialResult) {
    this.onResultCallback = onResult;
    this.onErrorCallback = onError;
    this.onStateChangeCallback = onStateChange;
    this.onPartialResultCallback = onPartialResult;

    this.lastTranscript = '';
    this.finalTranscript = '';
    this.currentInterimTranscript = '';
    this.trailingTokensCaptured = [];
    this.lastSpeechTimestamp = 0;
    this.lastTokenTimestamp = 0;
    this.hasFinalized = false;
    this.lastConfidence = null;
    this._clearTimers();

    // Start maximum recording duration timer (60s)
    this.maxDurationTimer = setTimeout(() => {
      console.log('[VoiceService] Maximum recording duration reached. Finalizing.');
      this._finalizeSpeech(this.lastTranscript);
    }, MAX_RECORDING_MS);

    if (Platform.OS === 'web') {
      if (!this.recognition) {
        if (this.onErrorCallback) this.onErrorCallback('Speech recognition not supported in this browser.');
        return;
      }
      try {
        this.recognition.start();
      } catch (err) {
        console.warn('SpeechRecognition start warning:', err.message);
      }
    } else {
      // Native Mobile STT implementation using expo-speech-recognition
      try {
        if (!ExpoSpeechRecognitionModule) {
          if (this.onErrorCallback) {
            this.onErrorCallback('Speech recognition is not supported in this environment (e.g. Expo Go).');
          }
          return;
        }

        // 1. Request microphone and speech permissions
        const permissionResult = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!permissionResult.granted) {
          if (this.onErrorCallback) {
            this.onErrorCallback('Permission to access microphone or speech recognition was denied.');
          }
          return;
        }

        // 2. Clear old subscriptions to avoid duplicates
        this._clearNativeSubscriptions();

        // 3. Register native event listeners
        this.nativeSubscriptions.push(
          ExpoSpeechRecognitionModule.addListener('start', () => {
            console.log('[VoiceService Native] Speech recognition started');
            this._updateState('listening');
          })
        );

        this.nativeSubscriptions.push(
          ExpoSpeechRecognitionModule.addListener('end', () => {
            console.log('[VoiceService Native] Speech recognition ended');
            this._updateState('idle');
            this._handleRecognitionEnded();
            this._clearNativeSubscriptions();
          })
        );

        this.nativeSubscriptions.push(
          ExpoSpeechRecognitionModule.addListener('result', (event) => {
            this._handleSpeechEvent(event);
          })
        );

        this.nativeSubscriptions.push(
          ExpoSpeechRecognitionModule.addListener('error', (event) => {
            console.error('[VoiceService Native] STT Error:', event.error);
            if (this.onErrorCallback) {
              this.onErrorCallback(event.error || 'Speech recognition error occurred');
            }
            this._clearTimers();
            this._clearNativeSubscriptions();
            this._updateState('idle');
          })
        );

        // 4. Start the native engine with optimized settings for Indian English finance
        await ExpoSpeechRecognitionModule.start({
          lang: 'en-IN',
          interimResults: true,
          continuous: true,
          maxAlternatives: 3,
          addsPunctuation: true,
          contextualStrings: [
            'Food', 'Groceries', 'Tea', 'Coffee', 'Fuel', 'Petrol', 'Salary',
            'Income', 'Expense', 'Rent', 'Electricity', 'Recharge', 'UPI',
            'Cash', 'Credit card', 'D-Mart', 'Swiggy', 'Zomato', 'Amazon',
            'PhonePe', 'Google Pay', 'Paytm', 'Savings', 'Budget', 'Goal',
            'Receipt', 'Bill', 'Medicine', 'Travel', 'rupees', 'lakh', 'crore',
            'paneer', 'paneer 80', 'rs', '80'
          ],
          androidIntentOptions: {
            EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 2500,
            EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 2000,
            EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS: 800,
          },
        });

      } catch (err) {
        console.error('[VoiceService Native] Exception in startListening:', err);
        if (this.onErrorCallback) {
          this.onErrorCallback(err.message || 'Failed to start speech recognition');
        }
        this._clearTimers();
        this._updateState('idle');
      }
    }
  }

  /**
   * Stops listening for voice input immediately
   */
  stopListening() {
    this._clearTimers();
    this.finalTranscript = '';
    this.currentInterimTranscript = '';
    if (Platform.OS === 'web') {
      if (this.recognition) {
        try {
          this.recognition.stop();
        } catch (err) {
          console.warn('SpeechRecognition stop warning:', err.message);
        }
      }
    } else {
      try {
        if (ExpoSpeechRecognitionModule) {
          ExpoSpeechRecognitionModule.abort();
        }
      } catch (err) {
        console.warn('ExpoSpeechRecognitionModule abort warning:', err.message);
      }
      this._clearNativeSubscriptions();
      this._updateState('idle');
    }
  }

  /**
   * Queries device voices to find the best available enhanced en-IN neural voice.
   * Logic:
   * 1. Voice starting with en-IN + Enhanced quality
   * 2. Voice starting with en-IN (standard)
   * 3. Fallback to device default
   */
  async getBestVoiceAsync() {
    if (this.cachedVoiceIdentifier !== undefined) {
      return this.cachedVoiceIdentifier;
    }
    if (Platform.OS === 'web') {
      this.cachedVoiceIdentifier = null;
      return null;
    }
    try {
      const voices = await Speech.getAvailableVoicesAsync();
      if (voices && voices.length > 0) {
        // 1. Prefer en-IN with Enhanced quality
        const enhancedEnIn = voices.find((v) => {
          const lang = (v.language || '').toLowerCase().replace('_', '-');
          const isEnIn = lang.startsWith('en-in');
          const isEnhanced = (v.quality && String(v.quality).toLowerCase().includes('enhanced')) || v.quality === Speech.VoiceQuality?.Enhanced;
          return isEnIn && isEnhanced;
        });
        if (enhancedEnIn) {
          this.cachedVoiceIdentifier = enhancedEnIn.identifier;
          return enhancedEnIn.identifier;
        }

        // 2. Prefer any en-IN voice
        const anyEnIn = voices.find((v) => {
          const lang = (v.language || '').toLowerCase().replace('_', '-');
          return lang.startsWith('en-in');
        });
        if (anyEnIn) {
          this.cachedVoiceIdentifier = anyEnIn.identifier;
          return anyEnIn.identifier;
        }

        // 3. Prefer any Enhanced English voice
        const enhancedEn = voices.find((v) => {
          const lang = (v.language || '').toLowerCase().replace('_', '-');
          const isEn = lang.startsWith('en');
          const isEnhanced = (v.quality && String(v.quality).toLowerCase().includes('enhanced')) || v.quality === Speech.VoiceQuality?.Enhanced;
          return isEn && isEnhanced;
        });
        if (enhancedEn) {
          this.cachedVoiceIdentifier = enhancedEn.identifier;
          return enhancedEn.identifier;
        }
      }
    } catch (err) {
      console.warn('[VoiceService] Voice selection query error:', err.message);
    }
    this.cachedVoiceIdentifier = null;
    return null;
  }

  /**
   * Speaks the given text aloud using text-to-speech
   * @param {string} text 
   * @param {function} onStart 
   * @param {function} onEnd 
   * @param {function} onError 
   */
  async speak(text, onStart, onEnd, onError) {
    const formattedText = formatTextForSpeech(text);
    if (!formattedText) return;

    // Prevent Mic Feedback: Stop speech recognition before speaking
    this.stopListening();

    if (Platform.OS === 'web') {
      if (!this.synthesis) {
        if (onError) onError('Speech synthesis not supported.');
        return;
      }

      this.cancelSpeech(); // Clear any ongoing speech first

      const utterance = new SpeechSynthesisUtterance(formattedText);
      this.currentUtterance = utterance;
      utterance.rate = 0.90;
      utterance.pitch = 1.0;
      utterance.lang = 'en-IN';

      utterance.onstart = () => {
        this._updateState('speaking');
        if (onStart) onStart();
      };

      utterance.onend = () => {
        this._updateState('idle');
        this.currentUtterance = null;
        if (onEnd) onEnd();
      };

      utterance.onerror = (event) => {
        console.error('[VoiceService Web TTS Error]', event);
        this._updateState('idle');
        this.currentUtterance = null;
        if (onError) onError(event.error || 'Speech synthesis failed');
      };

      this.synthesis.speak(utterance);
    } else {
      // Native Mobile TTS implementation using expo-speech & Google Speech Services
      try {
        this.cancelSpeech(); // Stop any currently playing speech before starting a new one

        const voiceId = await this.getBestVoiceAsync();

        const speechOptions = {
          language: 'en-IN',
          rate: 0.90,
          pitch: 1.0,
          onStart: () => {
            console.log('[VoiceService Native] Speaking started');
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch (_) {}
            this._updateState('speaking');
            if (onStart) onStart();
          },
          onDone: () => {
            console.log('[VoiceService Native] Speaking completed');
            try {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            } catch (_) {}
            this._updateState('idle');
            if (onEnd) onEnd();
          },
          onStopped: () => {
            this._updateState('idle');
          },
          onError: (err) => {
            console.error('[VoiceService Native] Speaking error:', err);
            this._updateState('idle');
            if (onError) onError(err.message || 'Speech playback failed');
          },
        };

        if (voiceId) {
          speechOptions.voice = voiceId;
        }

        Speech.speak(formattedText, speechOptions);
      } catch (err) {
        console.error('[VoiceService Native] Exception in speak:', err);
        if (onError) onError(err.message);
        this._updateState('idle');
      }
    }
  }

  /**
   * Cancels any active speech synthesis immediately
   */
  cancelSpeech() {
    if (Platform.OS === 'web') {
      if (this.synthesis) {
        this.synthesis.cancel();
        this._updateState('idle');
        this.currentUtterance = null;
      }
    } else {
      try {
        Speech.stop();
      } catch (err) {
        console.warn('Speech.stop warning:', err.message);
      }
      this._updateState('idle');
    }
  }
}

export default new VoiceService();
