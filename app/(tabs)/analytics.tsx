/**
 * Analytics view (additive route).
 *
 * Reads the same existing mocks the Dashboard uses (dashboardStats,
 * historyData) and renders aggregate views. No API, state, or handler
 * changes — display-only, with safe fallbacks on every field.
 */

import React, { useMemo } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../../src/theme/colors';
import { StatCard } from '../../src/components/StatCard';
import { dashboardStats, recentActivity } from '../../src/mocks/dashboardStats';
import { historyData } from '../../src/mocks/historyData';

const THREAT_LABELS: Record<string, { label: string; color: string; muted: string }> = {
  high: { label: 'High Risk', color: Colors.danger, muted: Colors.dangerMuted },
  medium: { label: 'Medium', color: Colors.warning, muted: Colors.warningMuted },
  low: { label: 'Safe', color: Colors.success, muted: Colors.successMuted },
};

const CHANNEL_LABELS: Record<string, string> = {
  text: 'Text',
  screenshot: 'Screenshot',
  image: 'Screenshot',
  audio: 'Audio',
  url: 'URL',
};

export default function AnalyticsScreen() {
  const threatCounts = useMemo(() => {
    const counts: Record<string, number> = { high: 0, medium: 0, low: 0 };
    (historyData ?? []).forEach((item) => {
      const level = item?.threatLevel ?? 'low';
      counts[level] = (counts[level] ?? 0) + 1;
    });
    return counts;
  }, []);

  const channelCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    (historyData ?? []).forEach((item) => {
      const type = item?.inputType ?? 'unknown';
      counts[type] = (counts[type] ?? 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => (b[1] ?? 0) - (a[1] ?? 0));
  }, []);

  const totalScans = historyData?.length ?? 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>Threat trends across your scanned communications</Text>

        <View style={styles.statsRow}>
          <StatCard
            title="Total Scans"
            value={dashboardStats?.totalAnalyses ?? totalScans}
            icon="📊"
            color={Colors.accent.primary}
            bgColor={Colors.pastel.lavender}
          />
          <View style={{ width: Spacing.sm }} />
          <StatCard
            title="High Risk"
            value={dashboardStats?.highRisk ?? threatCounts.high ?? 0}
            icon="⚠️"
            color={Colors.danger}
            bgColor={Colors.dangerMuted}
          />
          <View style={{ width: Spacing.sm }} />
          <StatCard
            title="Safe Rate"
            value={`${dashboardStats?.safePercentage ?? 0}%`}
            icon="✅"
            color={Colors.success}
            bgColor={Colors.successMuted}
          />
        </View>

        {/* Threat level distribution */}
        <Text style={styles.sectionTitle}>Threat Level Distribution</Text>
        <View style={styles.card}>
          {Object.entries(threatCounts).map(([level, count]) => {
            const meta = THREAT_LABELS[level] ?? THREAT_LABELS.low;
            const pct = totalScans > 0 ? Math.round(((count ?? 0) / totalScans) * 100) : 0;
            return (
              <View key={level} style={styles.barRow}>
                <Text style={[styles.barLabel, { color: meta.color }]}>{meta.label}</Text>
                <View style={styles.barTrack}>
                  <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: meta.color }]} />
                </View>
                <Text style={styles.barValue}>{count ?? 0}</Text>
              </View>
            );
          })}
        </View>

        {/* Channel mix */}
        <Text style={styles.sectionTitle}>Channel Mix</Text>
        <View style={styles.card}>
          {channelCounts.length === 0 && (
            <Text style={styles.emptyText}>No scans recorded yet.</Text>
          )}
          {channelCounts.map(([type, count]) => (
            <View key={type} style={styles.chipRow}>
              <Text style={styles.chipLabel}>{CHANNEL_LABELS[type] ?? type}</Text>
              <Text style={styles.chipValue}>{count ?? 0} scans</Text>
            </View>
          ))}
        </View>

        {/* Recent activity summary */}
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <View style={styles.card}>
          {(recentActivity ?? []).slice(0, 5).map((item, i) => (
            <View key={item?.id ?? i} style={styles.activityRow}>
              <Text style={styles.activityDot}>•</Text>
              <Text style={styles.activityText} numberOfLines={1}>
                {item?.summary ?? 'Scan'}
              </Text>
              <Text style={styles.activityDate}>{item?.date ?? ''}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  container: { flex: 1 },
  content: { padding: Spacing.md + 4, paddingBottom: Spacing.xl },
  title: { fontSize: FontSize.xxl, fontWeight: '800', color: Colors.text.primary, marginTop: Spacing.sm },
  subtitle: { fontSize: FontSize.sm, color: Colors.text.secondary, marginTop: 2, marginBottom: Spacing.lg },
  statsRow: { flexDirection: 'row', marginBottom: Spacing.lg },
  sectionTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.text.primary, marginBottom: Spacing.sm + 2 },
  card: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm },
  barLabel: { width: 84, fontSize: FontSize.sm, fontWeight: '700' },
  barTrack: { flex: 1, height: 10, borderRadius: BorderRadius.full, backgroundColor: Colors.bg.elevated, overflow: 'hidden' },
  barFill: { height: '100%', borderRadius: BorderRadius.full },
  barValue: { width: 32, textAlign: 'right', fontSize: FontSize.sm, fontWeight: '700', color: Colors.text.primary },
  chipRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.sm + 4, borderBottomWidth: 1, borderBottomColor: Colors.border },
  chipLabel: { fontSize: FontSize.md, color: Colors.text.primary, fontWeight: '600' },
  chipValue: { fontSize: FontSize.xs, color: Colors.text.secondary, fontWeight: '600', backgroundColor: Colors.bg.elevated, paddingHorizontal: Spacing.sm + 2, paddingVertical: 4, borderRadius: BorderRadius.full, overflow: 'hidden' },
  activityRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm + 2 },
  activityDot: { color: Colors.accent.secondary, fontSize: 18 },
  activityText: { flex: 1, fontSize: FontSize.sm, color: Colors.text.primary },
  activityDate: { fontSize: FontSize.xs, color: Colors.text.muted },
  emptyText: { fontSize: FontSize.sm, color: Colors.text.muted, textAlign: 'center', paddingVertical: Spacing.md },
});
