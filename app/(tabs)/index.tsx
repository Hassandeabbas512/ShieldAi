import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/theme/colors';
import { StatCard } from '../../src/components/StatCard';
import { HistoryItem } from '../../src/components/HistoryItem';
import { dashboardStats, recentActivity } from '../../src/mocks/dashboardStats';

export default function HomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>Analyst 🛡️</Text>
          </View>
          <TouchableOpacity
            style={styles.settingsBtn}
            onPress={() => router.push('/settings')}
          >
            <Text style={styles.settingsIcon}>⚙️</Text>
          </TouchableOpacity>
        </View>

        {/* Stats Row */}
        <View style={styles.statsRow}>
          <StatCard
            title="Analyses"
            value={dashboardStats.totalAnalyses}
            icon="📊"
            color={Colors.accent.primary}
            bgColor={Colors.accent.primaryMuted}
          />
          <View style={{ width: Spacing.sm }} />
          <StatCard
            title="High Risk"
            value={dashboardStats.highRisk}
            icon="⚠️"
            color={Colors.danger}
            bgColor={Colors.dangerMuted}
          />
          <View style={{ width: Spacing.sm }} />
          <StatCard
            title="Safe"
            value={`${dashboardStats.safePercentage}%`}
            icon="✅"
            color={Colors.success}
            bgColor={Colors.successMuted}
          />
        </View>

        {/* Quick Scan CTA */}
        <TouchableOpacity
          style={styles.ctaButton}
          activeOpacity={0.8}
          onPress={() => router.push('/(tabs)/analyze')}
        >
          <View style={styles.ctaContent}>
            <View>
              <Text style={styles.ctaTitle}>Quick Scan</Text>
              <Text style={styles.ctaSubtitle}>
                Analyze suspicious content instantly
              </Text>
            </View>
            <View style={styles.ctaArrow}>
              <Text style={styles.ctaArrowText}>→</Text>
            </View>
          </View>
        </TouchableOpacity>

        {/* Recent Activity */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
            <Text style={styles.seeAll}>See All</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.activityList}>
          {recentActivity.map((item) => (
            <HistoryItem
              key={item.id}
              date={item.date}
              inputType={item.inputType}
              threatLevel={item.threatLevel}
              summary={item.summary}
              onPress={() =>
                router.push({
                  pathname: '/result',
                  params: { id: item.id },
                })
              }
            />
          ))}
        </View>

        {/* Security Tip */}
        <View style={styles.tipCard}>
          <Text style={styles.tipEmoji}>💡</Text>
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Security Tip</Text>
            <Text style={styles.tipText}>
              Always verify the sender's email address before clicking any links.
              Legitimate organizations never ask for passwords via email.
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.lg,
    marginTop: Spacing.sm,
  },
  greeting: {
    fontSize: FontSize.md,
    color: Colors.text.secondary,
  },
  name: {
    fontSize: FontSize.hero,
    fontWeight: '700',
    color: Colors.text.primary,
    marginTop: 2,
  },
  settingsBtn: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingsIcon: {
    fontSize: 20,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: Spacing.lg,
  },
  ctaButton: {
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
  },
  ctaContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  ctaTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
  ctaSubtitle: {
    fontSize: FontSize.sm,
    color: 'rgba(10, 14, 23, 0.7)',
    marginTop: 4,
  },
  ctaArrow: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(10, 14, 23, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaArrowText: {
    fontSize: 22,
    color: Colors.text.inverse,
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  seeAll: {
    fontSize: FontSize.sm,
    color: Colors.accent.primary,
    fontWeight: '600',
  },
  activityList: {
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: Colors.accent.secondaryMuted,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    gap: Spacing.sm + 4,
  },
  tipEmoji: {
    fontSize: 24,
    marginTop: 2,
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.accent.secondary,
    marginBottom: 4,
  },
  tipText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
});
