import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  RefreshControl,
  Pressable,
  StyleSheet,
  Animated,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import api from '../../services/api';
import upcomingFeatureService from '../../services/upcomingFeatureService';

// Status styling configuration
const STATUS_CONFIG = {
  planned: { label: 'Planned', emoji: '💡', color: '#8B5CF6' },
  development: { label: 'In Development', emoji: '🟢', color: '#10B981' },
  testing: { label: 'Beta Testing', emoji: '🧪', color: '#F59E0B' },
  released: { label: 'Released', emoji: '✅', color: '#3B82F6' },
};

// ── Animated Feature Card ──
const FeatureCard = ({ feature, index, colors, spacing, typography, fontSize, borderRadius, shadows }) => {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    const delay = Math.min(index * 80, 400);
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 450,
        delay,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 450,
        delay,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim, index]);

  const status = STATUS_CONFIG[feature.status] || STATUS_CONFIG.planned;
  const showProgress = feature.status === 'development' && typeof feature.progress === 'number';

  return (
    <Animated.View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderRadius: borderRadius.xl || 16,
          borderWidth: 1,
          borderColor: colors.border,
          padding: spacing.lg || 16,
          marginBottom: spacing.md || 12,
          opacity: fadeAnim,
          transform: [{ translateY: slideAnim }],
        },
      ]}
    >
      {/* Top row: Icon + Title + Category */}
      <View style={styles.cardHeader}>
        <View
          style={[
            styles.featureIcon,
            {
              backgroundColor: `${status.color}15`,
              borderRadius: borderRadius.md || 12,
            },
          ]}
        >
          <Ionicons name={feature.icon || 'rocket-outline'} size={22} color={status.color} />
        </View>

        <View style={{ flex: 1, marginLeft: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text
              style={{
                fontFamily: typography.bodySemiBold.fontFamily,
                fontSize: fontSize.base || 15,
                color: colors.textPrimary,
                flex: 1,
              }}
              numberOfLines={1}
            >
              {feature.title}
            </Text>
            {feature.category && (
              <View style={[styles.categoryTag, { backgroundColor: colors.surfaceElevated || colors.background, borderColor: colors.border }]}>
                <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: 10, color: colors.textMuted }}>
                  {feature.category}
                </Text>
              </View>
            )}
          </View>

          <Text
            style={{
              fontFamily: typography.bodySmall.fontFamily,
              fontSize: fontSize.xs || 13,
              color: colors.textSecondary,
              marginTop: 3,
              lineHeight: 18,
            }}
          >
            {feature.description}
          </Text>
        </View>
      </View>

      {/* Footer row: Status badge + ETA */}
      <View style={styles.cardFooter}>
        <View
          style={[
            styles.statusBadge,
            {
              backgroundColor: `${status.color}15`,
              borderColor: `${status.color}30`,
              borderRadius: borderRadius.full || 20,
            },
          ]}
        >
          <Text style={{ fontSize: 10, marginRight: 4 }}>{status.emoji}</Text>
          <Text
            style={{
              fontFamily: typography.captionMedium.fontFamily,
              fontSize: fontSize.xs - 1,
              color: status.color,
            }}
          >
            {status.label}
          </Text>
        </View>

        {feature.estimatedRelease && (
          <View style={styles.etaContainer}>
            <Ionicons name="calendar-outline" size={12} color={colors.textMuted} style={{ marginRight: 4 }} />
            <Text
              style={{
                fontFamily: typography.caption.fontFamily,
                fontSize: fontSize.xs,
                color: colors.textMuted,
              }}
            >
              {feature.estimatedRelease}
            </Text>
          </View>
        )}
      </View>

      {/* Progress Bar (Displayed ONLY for In Development status) */}
      {showProgress && (
        <ProgressBar
          progress={feature.progress}
          color={status.color}
          colors={colors}
          spacing={spacing}
          fontSize={fontSize}
          typography={typography}
          borderRadius={borderRadius}
          index={index}
        />
      )}
    </Animated.View>
  );
};

// ── Animated Progress Bar ──
const ProgressBar = ({ progress, color, colors, spacing, fontSize, typography, borderRadius, index }) => {
  const widthAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(widthAnim, {
      toValue: Math.min(100, Math.max(0, progress)),
      duration: 700,
      delay: Math.min(index * 80 + 300, 600),
      useNativeDriver: false,
    }).start();
  }, [widthAnim, progress, index]);

  const animatedWidth = widthAnim.interpolate({
    inputRange: [0, 100],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={{ marginTop: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 }}>
        <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs - 1, color: colors.textMuted }}>
          Development Progress
        </Text>
        <Text style={{ fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs - 1, color, fontWeight: '700' }}>
          {progress}%
        </Text>
      </View>
      <View style={[styles.progressTrack, { backgroundColor: `${color}15`, borderRadius: borderRadius.full || 10 }]}>
        <Animated.View
          style={[
            styles.progressFill,
            {
              backgroundColor: color,
              borderRadius: borderRadius.full || 10,
              width: animatedWidth,
            },
          ]}
        />
      </View>
    </View>
  );
};

const UpcomingFeaturesScreen = ({ navigation }) => {
  const { colors, spacing, typography, fontSize, borderRadius } = useTheme();
  const insets = useSafeAreaInsets();

  const [features, setFeatures] = useState([]);
  const [latestRelease, setLatestRelease] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch roadmap features & latest release notes from backend
  const loadData = useCallback(async () => {
    try {
      const [featRes, verRes] = await Promise.all([
        upcomingFeatureService.getAll(),
        api.get('/app/version'),
      ]);

      if (featRes.data && Array.isArray(featRes.data)) {
        setFeatures(featRes.data);
      }
      if (verRes.data) {
        setLatestRelease(verRes.data);
      }
    } catch (error) {
      console.warn('Failed to fetch dynamic roadmap data:', error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, [loadData]);

  // Group features dynamically by status
  const devFeatures = features.filter((f) => f.status === 'development');
  const testingFeatures = features.filter((f) => f.status === 'testing');
  const plannedFeatures = features.filter((f) => f.status === 'planned');
  const releasedFeatures = features.filter((f) => f.status === 'released');

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {/* Top Header */}
      <View style={[styles.header, { paddingTop: insets.top + spacing.base, borderBottomColor: colors.border }]}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </Pressable>
        <View style={{ flex: 1, marginLeft: 8 }}>
          <Text style={[styles.headerTitle, { fontFamily: typography.h3.fontFamily, fontSize: fontSize.lg, color: colors.textPrimary }]}>
            Upcoming Features & Roadmap
          </Text>
          <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted }}>
            Explore features actively in development & latest releases
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: spacing.xl, paddingBottom: insets.bottom + spacing['5xl'] }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
            colors={[colors.accent]}
          />
        }
      >
        {/* 1. IN DEVELOPMENT SECTION */}
        {devFeatures.length > 0 && (
          <View style={{ marginTop: spacing.lg }}>
            <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: '#10B981' }]}>
              🔥 IN DEVELOPMENT
            </Text>
            {devFeatures.map((item, idx) => (
              <FeatureCard key={item._id || item.id || idx} feature={item} index={idx} colors={colors} spacing={spacing} typography={typography} fontSize={fontSize} borderRadius={borderRadius} />
            ))}
          </View>
        )}

        {/* 2. BETA TESTING SECTION */}
        {testingFeatures.length > 0 && (
          <View style={{ marginTop: spacing.lg }}>
            <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: '#F59E0B' }]}>
              🧪 BETA TESTING
            </Text>
            {testingFeatures.map((item, idx) => (
              <FeatureCard key={item._id || item.id || idx} feature={item} index={idx} colors={colors} spacing={spacing} typography={typography} fontSize={fontSize} borderRadius={borderRadius} />
            ))}
          </View>
        )}

        {/* 3. PLANNED ROADMAP SECTION */}
        {plannedFeatures.length > 0 && (
          <View style={{ marginTop: spacing.lg }}>
            <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: '#8B5CF6' }]}>
              💡 PLANNED FEATURES
            </Text>
            {plannedFeatures.map((item, idx) => (
              <FeatureCard key={item._id || item.id || idx} feature={item} index={idx} colors={colors} spacing={spacing} typography={typography} fontSize={fontSize} borderRadius={borderRadius} />
            ))}
          </View>
        )}

        {/* 4. RECENTLY ADDED FEATURES & LATEST RELEASE SECTION */}
        <View style={{ marginTop: spacing.lg }}>
          <Text style={[styles.sectionHeader, { fontFamily: typography.captionMedium.fontFamily, fontSize: fontSize.xs, color: colors.accent }]}>
            ✅ RECENTLY ADDED FEATURES & LATEST RELEASE
          </Text>

          {/* Latest App Release Card */}
          {latestRelease && (
            <View style={[styles.releaseCard, { backgroundColor: colors.surface, borderColor: colors.accent, borderRadius: borderRadius.xl || 16 }]}>
              <View style={styles.releaseHeaderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontFamily: typography.h3.fontFamily, fontSize: fontSize.md, color: colors.textPrimary }}>
                    {latestRelease.releaseTitle || `Fyno v${latestRelease.version}`}
                  </Text>
                  <Text style={{ fontFamily: typography.caption.fontFamily, fontSize: fontSize.xs, color: colors.textMuted, marginTop: 2 }}>
                    Version {latestRelease.version} • Released {latestRelease.releaseDate ? new Date(latestRelease.releaseDate).toLocaleDateString() : 'Recent'}
                  </Text>
                </View>
                <View style={[styles.versionPill, { backgroundColor: `${colors.accent}20`, borderColor: colors.accent }]}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs - 1, color: colors.accent }}>
                    v{latestRelease.version}
                  </Text>
                </View>
              </View>

              {/* Newly Added Features list */}
              {latestRelease.newFeatures && latestRelease.newFeatures.length > 0 && (
                <View style={{ marginTop: 12 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: '#10B981', marginBottom: 4 }}>
                    🚀 Newly Added Features
                  </Text>
                  {latestRelease.newFeatures.map((nf, i) => (
                    <Text key={i} style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginLeft: 6, lineHeight: 18 }}>
                      • {nf}
                    </Text>
                  ))}
                </View>
              )}

              {/* Improvements list */}
              {latestRelease.improvements && latestRelease.improvements.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: '#3B82F6', marginBottom: 4 }}>
                    ⚡ Improvements
                  </Text>
                  {latestRelease.improvements.map((imp, i) => (
                    <Text key={i} style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginLeft: 6, lineHeight: 18 }}>
                      • {imp}
                    </Text>
                  ))}
                </View>
              )}

              {/* Bug Fixes list */}
              {latestRelease.bugFixes && latestRelease.bugFixes.length > 0 && (
                <View style={{ marginTop: 10 }}>
                  <Text style={{ fontFamily: typography.bodySemiBold.fontFamily, fontSize: fontSize.xs, color: '#F97316', marginBottom: 4 }}>
                    🐛 Bug Fixes
                  </Text>
                  {latestRelease.bugFixes.map((bf, i) => (
                    <Text key={i} style={{ fontFamily: typography.body.fontFamily, fontSize: fontSize.xs, color: colors.textSecondary, marginLeft: 6, lineHeight: 18 }}>
                      • {bf}
                    </Text>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Released features list */}
          {releasedFeatures.map((item, idx) => (
            <FeatureCard key={item._id || item.id || idx} feature={item} index={idx} colors={colors} spacing={spacing} typography={typography} fontSize={fontSize} borderRadius={borderRadius} />
          ))}
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  headerTitle: { fontWeight: '600' },
  sectionHeader: {
    textTransform: 'uppercase',
    letterSpacing: 1.2,
    marginBottom: 8,
    paddingLeft: 4,
    fontWeight: '700',
  },
  card: {
    overflow: 'hidden',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  featureIcon: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  categoryTag: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  etaContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressTrack: {
    height: 6,
    overflow: 'hidden',
    marginTop: 4,
  },
  progressFill: {
    height: '100%',
  },
  releaseCard: {
    padding: 16,
    borderWidth: 1.5,
    marginBottom: 12,
  },
  releaseHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  versionPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
});

export default UpcomingFeaturesScreen;
