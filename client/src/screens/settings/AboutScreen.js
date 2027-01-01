import React from 'react';
import { View, Text, StyleSheet, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import AboutSection from '../../components/profile/AboutSection';
import useAppUpdate from '../../hooks/useAppUpdate';

const AboutScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize } = useTheme();
  const insets = useSafeAreaInsets();
  const { currentVersion } = useAppUpdate();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Header displaying: About           v1.0.0 */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
          About
        </Text>
        <Text style={[styles.headerVersion, { fontFamily: typography.bodyMedium?.fontFamily || typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }]}>
          v{currentVersion || '1.0.0'}
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing.xl, paddingBottom: spacing['4xl'] }} showsVerticalScrollIndicator={false}>
        <AboutSection navigation={navigation} currentVersion={currentVersion || '1.0.0'} />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600', textAlign: 'center', flex: 1, marginLeft: 20 },
  headerVersion: { fontWeight: '600' },
});

export default AboutScreen;
