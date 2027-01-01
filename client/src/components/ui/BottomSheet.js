import React, { useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  Animated,
  Dimensions,
  PanResponder,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

const BottomSheet = ({ visible, onClose, title, children, customColors, renderInline = false }) => {
  const theme = useTheme();
  const colors = customColors || theme.colors;
  const { borderRadius, spacing, typography, fontSize } = theme;

  // Animations
  const animValue = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(animValue, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(animValue, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, animValue]);

  const handleClose = () => {
    Animated.timing(animValue, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => {
      onClose?.();
    });
  };

  // Interpolate for backdrop opacity
  const backdropOpacity = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.4],
  });

  // Interpolate for sheet translation
  const translateY = animValue.interpolate({
    inputRange: [0, 1],
    outputRange: [SCREEN_HEIGHT * 0.5, 0],
  });

  // Setup pan responder for swipe down dismiss
  const pan = useRef(new Animated.ValueXY()).current;
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldPanResponder: () => true,
      onPanResponderMove: (evt, gestureState) => {
        if (gestureState.dy > 0) {
          pan.setValue({ x: 0, y: gestureState.dy });
        }
      },
      onPanResponderRelease: (evt, gestureState) => {
        if (gestureState.dy > 80) {
          Animated.timing(pan, {
            toValue: { x: 0, y: SCREEN_HEIGHT },
            duration: 150,
            useNativeDriver: true,
          }).start(() => {
            onClose?.();
            pan.setValue({ x: 0, y: 0 });
          });
        } else {
          Animated.spring(pan, {
            toValue: { x: 0, y: 0 },
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const combinedTranslateY = Animated.add(translateY, pan.y);

  if (!visible) return null;

  const content = (
    <View style={styles.container}>
      {/* Backdrop */}
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: colors.overlay, opacity: backdropOpacity }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={handleClose} />
      </Animated.View>

      {/* Bottom Sheet Container */}
      <Animated.View
        style={[
          styles.sheetContainer,
          {
            backgroundColor: colors.surfaceElevated || colors.surface || '#171B27',
            borderTopLeftRadius: borderRadius.sheet || 28,
            borderTopRightRadius: borderRadius.sheet || 28,
            borderTopColor: colors.border,
            borderTopWidth: Platform.OS === 'android' ? 0 : 0.5,
            paddingBottom: spacing['2xl'] || 32,
            transform: [{ translateY: combinedTranslateY }],
          },
        ]}
      >
        {/* Header Drag Bar */}
        <View {...panResponder.panHandlers} style={styles.dragHandler}>
          <View style={[styles.dragBar, { backgroundColor: colors.divider }]} />
        </View>

        {/* Title Row */}
        <View style={[styles.header, { paddingHorizontal: spacing.xl, paddingBottom: spacing.md }]}>
          <Text
            style={{
              fontFamily: typography.h3.fontFamily,
              fontSize: fontSize.xl,
              color: colors.textPrimary,
              flex: 1,
            }}
          >
            {title}
          </Text>
          <Pressable
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              {
                backgroundColor: colors.surfaceVariant,
                borderRadius: borderRadius.pill,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="close" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Body Content */}
        <View style={{ paddingHorizontal: spacing.xl }}>{children}</View>
      </Animated.View>
    </View>
  );

  if (renderInline) {
    return (
      <View style={styles.inlineContainer}>
        {content}
      </View>
    );
  }

  return (
    <Modal
      transparent
      visible={visible}
      animationType="none"
      onRequestClose={handleClose}
    >
      {content}
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  inlineContainer: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
    elevation: 999,
  },
  sheetContainer: {
    width: '100%',
    maxHeight: '80%',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -4 },
        shadowOpacity: 0.08,
        shadowRadius: 16,
      },
      android: {
        elevation: 24,
      },
    }),
  },
  dragHandler: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: 12,
  },
  dragBar: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeButton: {
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
});

export default BottomSheet;
