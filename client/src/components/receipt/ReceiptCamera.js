import React, { useState, useRef } from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Dimensions } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import Button from '../ui/Button';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const ReceiptCamera = ({ onCapture, onPickFromGallery, onCancel }) => {
  const { colors, spacing, typography, borderRadius } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const cameraRef = useRef(null);

  // Request permissions flow
  if (!permission) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={[styles.centerContainer, { backgroundColor: colors.background, padding: spacing.xl }]}>
        <Text style={[styles.permissionText, { color: colors.textPrimary, fontFamily: typography.bodyMedium.fontFamily }]}>
          We need your permission to show the camera and scan receipts.
        </Text>
        <Button
          title="Grant Camera Permission"
          onPress={requestPermission}
          variant="accent"
          style={{ marginTop: spacing.lg }}
        />
        <Button
          title="Cancel"
          onPress={onCancel}
          variant="ghost"
          style={{ marginTop: spacing.base }}
        />
      </View>
    );
  }

  const handleCapture = async () => {
    if (cameraRef.current && !capturing) {
      try {
        setCapturing(true);
        const options = { quality: 0.85, skipProcessing: false };
        const photo = await cameraRef.current.takePictureAsync(options);
        if (photo && photo.uri) {
          onCapture(photo);
        }
      } catch (err) {
        console.error('ReceiptCamera: Capture error', err);
      } finally {
        setCapturing(false);
      }
    }
  };

  const handleGalleryPick = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        alert('Permission to access camera roll is required!');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 0.85,
      });

      if (!result.canceled && result.assets && result.assets[0].uri) {
        onPickFromGallery(result.assets[0]);
      }
    } catch (err) {
      console.error('ReceiptCamera: Gallery picker error', err);
    }
  };

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={StyleSheet.absoluteFillObject}
        facing="back"
        enableTorch={torchEnabled}
      />
      {/* Semi-transparent Overlay Frame */}
      <View style={[styles.overlayContainer, StyleSheet.absoluteFillObject]}>
        {/* Top segment */}
        <View style={[styles.overlaySection, { backgroundColor: 'rgba(0, 0, 0, 0.45)', flex: 1.5 }]}>
          <View style={styles.headerRow}>
            <Pressable onPress={onCancel} style={styles.iconBtn}>
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </Pressable>
            <Text style={[styles.headerTitle, { fontFamily: typography.bodySemiBold.fontFamily }]}>
              Scan Receipt
            </Text>
            <Pressable onPress={() => setTorchEnabled(!torchEnabled)} style={styles.iconBtn}>
              <Ionicons
                name={torchEnabled ? 'flash' : 'flash-off'}
                size={24}
                color={torchEnabled ? colors.accent : '#FFFFFF'}
              />
            </Pressable>
          </View>
        </View>

        {/* Middle segment containing the scanning box overlay */}
        <View style={styles.middleRow}>
          <View style={[styles.overlaySection, { backgroundColor: 'rgba(0, 0, 0, 0.45)', width: spacing.xl }]} />
          <View style={styles.scanningBox}>
            {/* Corner accents */}
            <View style={[styles.corner, styles.topLeft, { borderColor: colors.accent }]} />
            <View style={[styles.corner, styles.topRight, { borderColor: colors.accent }]} />
            <View style={[styles.corner, styles.bottomLeft, { borderColor: colors.accent }]} />
            <View style={[styles.corner, styles.bottomRight, { borderColor: colors.accent }]} />
          </View>
          <View style={[styles.overlaySection, { backgroundColor: 'rgba(0, 0, 0, 0.45)', width: spacing.xl }]} />
        </View>

        {/* Bottom segment */}
        <View style={[styles.overlaySection, { backgroundColor: 'rgba(0, 0, 0, 0.45)', flex: 2.2, justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xl }]}>
          <Text style={[styles.helperText, { fontFamily: typography.bodyMedium.fontFamily }]}>
            Place the entire receipt inside the frame
          </Text>

          {/* Camera Actions Bar */}
          <View style={styles.actionsBar}>
            <Pressable onPress={handleGalleryPick} style={[styles.galleryButton, { backgroundColor: 'rgba(255, 255, 255, 0.2)' }]}>
              <Ionicons name="images-outline" size={24} color="#FFFFFF" />
            </Pressable>

            <Pressable
              onPress={handleCapture}
              disabled={capturing}
              style={({ pressed }) => [
                styles.captureButtonOuter,
                { borderColor: '#FFFFFF', transform: [{ scale: pressed ? 0.95 : 1 }] }
              ]}
            >
              <View style={[styles.captureButtonInner, { backgroundColor: colors.accent }]} />
            </Pressable>

            <View style={styles.placeholderBtn} />
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  permissionText: {
    textAlign: 'center',
    fontSize: 16,
    lineHeight: 24,
  },
  overlayContainer: {
    flex: 1,
  },
  overlaySection: {
    width: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginTop: 40,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 18,
  },
  iconBtn: {
    padding: 8,
    borderRadius: 20,
  },
  middleRow: {
    flexDirection: 'row',
    height: screenHeight * 0.5,
    width: '100%',
  },
  scanningBox: {
    flex: 1,
    height: '100%',
    position: 'relative',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 12,
  },
  corner: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderWidth: 3,
  },
  topLeft: {
    top: -1,
    left: -1,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 10,
  },
  topRight: {
    top: -1,
    right: -1,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 10,
  },
  bottomLeft: {
    bottom: -1,
    left: -1,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 10,
  },
  bottomRight: {
    bottom: -1,
    right: -1,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 10,
  },
  helperText: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.85,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  actionsBar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    width: '100%',
    paddingHorizontal: 30,
  },
  galleryButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonOuter: {
    width: 74,
    height: 74,
    borderRadius: 37,
    borderWidth: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
  },
  placeholderBtn: {
    width: 50,
    height: 50,
  },
});

export default ReceiptCamera;
