import { useState, useEffect, useCallback, useRef } from 'react';
import { Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import updateService from '../services/updateService';

const LAST_CHECKED_KEY = '@fyno_update_last_checked';

/**
 * useAppUpdate — Custom hook for managing app update state.
 *
 * Used by both AppNavigator (auto-check) and SettingsScreen (manual check).
 *
 * @param {Object}  options
 * @param {boolean} options.autoCheck - If true, automatically checks ~3s after mount
 * @returns {Object} Update state and actions
 */
const useAppUpdate = ({ autoCheck = false } = {}) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [updateInfo, setUpdateInfo] = useState(null);
  const [showDialog, setShowDialog] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  // Track whether the user dismissed the dialog this session
  const dismissedRef = useRef(false);

  // Load last checked timestamp on mount
  useEffect(() => {
    const loadLastChecked = async () => {
      try {
        const stored = await AsyncStorage.getItem(LAST_CHECKED_KEY);
        if (stored) setLastChecked(stored);
      } catch (e) {
        // Silently fail
      }
    };
    loadLastChecked();
  }, []);

  /**
   * Save the current timestamp as "last checked".
   */
  const saveLastChecked = useCallback(async () => {
    try {
      const now = new Date().toISOString();
      await AsyncStorage.setItem(LAST_CHECKED_KEY, now);
      setLastChecked(now);
    } catch (e) {
      // Silently fail
    }
  }, []);

  /**
   * Perform the update check.
   * @param {Object}  options
   * @param {boolean} options.silent - If true, don't show dialog when already up to date (used for auto-check)
   * @returns {Object} The update check result
   */
  const checkForUpdate = useCallback(async ({ silent = false } = {}) => {
    setLoading(true);
    setError(null);

    const result = await updateService.checkForUpdate();

    setLoading(false);
    await saveLastChecked();

    if (result.error) {
      setError(result.error);
      setUpdateInfo(null);
      setShowDialog(false);
      return result;
    }

    setUpdateInfo(result);

    if (result.updateAvailable) {
      // For auto-checks, respect the session dismiss
      if (silent && dismissedRef.current) {
        setShowDialog(false);
      } else {
        setShowDialog(true);
      }
    } else {
      setShowDialog(false);
    }

    return result;
  }, [saveLastChecked]);

  /**
   * Dismiss the update dialog (user pressed "Later").
   * Sets a session flag so auto-check won't re-show it.
   */
  const dismissDialog = useCallback(() => {
    dismissedRef.current = true;
    setShowDialog(false);
  }, []);

  /**
   * Open the download URL in the system browser.
   * Supports future update types (Play Store, App Store).
   */
  const openDownload = useCallback(async () => {
    if (!updateInfo?.downloadUrl) return;

    try {
      const url = updateInfo.downloadUrl;

      // Future-proof: handle different update types
      // For now, all types open the URL in the system browser
      // When Play Store / App Store integration is added,
      // this switch can route to native in-app update APIs
      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      }
    } catch (e) {
      console.error('Failed to open download URL:', e);
    }
  }, [updateInfo]);

  // Auto-check on mount (with delay)
  useEffect(() => {
    if (!autoCheck) return;

    const timer = setTimeout(() => {
      checkForUpdate({ silent: true });
    }, 3000); // 3 second delay after mount

    return () => clearTimeout(timer);
  }, [autoCheck]); // intentionally exclude checkForUpdate to only run once

  return {
    loading,
    error,
    updateInfo,
    showDialog,
    lastChecked,
    checkForUpdate,
    dismissDialog,
    openDownload,
    currentVersion: updateService.getCurrentVersion(),
  };
};

export default useAppUpdate;
