import React from 'react';
import { View, StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme';
import FloatingGlassTabBar from '../components/navigation/FloatingGlassTabBar';
import { TabBarScrollProvider } from '../context/TabBarScrollContext';
import FynnFAB from '../components/fynn/FynnFAB';
import FynnChatScreen from '../screens/fynn/FynnChatScreen';

import PulseScreen from '../screens/pulse/PulseScreen';
import HistoryScreen from '../screens/transactions/HistoryScreen';
import AddTransactionScreen from '../screens/transactions/AddTransactionScreen';
import TransactionDetailScreen from '../screens/transactions/TransactionDetailScreen';
import EditTransactionScreen from '../screens/transactions/EditTransactionScreen';
import InsightsScreen from '../screens/insights/InsightsScreen';
import SettingsScreen from '../screens/settings/SettingsScreen';
import ProfileScreen from '../screens/settings/ProfileScreen';
import EditProfileScreen from '../screens/settings/EditProfileScreen';
import HelpScreen from '../screens/settings/HelpScreen';
import PrivacyScreen from '../screens/settings/PrivacyScreen';
import AboutScreen from '../screens/settings/AboutScreen';
import BudgetScreen from '../screens/plan/BudgetScreen';
import GoalScreen from '../screens/plan/GoalScreen';
import ExportScreen from '../screens/settings/ExportScreen';
import SecurityScreen from '../screens/settings/SecurityScreen';
import DailyReminderScreen from '../screens/settings/DailyReminderScreen';
import UpcomingFeaturesScreen from '../screens/settings/UpcomingFeaturesScreen';
import ReceiptScannerScreen from '../screens/receipt/ReceiptScannerScreen';
import ReceiptReviewScreen from '../screens/receipt/ReceiptReviewScreen';
import StreakScreen from '../screens/pulse/StreakScreen';
import FinancePreferencesScreen from '../screens/settings/FinancePreferencesScreen';
import AIPrivacyScreen from '../screens/settings/AIPrivacyScreen';
import NotificationsScreen from '../screens/settings/NotificationsScreen';
import StorageScreen from '../screens/settings/StorageScreen';
import AdvancedAccountScreen from '../screens/settings/AdvancedAccountScreen';
import NotificationCenterScreen from '../screens/settings/NotificationCenterScreen';
import DailyCheckInScreen from '../screens/pulse/DailyCheckInScreen';
import DailyCheckInReminderScreen from '../screens/settings/DailyCheckInReminderScreen';
import AccountHubScreen from '../screens/settings/AccountHubScreen';
import FinanceHubScreen from '../screens/settings/FinanceHubScreen';
import AIHubScreen from '../screens/settings/AIHubScreen';
import NotificationsHubScreen from '../screens/settings/NotificationsHubScreen';
import AppearanceHubScreen from '../screens/settings/AppearanceHubScreen';
import UpdatesHubScreen from '../screens/settings/UpdatesHubScreen';
import ContactFynoScreen from '../screens/support/ContactFynoScreen';
import SupportFormScreen from '../screens/support/SupportFormScreen';
import SupportInboxScreen from '../screens/support/SupportInboxScreen';
import SupportTicketDetailScreen from '../screens/support/SupportTicketDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

const TabNavigator = () => {
  return (
    <TabBarScrollProvider>
      <Tab.Navigator
        tabBar={(props) => <FloatingGlassTabBar {...props} />}
        screenOptions={{ headerShown: false }}
      >
        <Tab.Screen name="Pulse" component={PulseScreen} />
        <Tab.Screen name="History" component={HistoryScreen} />
        <Tab.Screen
          name="Add"
          component={View}
          listeners={({ navigation }) => ({
            tabPress: (e) => {
              e.preventDefault();
              navigation.navigate('AddTransaction');
            },
          })}
        />
        <Tab.Screen name="Insights" component={InsightsScreen} />
        <Tab.Screen name="Settings" component={SettingsScreen} />
      </Tab.Navigator>
    </TabBarScrollProvider>
  );
};

const withFynn = (WrappedComponent) => {
  return (props) => (
    <View style={{ flex: 1 }}>
      <WrappedComponent {...props} />
      <FynnFAB />
    </View>
  );
};

const FynnTabs = withFynn(TabNavigator);
const FynnAddTransaction = withFynn(AddTransactionScreen);
const FynnTransactionDetail = withFynn(TransactionDetailScreen);
const FynnEditTransaction = withFynn(EditTransactionScreen);
const FynnProfile = withFynn(ProfileScreen);
const FynnEditProfile = withFynn(EditProfileScreen);
const FynnHelp = withFynn(HelpScreen);
const FynnPrivacy = withFynn(PrivacyScreen);
const FynnAbout = withFynn(AboutScreen);
const FynnBudget = withFynn(BudgetScreen);
const FynnGoal = withFynn(GoalScreen);
const FynnExport = withFynn(ExportScreen);
const FynnReceiptReview = withFynn(ReceiptReviewScreen);
const FynnSecurity = withFynn(SecurityScreen);
const FynnDailyReminder = withFynn(DailyReminderScreen);
const FynnDailyCheckInReminder = withFynn(DailyCheckInReminderScreen);
const FynnUpcomingFeatures = withFynn(UpcomingFeaturesScreen);
const FynnStreak = withFynn(StreakScreen);
const FynnFinancePreferences = withFynn(FinancePreferencesScreen);
const FynnAIPrivacy = withFynn(AIPrivacyScreen);
const FynnNotifications = withFynn(NotificationsScreen);
const FynnStorage = withFynn(StorageScreen);
const FynnAdvancedAccount = withFynn(AdvancedAccountScreen);
const FynnAccountHub = withFynn(AccountHubScreen);
const FynnFinanceHub = withFynn(FinanceHubScreen);
const FynnAIHub = withFynn(AIHubScreen);
const FynnNotificationsHub = withFynn(NotificationsHubScreen);
const FynnAppearanceHub = withFynn(AppearanceHubScreen);
const FynnUpdatesHub = withFynn(UpdatesHubScreen);
const FynnContactFyno = withFynn(ContactFynoScreen);
const FynnSupportForm = withFynn(SupportFormScreen);
const FynnSupportInbox = withFynn(SupportInboxScreen);
const FynnSupportTicketDetail = withFynn(SupportTicketDetailScreen);

const MainNavigator = () => {
  return (
    <View style={{ flex: 1 }}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="Tabs" component={FynnTabs} />
        <Stack.Screen
          name="AddTransaction"
          component={FynnAddTransaction}
          options={{ animation: 'slide_from_bottom', presentation: 'modal' }}
        />
        <Stack.Screen
          name="ReceiptScanner"
          component={ReceiptScannerScreen}
          options={{ animation: 'slide_from_bottom', presentation: 'fullScreenModal' }}
        />
        <Stack.Screen
          name="ReceiptReview"
          component={FynnReceiptReview}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="TransactionDetail"
          component={FynnTransactionDetail}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="EditTransaction"
          component={FynnEditTransaction}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Profile"
          component={FynnProfile}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="EditProfile"
          component={FynnEditProfile}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Help"
          component={FynnHelp}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Privacy"
          component={FynnPrivacy}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="About"
          component={FynnAbout}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="FynnChat"
          component={FynnChatScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="BudgetScreen"
          component={FynnBudget}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="GoalScreen"
          component={FynnGoal}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="ExportScreen"
          component={FynnExport}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Security"
          component={FynnSecurity}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="DailyReminder"
          component={FynnDailyReminder}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="DailyCheckInReminder"
          component={FynnDailyCheckInReminder}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="UpcomingFeatures"
          component={FynnUpcomingFeatures}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Streak"
          component={FynnStreak}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="DailyCheckIn"
          component={DailyCheckInScreen}
          options={{ animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="FinancePreferences"
          component={FynnFinancePreferences}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="AIPrivacy"
          component={FynnAIPrivacy}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Notifications"
          component={FynnNotifications}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="Storage"
          component={FynnStorage}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="AdvancedAccount"
          component={FynnAdvancedAccount}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="NotificationCenter"
          component={NotificationCenterScreen}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="AccountHub"
          component={FynnAccountHub}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="FinanceHub"
          component={FynnFinanceHub}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="AIHub"
          component={FynnAIHub}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="NotificationsHub"
          component={FynnNotificationsHub}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="AppearanceHub"
          component={FynnAppearanceHub}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="UpdatesHub"
          component={FynnUpdatesHub}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="ContactFyno"
          component={FynnContactFyno}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="SupportForm"
          component={FynnSupportForm}
          options={{ animation: 'slide_from_bottom', presentation: 'modal' }}
        />
        <Stack.Screen
          name="SupportInbox"
          component={FynnSupportInbox}
          options={{ animation: 'slide_from_right' }}
        />
        <Stack.Screen
          name="SupportTicketDetail"
          component={FynnSupportTicketDetail}
          options={{ animation: 'slide_from_right' }}
        />
      </Stack.Navigator>
    </View>
  );
};

const styles = StyleSheet.create({});

export default MainNavigator;
