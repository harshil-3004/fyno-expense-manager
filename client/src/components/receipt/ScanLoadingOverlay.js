import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, ActivityIndicator, Dimensions } from 'react-native';
import { useTheme } from '../../theme';

const { width: screenWidth } = Dimensions.get('window');

const ScanLoadingOverlay = ({ scanState }) => {
  const { colors, spacing, typography, borderRadius } = useTheme();
  const pulseAnim = useRef(new Animated.Value(0.4)).current;
  const lineAnim = useRef(new Animated.Value(0)).current;

  // Pulse animation for glow effect
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.4,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [pulseAnim]);

  // Scanning laser line animation
  useEffect(() => {
    const laser = Animated.loop(
      Animated.sequence([
        Animated.timing(lineAnim, {
          toValue: 1,
          duration: 2000,
          useNativeDriver: true,
        }),
        Animated.timing(lineAnim, {
          toValue: 0,
          duration: 2000,
          useNativeDriver: true,
        }),
      ])
    );
    laser.start();
    return () => laser.stop();
  }, [lineAnim]);

  if (scanState !== 'compressing' && scanState !== 'scanning') return null;

  const getStatusText = () => {
    if (scanState === 'compressing') {
      return 'Optimizing image size...';
    }
    return 'Reading your receipt with Fynn AI...';
  };

  const laserTranslateY = lineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, screenWidth * 0.7],
  });

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={[styles.card, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.xl }]}>
        
        {/* Animated Scan Frame preview */}
        <View style={[styles.scanFrame, { borderColor: colors.border }]}>
          {/* Laser scanning line */}
          <Animated.View
            style={[
              styles.laserLine,
              {
                backgroundColor: colors.accent,
                transform: [{ translateY: laserTranslateY }],
                shadowColor: colors.accent,
                shadowOpacity: 0.8,
                shadowRadius: 5,
              },
            ]}
          />
        </View>

        <Animated.View style={{ opacity: pulseAnim }}>
          <Text style={[styles.loadingText, { color: colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily }]}>
            {getStatusText()}
          </Text>
        </Animated.View>
        <Text style={[styles.subText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily }]}>
          This usually takes less than 6 seconds
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  card: {
    width: screenWidth * 0.85,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  scanFrame: {
    width: screenWidth * 0.5,
    height: screenWidth * 0.7,
    borderWidth: 2,
    borderRadius: 8,
    borderStyle: 'dashed',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    position: 'relative',
    overflow: 'hidden',
  },
  spinner: {
    transform: [{ scale: 1.2 }],
  },
  laserLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 3,
    width: '100%',
  },
  loadingText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 8,
  },
  subText: {
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.8,
  },
});

export default ScanLoadingOverlay;
