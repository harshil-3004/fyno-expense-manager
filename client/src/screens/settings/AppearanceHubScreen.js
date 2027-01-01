import React from 'react';
import { View, StyleSheet, Pressable } from 'react-native';
import { useTheme } from '../../theme';
import AppearanceModal from '../../components/ui/AppearanceModal';

const AppearanceHubScreen = ({ navigation }) => {
  const { colors } = useTheme();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <AppearanceModal
        visible={true}
        onClose={() => (navigation?.canGoBack() ? navigation.goBack() : navigation.navigate('Tabs', { screen: 'Settings' }))}
      />
    </View>
  );
};

export default AppearanceHubScreen;

