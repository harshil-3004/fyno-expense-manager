import React, { useEffect } from 'react';
import { View, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import ReceiptCamera from '../../components/receipt/ReceiptCamera';
import ScanLoadingOverlay from '../../components/receipt/ScanLoadingOverlay';
import useReceiptScanner from '../../hooks/useReceiptScanner';
import Button from '../../components/ui/Button';

const ReceiptScannerScreen = ({ navigation }) => {
  const { colors, spacing, typography, borderRadius } = useTheme();
  const {
    scanState,
    receiptData,
    error,
    captureReceipt,
    retakeReceipt,
    resetScanner,
  } = useReceiptScanner();

  // Reset scanner state when screen focuses
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      resetScanner();
    });
    return unsubscribe;
  }, [navigation, resetScanner]);

  // Navigate to review screen when parsing completes successfully or partially
  useEffect(() => {
    if ((scanState === 'success' || scanState === 'partial') && receiptData) {
      navigation.navigate('ReceiptReview', { receiptData });
    }
  }, [scanState, receiptData, navigation]);

  const handleCapture = async (photo) => {
    try {
      // Send photo uri (photo holds asset info, photo.uri is the path)
      const uri = photo.uri || photo;
      await captureReceipt(uri);
    } catch (err) {
      console.error('ReceiptScannerScreen: Capture error', err);
    }
  };

  const handleCancel = () => {
    navigation.goBack();
  };

  // Determine if camera should be active
  // Camera is turned off (unmounted) during compressing and scanning phases
  const isCameraActive = scanState === 'idle';

  if (scanState === 'error') {
    return (
      <View style={[styles.errorContainer, { backgroundColor: colors.background, padding: spacing.xl }]}>
        <View style={[styles.errorCard, { backgroundColor: colors.surface, borderRadius: borderRadius.xl, padding: spacing.xl }]}>
          <Ionicons name="alert-circle-outline" size={60} color={colors.danger} style={{ marginBottom: spacing.base }} />
          
          <Text style={[styles.errorTitle, { color: colors.textPrimary, fontFamily: typography.bodySemiBold.fontFamily }]}>
            Unable to Read Receipt
          </Text>
          
          <Text style={[styles.errorText, { color: colors.textSecondary, fontFamily: typography.body.fontFamily }]}>
            {error || "We couldn't read the details from this receipt image. It might be too blurry, folded, or poorly lit."}
          </Text>

          <Button
            title="Retake Photo"
            onPress={retakeReceipt}
            variant="accent"
            size="lg"
            style={{ width: '100%', marginTop: spacing.xl }}
            icon={<Ionicons name="camera-outline" size={20} color={colors.primary} />}
          />

          <Button
            title="Enter Manually"
            onPress={handleCancel}
            variant="secondary"
            size="lg"
            style={{ width: '100%', marginTop: spacing.base }}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {isCameraActive ? (
        <ReceiptCamera
          onCapture={handleCapture}
          onPickFromGallery={handleCapture}
          onCancel={handleCancel}
        />
      ) : (
        /* Solid background with simple scanning loader (Camera unmounted and turned off) */
        <ScanLoadingOverlay scanState={scanState} />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorCard: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  errorTitle: {
    fontSize: 20,
    marginBottom: 12,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 20,
  },
});

export default ReceiptScannerScreen;
