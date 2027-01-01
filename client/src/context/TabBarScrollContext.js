import React, { createContext, useContext, useCallback } from 'react';
import { useSharedValue, useAnimatedScrollHandler, withSpring, withTiming } from 'react-native-reanimated';

const TabBarScrollContext = createContext(null);

export const TabBarScrollProvider = ({ children }) => {
  const tabBarTranslateY = useSharedValue(0);
  const tabBarOpacity = useSharedValue(1);
  const lastScrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const currentY = event.contentOffset.y;
      const diff = currentY - lastScrollY.value;

      // Hide tab bar on scroll down past threshold
      if (currentY > 60 && diff > 8) {
        tabBarTranslateY.value = withTiming(100, { duration: 250 });
        tabBarOpacity.value = withTiming(0, { duration: 200 });
      } else if (diff < -5 || currentY <= 20) {
        // Show tab bar on scroll up or near top
        tabBarTranslateY.value = withSpring(0, { damping: 18, stiffness: 220 });
        tabBarOpacity.value = withTiming(1, { duration: 200 });
      }

      lastScrollY.value = currentY;
    },
  });

  const showTabBar = useCallback(() => {
    'worklet';
    tabBarTranslateY.value = withSpring(0, { damping: 18, stiffness: 220 });
    tabBarOpacity.value = withTiming(1, { duration: 200 });
  }, [tabBarTranslateY, tabBarOpacity]);

  return (
    <TabBarScrollContext.Provider
      value={{
        tabBarTranslateY,
        tabBarOpacity,
        scrollHandler,
        showTabBar,
      }}
    >
      {children}
    </TabBarScrollContext.Provider>
  );
};

export const useTabBarScroll = () => {
  const context = useContext(TabBarScrollContext);
  if (!context) {
    return {
      tabBarTranslateY: { value: 0 },
      tabBarOpacity: { value: 1 },
      scrollHandler: null,
      showTabBar: () => {},
    };
  }
  return context;
};

export default TabBarScrollContext;
