import React, { useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  PanResponder,
  Animated,
  Pressable,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';

/**
 * SwipeableRow Component
 * A custom, pure JS gesture row that reveals Edit (left swipe) and Delete (right swipe)
 * actions using PanResponder and Animated transitions.
 */
const SwipeableRow = ({ children, onEdit, onDelete, swipeEnabled = true }) => {
  const { colors, spacing } = useTheme();

  // Animation values
  const translateX = useRef(new Animated.Value(0)).current;

  // Track active swipe state: 0 = closed, 1 = left open (Edit), -1 = right open (Delete)
  const swipeState = useRef(0);

  const editActionWidth = 70;
  const deleteActionWidth = 70;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (!swipeEnabled) return false;
        // Only trigger gesture handler if drag is mostly horizontal
        const { dx, dy } = gestureState;
        return Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy);
      },
      onPanResponderGrant: () => {
        // Stop any active animations
        translateX.stopAnimation();
      },
      onPanResponderMove: (_, gestureState) => {
        const { dx } = gestureState;
        // Calculate new translation based on current swipeState
        let newX = dx;
        if (swipeState.current === 1) {
          newX = editActionWidth + dx;
        } else if (swipeState.current === -1) {
          newX = -deleteActionWidth + dx;
        }

        // Clamp values to prevent excessive swiping
        if (newX > editActionWidth * 1.5) {
          newX = editActionWidth * 1.5;
        } else if (newX < -deleteActionWidth * 1.5) {
          newX = -deleteActionWidth * 1.5;
        }

        translateX.setValue(newX);
      },
      onPanResponderRelease: (_, gestureState) => {
        const { vx, dx } = gestureState;
        let currentX = 0;
        translateX.stopAnimation((value) => {
          currentX = value;
        });

        // Determine destination based on velocity and swipe distance
        let toValue = 0;
        let newState = 0;

        if (currentX > editActionWidth / 2 || vx > 0.5) {
          // Snap open left (Edit)
          toValue = editActionWidth;
          newState = 1;
        } else if (currentX < -deleteActionWidth / 2 || vx < -0.5) {
          // Snap open right (Delete)
          toValue = -deleteActionWidth;
          newState = -1;
        }

        swipeState.current = newState;

        Animated.spring(translateX, {
          toValue,
          friction: 6,
          tension: 40,
          useNativeDriver: true,
        }).start();
      },
    })
  ).current;

  const close = () => {
    swipeState.current = 0;
    Animated.spring(translateX, {
      toValue: 0,
      friction: 6,
      tension: 40,
      useNativeDriver: true,
    }).start();
  };

  const handleEditPress = () => {
    close();
    onEdit?.();
  };

  const handleDeletePress = () => {
    close();
    onDelete?.();
  };

  return (
    <View style={styles.container}>
      {/* Background action layers */}
      <View style={styles.actionsBackground}>
        {/* Left Action: Edit */}
        <View style={[styles.leftActionContainer, { width: editActionWidth, backgroundColor: colors.accent + '20' }]}>
          <Pressable onPress={handleEditPress} style={styles.actionPressable}>
            <Ionicons name="pencil-outline" size={20} color={colors.accent} />
            <Text style={[styles.actionText, { color: colors.accent, marginTop: 2 }]}>Edit</Text>
          </Pressable>
        </View>

        {/* Right Action: Delete */}
        <View style={[styles.rightActionContainer, { width: deleteActionWidth, backgroundColor: colors.expenseAccent + '20' }]}>
          <Pressable onPress={handleDeletePress} style={styles.actionPressable}>
            <Ionicons name="trash-outline" size={20} color={colors.expenseAccent} />
            <Text style={[styles.actionText, { color: colors.expenseAccent, marginTop: 2 }]}>Delete</Text>
          </Pressable>
        </View>
      </View>

      {/* Swipeable Foreground content card */}
      <Animated.View
        style={{
          transform: [{ translateX }],
          backgroundColor: colors.background,
        }}
        {...panResponder.panHandlers}
      >
        {children}
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    overflow: 'hidden',
  },
  actionsBackground: {
    ...StyleSheet.absoluteFillObject,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  leftActionContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
  },
  rightActionContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    height: '100%',
    marginLeft: 'auto',
  },
  actionPressable: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  actionText: {
    fontSize: 10,
    fontWeight: '600',
  },
});

export default SwipeableRow;
