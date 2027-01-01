import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { useSelector, useDispatch } from 'react-redux';
import { loadProfile, setInitialLoadingDone } from '../redux/slices/authSlice';
import { useTheme } from '../theme';
import storage from '../utils/storage';
import useAppUpdate from '../hooks/useAppUpdate';
import UpdateDialog from '../components/ui/UpdateDialog';
import appSettingsService from '../services/appSettingsService';
import { getExpoPushToken } from '../services/notificationService';
import api from '../services/api';

import AuthNavigator from './AuthNavigator';
import MainNavigator from './MainNavigator';
import OnboardingScreen from '../screens/onboarding/OnboardingScreen';

const AppNavigator = () => {
  const { colors } = useTheme();
  const dispatch = useDispatch();
  const { isAuthenticated, hasOnboarded, initialLoading } = useSelector((state) => state.auth);
  const [checkingOnboarding, setCheckingOnboarding] = useState(true);
  const [onboarded, setOnboarded] = useState(false);
  const [maintenance, setMaintenance] = useState(false);

  // Auto-check for updates after app loads (only when authenticated)
  const {
    showDialog,
    updateInfo,
    dismissDialog,
    openDownload,
  } = useAppUpdate({ autoCheck: isAuthenticated && !initialLoading });

  useEffect(() => {
    const init = async () => {
      // Check onboarding status
      const hasOnb = await storage.hasOnboarded();
      setOnboarded(hasOnb);
      setCheckingOnboarding(false);

      // Fetch remote settings
      try {
        const settings = await appSettingsService.getSettings();
        setMaintenance(settings.maintenanceMode);
      } catch (err) {
        console.warn('Failed to fetch settings during app init:', err);
      }

      // Attempt auto-login
      dispatch(loadProfile()).finally(() => {
        dispatch(setInitialLoadingDone());
      });
    };
    init();
  }, [dispatch]);

  useEffect(() => {
    if (isAuthenticated) {
      const registerPush = async () => {
        try {
          console.log('AppNavigator: Attempting to retrieve Expo push token...');
          const token = await getExpoPushToken();
          if (token) {
            console.log('AppNavigator: Registering Expo push token with backend:', token);
            await api.put('/auth/profile', { pushToken: token });
          } else {
            console.warn('AppNavigator: Expo push token is null (check notification permissions or dev-client native compilation).');
          }
        } catch (err) {
          console.warn('AppNavigator: Failed to register push token with server:', err);
        }
      };
      registerPush();
    }
  }, [isAuthenticated]);

  if (initialLoading || checkingOnboarding) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  // Show maintenance screen if backend mode is enabled
  if (maintenance) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background, padding: 32 }}>
        <Text style={{ fontSize: 64, marginBottom: 16 }}>🚧</Text>
        <Text style={{ fontFamily: 'Inter_700Bold', fontSize: 24, color: colors.textPrimary, textAlign: 'center', marginBottom: 8 }}>
          Under Maintenance
        </Text>
        <Text style={{ fontFamily: 'Inter_400Regular', fontSize: 14, color: colors.textSecondary, textAlign: 'center', lineHeight: 22, maxWidth: 280 }}>
          Fyno is currently under scheduled maintenance to upgrade database servers. Please check back in a few minutes!
        </Text>
      </View>
    );
  }

  // Show onboarding if not completed
  if (!onboarded && !hasOnboarded) {
    return <OnboardingScreen />;
  }

  // Show auth if not authenticated
  if (!isAuthenticated) {
    return <AuthNavigator />;
  }

  // Main app with update dialog overlay
  return (
    <>
      <MainNavigator />
      <UpdateDialog
        visible={showDialog}
        latestVersion={updateInfo?.latestVersion || ''}
        releaseNotes={updateInfo?.releaseNotes || []}
        mandatory={updateInfo?.mandatory || false}
        mandatoryReason={updateInfo?.mandatoryReason || ''}
        onUpdate={openDownload}
        onLater={dismissDialog}
      />
    </>
  );
};

export default AppNavigator;

