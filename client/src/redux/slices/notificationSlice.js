import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import AsyncStorage from '@react-native-async-storage/async-storage';
import api from '../../services/api';

const LOCAL_STORAGE_KEY = '@fyno_local_notifications_inbox';

// Helper to compute total unread count from two separate data sources
const calculateTotalUnread = (serverItems, localItems) => {
  const serverUnread = (serverItems || []).filter((item) => !item.read).length;
  const localUnread = (localItems || []).filter((item) => !item.read).length;
  return serverUnread + localUnread;
};

// Async Thunk: Fetch server in-app notifications & load local reminders independently
export const loadNotifications = createAsyncThunk(
  'notifications/loadNotifications',
  async (_, { rejectWithValue }) => {
    try {
      // 1. Load Local Reminders from AsyncStorage
      let localItems = [];
      const storedLocal = await AsyncStorage.getItem(LOCAL_STORAGE_KEY);
      if (storedLocal) {
        localItems = JSON.parse(storedLocal);
      }

      // 2. Load Server Admin In-App Notifications from backend API
      let serverItems = [];
      try {
        const response = await api.get('/app/notifications');
        if (response.data && Array.isArray(response.data)) {
          serverItems = response.data.map((item) => ({
            id: item.id || `server_${item.dbId}`,
            title: item.title,
            message: item.message,
            imageUrl: item.imageUrl || '',
            type: item.type || 'announcement',
            createdAt: item.createdAt || new Date().toISOString(),
            read: item.read === true,
            isServer: true,
          }));
        }
      } catch (e) {
        console.warn('Failed to fetch in-app notifications from backend:', e.message);
      }

      const totalUnread = calculateTotalUnread(serverItems, localItems);

      return {
        serverItems,
        localItems,
        unreadCount: totalUnread,
      };
    } catch (error) {
      return rejectWithValue(error.message || 'Failed to load notifications');
    }
  }
);

// Async Thunk: Mark all server and local notifications as read
export const markAllNotificationsAsRead = createAsyncThunk(
  'notifications/markAllAsRead',
  async (_, { getState }) => {
    // 1. Call backend API to persist read status for server notifications
    try {
      await api.post('/app/notifications/read-all');
    } catch (e) {}

    // 2. Return signal to update local & server items in Redux
    return true;
  }
);

// Save local items helper
const saveLocalItemsToStorage = async (items) => {
  try {
    await AsyncStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {}
};

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: {
    serverItems: [],
    localItems: [],
    unreadCount: 0,
    loading: false,
    error: null,
  },
  reducers: {
    deleteNotificationById: (state, action) => {
      const idToDelete = action.payload;

      // Check if it's a server notification
      if (idToDelete.startsWith('server_')) {
        state.serverItems = state.serverItems.filter((i) => i.id !== idToDelete);
        api.delete(`/app/notifications/${idToDelete.replace('server_', '')}`).catch(() => {});
      } else {
        state.localItems = state.localItems.filter((i) => i.id !== idToDelete);
        saveLocalItemsToStorage(state.localItems);
      }

      state.unreadCount = calculateTotalUnread(state.serverItems, state.localItems);
    },
    clearAllNotifications: (state) => {
      state.serverItems = [];
      state.localItems = [];
      state.unreadCount = 0;
      api.post('/app/notifications/read-all').catch(() => {});
      saveLocalItemsToStorage([]);
    },
    addLocalNotification: (state, action) => {
      const newNotif = {
        id: action.payload.id || `local_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        title: action.payload.title || 'Fyno Reminder',
        message: action.payload.message || 'Don\'t forget to record today\'s expenses 💰',
        type: action.payload.type || 'daily_reminder',
        createdAt: action.payload.createdAt || new Date().toISOString(),
        read: false,
        isServer: false,
      };

      if (!state.localItems.some((i) => i.id === newNotif.id)) {
        state.localItems.unshift(newNotif);
        saveLocalItemsToStorage(state.localItems);
        state.unreadCount = calculateTotalUnread(state.serverItems, state.localItems);
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadNotifications.pending, (state) => {
        state.loading = true;
      })
      .addCase(loadNotifications.fulfilled, (state, action) => {
        state.loading = false;
        state.serverItems = action.payload.serverItems;
        state.localItems = action.payload.localItems;
        state.unreadCount = action.payload.unreadCount;
      })
      .addCase(loadNotifications.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(markAllNotificationsAsRead.fulfilled, (state) => {
        state.serverItems.forEach((item) => { item.read = true; });
        state.localItems.forEach((item) => { item.read = true; });
        saveLocalItemsToStorage(state.localItems);
        state.unreadCount = 0;
      });
  },
});

export const {
  deleteNotificationById,
  clearAllNotifications,
  addLocalNotification,
} = notificationSlice.actions;

export default notificationSlice.reducer;
