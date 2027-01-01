import { Platform, Linking, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Safe dynamic import to prevent runtime crashes if the native module is not compiled in the binary
let Notifications = null;
let isNativeNotificationsAvailable = false;

if (Platform.OS !== 'web') {
  try {
    Notifications = require('expo-notifications');
    if (Notifications && Notifications.setNotificationHandler) {
      Notifications.setNotificationHandler({
        handleNotification: async () => ({
          shouldShowBanner: true,
          shouldShowList: true,
          shouldPlaySound: true,
          shouldSetBadge: false,
        }),
      });

      // Android 8+ requires a notification channel; without it notifications are silently dropped
      if (Platform.OS === 'android' && Notifications.setNotificationChannelAsync) {
        Notifications.setNotificationChannelAsync('default', {
          name: 'Fyno Reminders',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          sound: 'default',
        });
      }

      isNativeNotificationsAvailable = true;
    }
  } catch (error) {
    console.warn(
      'Expo Notifications native module is not registered in this binary. Falling back to mock notifications.',
      error
    );
  }
}

/**
 * Check and request notification permissions
 */
export const requestPermissions = async () => {
  if (Platform.OS === 'web') return true;
  if (!isNativeNotificationsAvailable) {
    Alert.alert(
      'Mock Notifications Mode',
      'The native notification module is not compiled in this client build. Reminders will run in mocked preview mode.',
      [{ text: 'OK' }]
    );
    return false;
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      Alert.alert(
        'Notifications Disabled',
        'Fyno requires notification permissions to send you reminders. Please enable permissions in your device settings.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() }
        ]
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to request notifications permission:', error);
    return false;
  }
};

/**
 * Cancels all Fyno scheduled notifications
 */
export const cancelFynoReminders = async () => {
  if (Platform.OS === 'web' || !isNativeNotificationsAvailable) return;

  try {
    const storedIdsJson = await AsyncStorage.getItem('fyno_reminder_ids');
    if (storedIdsJson) {
      const ids = JSON.parse(storedIdsJson);
      if (Array.isArray(ids)) {
        for (const id of ids) {
          await Notifications.cancelScheduledNotificationAsync(id).catch(err => {
            console.warn(`Failed to cancel Fyno notification ${id}:`, err);
          });
        }
      }
    }
    await AsyncStorage.removeItem('fyno_reminder_ids');
  } catch (e) {
    console.error('Failed to cancel reminders:', e);
  }
};

/**
 * Schedule TIMER 1: Daily Expense Logging Reminder
 */
export const scheduleDailyReminder = async (isEnabled, hh, mm, repeatType, selectedDays, message, sound) => {
  if (Platform.OS === 'web' || !isNativeNotificationsAvailable) {
    console.log('Daily Expense Logging Reminder config mocked:', { isEnabled, hh, mm, repeatType, selectedDays, message, sound });
    return true;
  }

  await cancelFynoReminders();

  if (!isEnabled) {
    return true;
  }

  const permitted = await requestPermissions();
  if (!permitted) {
    return false;
  }

  try {
    const hour = parseInt(hh, 10);
    const minute = parseInt(mm, 10);
    const scheduledIds = [];
    const soundOpt = sound === 'default' ? 'default' : sound === 'silent' ? null : 'default';

    const triggerMessage = message || "Don't forget to record today's expenses. 📝";

    const notificationContent = {
      title: 'Fyno Expense Reminder',
      body: triggerMessage,
      sound: soundOpt,
      data: { screen: 'AddTransaction' },
    };

    if (repeatType === 'Every Day') {
      const id = await Notifications.scheduleNotificationAsync({
        content: notificationContent,
        trigger: { type: 'daily', hour, minute },
      });
      scheduledIds.push(id);
    } else if (repeatType === 'Weekdays') {
      const weekdays = [2, 3, 4, 5, 6];
      for (const day of weekdays) {
        const id = await Notifications.scheduleNotificationAsync({
          content: notificationContent,
          trigger: { type: 'weekly', weekday: day, hour, minute },
        });
        scheduledIds.push(id);
      }
    } else if (repeatType === 'Weekends') {
      const weekends = [7, 1];
      for (const day of weekends) {
        const id = await Notifications.scheduleNotificationAsync({
          content: notificationContent,
          trigger: { type: 'weekly', weekday: day, hour, minute },
        });
        scheduledIds.push(id);
      }
    } else if (repeatType === 'Custom Days') {
      const dayMap = { Sun: 1, Mon: 2, Tue: 3, Wed: 4, Thu: 5, Fri: 6, Sat: 7 };
      for (const dayName of selectedDays) {
        const dayNum = dayMap[dayName];
        if (dayNum !== undefined) {
          const id = await Notifications.scheduleNotificationAsync({
            content: notificationContent,
            trigger: { type: 'weekly', weekday: dayNum, hour, minute },
          });
          scheduledIds.push(id);
        }
      }
    }

    await AsyncStorage.setItem('fyno_reminder_ids', JSON.stringify(scheduledIds));
    return true;
  } catch (error) {
    console.error('Failed to schedule daily expense reminders:', error);
    return false;
  }
};

/**
 * Schedule TIMER 2: Separate Daily Spending Check-In Notification
 */
export const scheduleDailyCheckInReminder = async (isCheckInEnabled, checkInH, checkInM) => {
  if (Platform.OS === 'web' || !isNativeNotificationsAvailable) {
    console.log('Daily Check-In Reminder config mocked:', { isCheckInEnabled, checkInH, checkInM });
    return true;
  }

  if (!isCheckInEnabled) return true;

  try {
    // Check if today's check-in was already completed
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const todayRecord = await AsyncStorage.getItem(`@fyno_daily_checkin_${todayKey}`);

    if (todayRecord) {
      console.log("Today's check-in already completed. Skipping check-in notification timer for today.");
      return true;
    }

    const hour = parseInt(checkInH, 10);
    const minute = parseInt(checkInM, 10);

    const notificationContent = {
      title: 'Fynn Daily Check-In',
      body: 'How was your spending today? Take 30 seconds to help Fynn understand your financial habits.',
      sound: 'default',
      data: { screen: 'DailyCheckIn' },
    };

    const id = await Notifications.scheduleNotificationAsync({
      content: notificationContent,
      trigger: { type: 'daily', hour, minute },
    });

    // Store check-in notification ID
    const storedIdsJson = await AsyncStorage.getItem('fyno_checkin_reminder_ids');
    let ids = storedIdsJson ? JSON.parse(storedIdsJson) : [];
    ids.push(id);
    await AsyncStorage.setItem('fyno_checkin_reminder_ids', JSON.stringify(ids));

    return true;
  } catch (error) {
    console.error('Failed to schedule daily check-in reminder:', error);
    return false;
  }
};

/**
 * Schedule a development-only test notification in 5 seconds
 */
export const scheduleTestNotification = async (message, screenTarget = 'DailyCheckIn') => {
  const triggerMessage = message || "How was your spending today? Take 30 seconds to help Fynn understand your financial habits.";

  if (Platform.OS === 'web' || !isNativeNotificationsAvailable) {
    console.log('Dev test notification mocked (5 seconds):', triggerMessage);
    Alert.alert(
      'Fynn Daily Check-In (Mocked)',
      triggerMessage,
      [{ text: 'Dismiss' }]
    );
    return;
  }

  const permitted = await requestPermissions();
  if (!permitted) return;

  try {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: '🔔 Fynn Daily Check-In',
        body: triggerMessage,
        sound: 'default',
        data: { screen: screenTarget },
      },
      trigger: {
        type: 'timeInterval',
        seconds: 5,
        repeats: false,
      },
    });
  } catch (error) {
    console.error('Failed to send test notification:', error);
  }
};

/**
 * Retrieves the Expo push notification token for remote delivery
 */
export const getExpoPushToken = async () => {
  if (Platform.OS === 'web' || !isNativeNotificationsAvailable) return null;

  try {
    const permitted = await requestPermissions();
    if (!permitted) return null;

    const tokenData = await Notifications.getExpoPushTokenAsync({
      projectId: 'a10fca99-8242-46a4-9742-94fff4560c28',
    });
    return tokenData.data;
  } catch (error) {
    console.warn('Failed to retrieve Expo push token (falling back to dev mock token):', error.message);
    return 'ExponentPushToken[MockTokenForHarshilDevMode]';
  }
};
