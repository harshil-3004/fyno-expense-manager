import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import fynnService from '../../services/fynnService';

/**
 * Fynn Redux Slice (Phase 2)
 * Manages the state for Fynn personal finance intelligence chatbot.
 */

export const fetchChatHistory = createAsyncThunk(
  'fynn/fetchChatHistory',
  async (sessionId, { rejectWithValue }) => {
    try {
      const response = await fynnService.getHistory(sessionId);
      const activeSession = response.data.activeSession;
      // Map database conversations into sequential chat bubbles
      const messages = [];
      response.data.messages.forEach((item) => {
        const timestamp = new Date(item.createdAt).getTime();
        messages.push({
          id: `user_${item._id}`,
          text: item.message,
          sender: 'user',
          timestamp: timestamp,
          requestId: item.requestId,
        });
        messages.push({
          id: `fynn_${item._id}`,
          text: item.response,
          sender: 'fynn',
          timestamp: timestamp + 50, // Slight offset to maintain list sorting
        });
      });
      return { messages, activeSession };
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch chat history');
    }
  }
);

export const fetchSessions = createAsyncThunk(
  'fynn/fetchSessions',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fynnService.getSessions();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch sessions');
    }
  }
);

export const createNewSession = createAsyncThunk(
  'fynn/createNewSession',
  async (_, { rejectWithValue, dispatch }) => {
    try {
      const response = await fynnService.createSession();
      // Auto-load history for this new empty session
      dispatch(fetchChatHistory(response.data._id));
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to create session');
    }
  }
);

export const renameSession = createAsyncThunk(
  'fynn/renameSession',
  async ({ id, title }, { rejectWithValue }) => {
    try {
      const response = await fynnService.updateSession(id, title);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to rename session');
    }
  }
);

export const deleteSession = createAsyncThunk(
  'fynn/deleteSession',
  async (id, { rejectWithValue, dispatch, getState }) => {
    try {
      await fynnService.deleteSession(id);
      const { activeSession } = getState().fynn;
      if (activeSession && activeSession._id === id) {
        dispatch(fetchChatHistory());
      }
      return id;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to delete session');
    }
  }
);

export const fetchProactiveInsights = createAsyncThunk(
  'fynn/fetchProactiveInsights',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fynnService.getInsights();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch insights');
    }
  }
);

export const fetchFynnSummary = createAsyncThunk(
  'fynn/fetchFynnSummary',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fynnService.getSummary();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch Fynn summary');
    }
  }
);

export const sendChatMessage = createAsyncThunk(
  'fynn/sendChatMessage',
  async (payload, { rejectWithValue }) => {
    try {
      const messageText = typeof payload === 'string' ? payload : payload.messageText;
      const requestId = typeof payload === 'object' ? payload.requestId : undefined;
      const sessionId = typeof payload === 'object' ? payload.sessionId : undefined;
      const response = await fynnService.chat(messageText, requestId, sessionId);
      return response.data; // { response, intent, activeSession }
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
    }
  }
);

export const retryChatMessage = createAsyncThunk(
  'fynn/retryChatMessage',
  async (payload, { rejectWithValue, getState }) => {
    try {
      const messageText = payload.messageText;
      const requestId = payload.requestId;
      const { activeSession } = getState().fynn;
      const sessionId = activeSession?._id;

      // 1. Ask backend if it is already completed
      const checkRes = await fynnService.checkIdempotency(requestId);
      if (checkRes.data && checkRes.data.completed) {
        return checkRes.data.response;
      }

      // 2. Otherwise, if not completed, we can safely resend
      const response = await fynnService.chat(messageText, requestId, sessionId);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to send message');
    }
  }
);

export const fetchWeeklyReview = createAsyncThunk(
  'fynn/fetchWeeklyReview',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fynnService.getWeeklyReview();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch weekly review');
    }
  }
);

export const fetchMonthlyReview = createAsyncThunk(
  'fynn/fetchMonthlyReview',
  async (_, { rejectWithValue }) => {
    try {
      const response = await fynnService.getMonthlyReview();
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to fetch monthly review');
    }
  }
);

export const clearChatHistory = createAsyncThunk(
  'fynn/clearChatHistory',
  async (_, { rejectWithValue }) => {
    try {
      await fynnService.clearHistory();
      return true;
    } catch (error) {
      return rejectWithValue(error.response?.data?.message || 'Failed to clear chat history');
    }
  }
);

const fynnSlice = createSlice({
  name: 'fynn',
  initialState: {
    messages: [],
    insights: [],
    summary: null,
    weeklyReview: null,
    monthlyReview: null,
    loading: false,
    typing: false,
    weeklyReviewLoading: false,
    monthlyReviewLoading: false,
    error: null,
    weeklyReviewError: null,
    monthlyReviewError: null,
    suggestions: [],
    
    // Sessions list & state
    sessions: [],
    activeSession: null,
    drafts: {}, // sessionId -> string draft
    scrollOffsets: {}, // sessionId -> number offset
    activeHistorySearch: '',
  },
  reducers: {
    clearChatMessages: (state) => {
      state.messages = [];
      state.typing = false;
      state.error = null;
      state.suggestions = [];
    },
    removeLastFailedMessage: (state) => {
      state.messages = state.messages.filter(m => !m.id.includes('pending') && !m.id.includes('error'));
      state.error = null;
    },
    setSessionDraft: (state, action) => {
      const { sessionId, draft } = action.payload;
      state.drafts[sessionId] = draft;
    },
    setSessionScrollOffset: (state, action) => {
      const { sessionId, offset } = action.payload;
      state.scrollOffsets[sessionId] = offset;
    },
    setActiveHistorySearch: (state, action) => {
      state.activeHistorySearch = action.payload;
    },
    appendUserMessage: (state, action) => {
      const { text, requestId } = action.payload;
      state.typing = true;
      state.messages.push({
        id: `user_${Date.now()}`,
        text,
        sender: 'user',
        timestamp: Date.now(),
        requestId
      });
      state.messages.push({
        id: `fynn_stream_${Date.now()}`,
        text: '',
        sender: 'fynn',
        timestamp: Date.now(),
        isStreaming: true
      });
    },
    appendStreamChunk: (state, action) => {
      const chunk = action.payload;
      const lastMsg = state.messages[state.messages.length - 1];
      if (lastMsg && lastMsg.sender === 'fynn') {
        lastMsg.text += chunk;
      }
    },
    finalizeStreamMessage: (state, action) => {
      state.typing = false;
      const lastMsg = state.messages[state.messages.length - 1];
      if (lastMsg && lastMsg.sender === 'fynn') {
        lastMsg.isStreaming = false;
        if (action.payload?.response) {
          lastMsg.text = action.payload.response;
        }
      }
      if (action.payload?.activeSession) {
        state.activeSession = action.payload.activeSession;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Clear Chat History
      .addCase(clearChatHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(clearChatHistory.fulfilled, (state) => {
        state.loading = false;
        state.messages = [];
        state.typing = false;
        state.error = null;
        state.suggestions = [];
      })
      .addCase(clearChatHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Fetch Chat History
      .addCase(fetchChatHistory.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchChatHistory.fulfilled, (state, action) => {
        state.loading = false;
        state.messages = action.payload.messages;
        state.activeSession = action.payload.activeSession;
      })
      .addCase(fetchChatHistory.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })

      // Fetch Sessions
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.sessions = action.payload;
      })

      // Create New Session
      .addCase(createNewSession.fulfilled, (state, action) => {
        state.sessions.unshift(action.payload);
        state.activeSession = action.payload;
      })

      // Rename Session
      .addCase(renameSession.fulfilled, (state, action) => {
        state.sessions = state.sessions.map((s) =>
          s._id === action.payload._id ? action.payload : s
        );
        if (state.activeSession && state.activeSession._id === action.payload._id) {
          state.activeSession = action.payload;
        }
      })

      // Delete Session
      .addCase(deleteSession.fulfilled, (state, action) => {
        state.sessions = state.sessions.filter((s) => s._id !== action.payload);
        if (state.activeSession && state.activeSession._id === action.payload) {
          state.activeSession = null;
        }
      })

      // Fetch Proactive Insights
      .addCase(fetchProactiveInsights.fulfilled, (state, action) => {
        state.insights = action.payload;
      })

      // Fetch Fynn Summary
      .addCase(fetchFynnSummary.fulfilled, (state, action) => {
        state.summary = action.payload;
      })

      // Send Chat Message
      .addCase(sendChatMessage.pending, (state, action) => {
        state.typing = true;
        state.error = null;
        state.suggestions = [];
        const messageText = typeof action.meta.arg === 'string' ? action.meta.arg : action.meta.arg.messageText;
        const requestId = typeof action.meta.arg === 'object' ? action.meta.arg.requestId : undefined;
        // Append user message to list instantly
        state.messages.push({
          id: `user_pending_${Date.now()}`,
          text: messageText,
          sender: 'user',
          timestamp: Date.now(),
          requestId: requestId,
        });
      })
      .addCase(sendChatMessage.fulfilled, (state, action) => {
        state.typing = false;
        state.suggestions = action.payload.suggestions || [];
        state.activeSession = action.payload.activeSession;
        // Append Fynn response
        state.messages.push({
          id: `fynn_res_${Date.now()}`,
          text: action.payload.response,
          sender: 'fynn',
          timestamp: Date.now(),
        });
      })
      .addCase(sendChatMessage.rejected, (state, action) => {
        state.typing = false;
        state.error = action.payload;
        state.suggestions = [];
        // Add error indicator bubble
        state.messages.push({
          id: `fynn_error_${Date.now()}`,
          text: `Sorry, I had trouble connecting. Please try again! ⚠️`,
          sender: 'fynn',
          timestamp: Date.now(),
        });
      })

      // Retry Chat Message
      .addCase(retryChatMessage.pending, (state) => {
        state.typing = true;
        state.error = null;
        state.suggestions = [];
      })
      .addCase(retryChatMessage.fulfilled, (state, action) => {
        state.typing = false;
        state.suggestions = action.payload.suggestions || [];
        // Append Fynn response
        state.messages.push({
          id: `fynn_res_${Date.now()}`,
          text: action.payload.response,
          sender: 'fynn',
          timestamp: Date.now(),
        });
      })
      .addCase(retryChatMessage.rejected, (state, action) => {
        state.typing = false;
        state.error = action.payload;
        state.suggestions = [];
        // Add error indicator bubble
        state.messages.push({
          id: `fynn_error_${Date.now()}`,
          text: `Sorry, I had trouble connecting. Please try again! ⚠️`,
          sender: 'fynn',
          timestamp: Date.now(),
        });
      })

      // Fetch Weekly Review
      .addCase(fetchWeeklyReview.pending, (state) => {
        state.weeklyReviewLoading = true;
        state.weeklyReviewError = null;
      })
      .addCase(fetchWeeklyReview.fulfilled, (state, action) => {
        state.weeklyReviewLoading = false;
        state.weeklyReview = action.payload;
      })
      .addCase(fetchWeeklyReview.rejected, (state, action) => {
        state.weeklyReviewLoading = false;
        state.weeklyReviewError = action.payload;
      })

      // Fetch Monthly Review
      .addCase(fetchMonthlyReview.pending, (state) => {
        state.monthlyReviewLoading = true;
        state.monthlyReviewError = null;
      })
      .addCase(fetchMonthlyReview.fulfilled, (state, action) => {
        state.monthlyReviewLoading = false;
        state.monthlyReview = action.payload;
      })
      .addCase(fetchMonthlyReview.rejected, (state, action) => {
        state.monthlyReviewLoading = false;
        state.monthlyReviewError = action.payload;
      });
  },
});

export const {
  clearChatMessages,
  removeLastFailedMessage,
  setSessionDraft,
  setSessionScrollOffset,
  setActiveHistorySearch,
  appendUserMessage,
  appendStreamChunk,
  finalizeStreamMessage,
} = fynnSlice.actions;

export default fynnSlice.reducer;
