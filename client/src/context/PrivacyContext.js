import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PRIVACY_STORAGE_KEY = 'privacy.hideAmounts';

const PrivacyContext = createContext(null);

export const PrivacyProvider = ({ children }) => {
  const [hideAmounts, setHideAmounts] = useState(false);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const loadPrivacyMode = async () => {
      try {
        const value = await AsyncStorage.getItem(PRIVACY_STORAGE_KEY);
        if (value !== null) {
          setHideAmounts(value === 'true');
        }
      } catch (error) {
        console.warn('Failed to load privacy preference:', error);
      } finally {
        setIsReady(true);
      }
    };
    loadPrivacyMode();
  }, []);

  const togglePrivacyMode = useCallback(async () => {
    try {
      const nextValue = !hideAmounts;
      setHideAmounts(nextValue);
      await AsyncStorage.setItem(PRIVACY_STORAGE_KEY, String(nextValue));
    } catch (error) {
      console.warn('Failed to save privacy preference:', error);
    }
  }, [hideAmounts]);

  const value = useMemo(() => ({
    hideAmounts,
    togglePrivacyMode,
    isReady,
  }), [hideAmounts, togglePrivacyMode, isReady]);

  if (!isReady) return null;

  return (
    <PrivacyContext.Provider value={value}>
      {children}
    </PrivacyContext.Provider>
  );
};

export const usePrivacyMode = () => {
  const context = useContext(PrivacyContext);
  if (!context) {
    throw new Error('usePrivacyMode must be used within a PrivacyProvider');
  }
  return context;
};
