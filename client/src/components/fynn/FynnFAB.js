import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Animated, StyleSheet, Image, View } from 'react-native';
import { useNavigation, useNavigationState } from '@react-navigation/native';
import { useTheme } from '../../theme';
import appSettingsService from '../../services/appSettingsService';
import AlertModal from '../ui/AlertModal';

/**
 * Fynn Floating Action Button (FAB)
 * Custom 3D refined AI avatar icon positioned bottom-right.
 * Pure transparent floating avatar with smooth pulsing neon aura ring.
 *
 * Restricted to primary main screens (Pulse / Home & Insights).
 * Automatically hidden on Profile, History, Chat, Forms, and Sub-pages.
 */
const FynnFAB = () => {
  const { colors, shadows } = useTheme();
  const navigation = useNavigation();
  const [enableAI, setEnableAI] = useState(true);
  const [showBlocker, setShowBlocker] = useState(false);

  // Active route tracking
  const currentRouteName = useNavigationState((state) => {
    if (!state) return null;
    let route = state.routes[state.index];
    while (route.state && route.state.routes) {
      route = route.state.routes[route.state.index];
    }
    return route.name;
  });

  const scaleAnim = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0.35)).current;
  const pulseScale = useRef(new Animated.Value(1)).current;

  // Entry animation — pop in
  useEffect(() => {
    Animated.spring(scaleAnim, {
      toValue: 1,
      tension: 65,
      friction: 7,
      useNativeDriver: true,
    }).start();

    const fetchSettings = async () => {
      const settings = await appSettingsService.getSettings();
      setEnableAI(settings.enableAI);
    };
    fetchSettings();
  }, [scaleAnim]);

  // Premium pulsing cyan aura
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(glowAnim, {
            toValue: 0.7,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(glowAnim, {
            toValue: 0.3,
            duration: 1800,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 1.12,
            duration: 1800,
            useNativeDriver: true,
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 1800,
            useNativeDriver: true,
          }),
        ]),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [glowAnim, pulseScale]);

  // Only display FAB on primary screens (Pulse & Insights) AFTER all React hooks are executed
  const ALLOWED_SCREENS = ['Pulse', 'Insights'];
  if (currentRouteName && !ALLOWED_SCREENS.includes(currentRouteName)) {
    return null;
  }

  const handlePress = () => {
    Animated.sequence([
      Animated.timing(scaleAnim, {
        toValue: 0.88,
        duration: 90,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 280,
        friction: 9,
        useNativeDriver: true,
      }),
    ]).start();

    if (!enableAI) {
      setShowBlocker(true);
      return;
    }

    navigation.navigate('FynnChat');
  };

  return (
    <>
      <Animated.View
        style={[
          styles.container,
          {
            transform: [{ scale: scaleAnim }],
          },
        ]}
      >
        {/* Pulsing Outer Neon Glow Aura */}
        <Animated.View
          style={[
            styles.glowRing,
            {
              backgroundColor: '#06B6D4',
              opacity: glowAnim,
              transform: [{ scale: pulseScale }],
            },
          ]}
        />

        {/* Main Pure Transparent FAB Pressable Button */}
        <Pressable
          onPress={handlePress}
          style={({ pressed }) => [
            styles.button,
            {
              transform: [{ scale: pressed ? 0.92 : 1 }],
            },
          ]}
        >
          <Image
            source={require('../../../assets/fynn_avatar.png')}
            style={styles.avatarImage}
            resizeMode="contain"
          />
        </Pressable>
      </Animated.View>

      <AlertModal
        visible={showBlocker}
        title="System Maintenance"
        message="Fynn AI is currently under maintenance. Please try again after some time!"
        icon="🤖"
        buttonText="Close"
        onClose={() => setShowBlocker(false)}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 96,
    right: 20,
    width: 68,
    height: 68,
    zIndex: 9999,
    elevation: 9999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  button: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
  },
  avatarImage: {
    width: 58,
    height: 58,
  },
});

export default FynnFAB;
