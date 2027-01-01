import React, { useEffect, memo } from 'react';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../../theme';
import { useTabBarScroll } from '../../context/TabBarScrollContext';

// Helper for haptic feedback
const triggerHaptic = (style = Haptics.ImpactFeedbackStyle.Light) => {
  try {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(style);
    }
  } catch (e) {
    // Ignore haptic errors on unsupported platforms
  }
};

// Tab Icon Resolver - Bold / Filled variants for maximum clarity
const getTabIcon = (routeName) => {
  switch (routeName) {
    case 'Pulse':
      return 'home';
    case 'History':
      return 'time';
    case 'Add':
      return 'add';
    case 'Insights':
      return 'stats-chart';
    case 'Fynn':
      return 'sparkles';
    case 'Settings':
    case 'Profile':
      return 'person';
    default:
      return 'sparkles';
  }
};

// Individual Standard Tab Item Component
const TabItem = memo(({ route, isFocused, onPress, colors, isDark }) => {
  const scale = useSharedValue(isFocused ? 1.08 : 1);
  const opacity = useSharedValue(isFocused ? 1 : 0.65);

  useEffect(() => {
    scale.value = withSpring(isFocused ? 1.08 : 1, {
      damping: 15,
      stiffness: 220,
    });
    opacity.value = withTiming(isFocused ? 1 : 0.65, { duration: 180 });
  }, [isFocused]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.92, { damping: 15, stiffness: 300 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(isFocused ? 1.08 : 1, { damping: 15, stiffness: 220 });
  };

  const handlePress = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  const iconName = getTabIcon(route.name);
  const iconColor = isFocused ? colors.accent : colors.tabBarInactive;

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.tabItemPressable}
      accessibilityRole="button"
      accessibilityState={isFocused ? { selected: true } : {}}
      accessibilityLabel={route.name}
    >
      <Animated.View
        style={[
          styles.tabItemContainer,
          isFocused && {
            backgroundColor: isDark
              ? 'rgba(255, 255, 255, 0.1)'
              : 'rgba(99, 102, 241, 0.1)',
          },
          animatedStyle,
        ]}
      >
        <Ionicons name={iconName} size={22} color={iconColor} />
      </Animated.View>
    </Pressable>
  );
});

// Center Hero "+" Button Component
const CenterPlusButton = memo(({ route, onPress, colors }) => {
  const btnScale = useSharedValue(1);
  const btnRotate = useSharedValue(0);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: btnScale.value },
      { rotate: `${btnRotate.value}deg` },
    ],
  }));

  const handlePressIn = () => {
    btnScale.value = withSpring(0.94, { damping: 15, stiffness: 300 });
    btnRotate.value = withSpring(10, { damping: 12, stiffness: 250 });
  };

  const handlePressOut = () => {
    btnScale.value = withSpring(1, { damping: 15, stiffness: 300 });
    btnRotate.value = withSpring(0, { damping: 12, stiffness: 250 });
  };

  const handlePress = () => {
    triggerHaptic(Haptics.ImpactFeedbackStyle.Medium);
    onPress();
  };

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={styles.centerButtonWrapper}
      accessibilityRole="button"
      accessibilityLabel="Add transaction"
    >
      <Animated.View
        style={[
          styles.centerButton,
          {
            backgroundColor: colors.accent,
            shadowColor: colors.accent,
          },
          animatedStyle,
        ]}
      >
        <Ionicons name="add" size={28} color="#FFFFFF" />
      </Animated.View>
    </Pressable>
  );
});

// Main Floating Glass Tab Bar Component
const FloatingGlassTabBar = ({ state, descriptors, navigation }) => {
  const { colors, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const { tabBarTranslateY, tabBarOpacity } = useTabBarScroll();

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: tabBarTranslateY.value }],
    opacity: tabBarOpacity.value,
  }));

  const bottomMargin = Math.max(insets.bottom + 8, 16);

  return (
    <Animated.View
      style={[
        styles.floatingContainer,
        {
          bottom: bottomMargin,
          shadowColor: '#000000',
          shadowOpacity: isDark ? 0.35 : 0.08,
        },
        containerAnimatedStyle,
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 75 : 45}
        tint={isDark ? 'dark' : 'light'}
        style={styles.blurView}
      />
      <View
        style={[
          styles.glassOverlay,
          {
            backgroundColor: isDark
              ? 'rgba(20, 23, 36, 0.68)'
              : 'rgba(255, 255, 255, 0.78)',
            borderColor: isDark
              ? 'rgba(255, 255, 255, 0.12)'
              : 'rgba(255, 255, 255, 0.65)',
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const isAddButton = route.name === 'Add';

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          if (isAddButton) {
            return (
              <CenterPlusButton
                key={route.key}
                route={route}
                onPress={onPress}
                colors={colors}
              />
            );
          }

          return (
            <TabItem
              key={route.key}
              route={route}
              isFocused={isFocused}
              onPress={onPress}
              colors={colors}
              isDark={isDark}
            />
          );
        })}
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  floatingContainer: {
    position: 'absolute',
    left: 20,
    right: 20,
    height: 72,
    borderRadius: 999,
    shadowOffset: { width: 0, height: 10 },
    shadowRadius: 24,
    elevation: Platform.OS === 'android' ? 6 : 0,
    zIndex: 1000,
  },
  blurView: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    overflow: 'hidden',
  },
  glassOverlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 12,
  },
  tabItemPressable: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    minWidth: 44,
    minHeight: 44,
  },
  tabItemContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  centerButtonWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 60,
    height: 72,
    zIndex: 10,
  },
  centerButton: {
    width: 54,
    height: 54,
    borderRadius: 27,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -22,
    shadowOffset: { width: 0, height: 6 },
    shadowRadius: 12,
    shadowOpacity: 0.38,
    elevation: 8,
  },
});

export default memo(FloatingGlassTabBar);
