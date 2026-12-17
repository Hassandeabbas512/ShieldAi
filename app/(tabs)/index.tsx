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
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../../src/theme/colors';
import { HistoryItem } from '../../src/components/HistoryItem';
import { dashboardStats, recentActivity } from '../../src/mocks/dashboardStats';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Quick actions open the Scanner with the matching input tab selected.
 * `tab` uses the Scanner's existing keys: text | screenshot | audio | url.
 */
const quickActions: { tab: string; title: string; icon: IconName; bg: string; dark?: boolean }[] = [
  { tab: 'text', title: 'Scan a text\nmessage', icon: 'chatbubble-ellipses-outline', bg: Colors.pastel.lavenderDeep },
  { tab: 'url', title: 'Check a\nsuspicious link', icon: 'link-outline', bg: Colors.pastel.peach },
  { tab: 'screenshot', title: 'Upload a\nscreenshot', icon: 'image-outline', bg: Colors.pastel.yellow },
  { tab: 'audio', title: 'Check a call\nrecording', icon: 'call-outline', bg: Colors.pastel.mint },
];

export default function HomeScreen() {
  const router = useRouter();

  const openScanner = (tab?: string) => {
    if (tab) {
      router.push({ pathname: '/(tabs)/analyze', params: { tab, t: String(Date.now()) } });
    } else {
      router.push('/(tabs)/analyze');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <View style={styles.avatar}>
              <Ionicons name="shield-checkmark" size={20} color={Colors.text.inverse} />
            </View>
            <View>
              <Text style={styles.greeting}>Welcome back</Text>
              <Text style={styles.name}>Analyst</Text>
            </View>
          </View>
          <TouchableOpacity
            style={styles.roundBtn}
            onPress={() => router.push('/settings')}
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={20} color={Colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Search-style entry to the scanner */}
        <TouchableOpacity style={styles.searchBar} activeOpacity={0.8} onPress={() => openScanner()}>
          <Ionicons name="search-outline" size={17} color={Colors.text.muted} />
          <Text style={styles.searchText}>Paste a message, link or screenshot…</Text>
          <Ionicons name="arrow-up-outline" size={17} color={Colors.text.primary} style={styles.searchArrow} />
        </TouchableOpacity>

        {/* Protection summary (same stats as before) */}
        <View style={styles.protectCard}>
          <Text style={styles.protectTitle}>You're staying protected</Text>
          <Text style={styles.protectSub}>ShieldAI scanner is ready</Text>
          <View style={styles.statPills}>
            <View style={styles.statPill}>
              <Ionicons name="analytics-outline" size={13} color={Colors.text.secondary} />
              <Text style={styles.statPillText}>{dashboardStats.totalAnalyses} scans</Text>
            </View>
            <View style={styles.statPill}>
              <Ionicons name="warning-outline" size={13} color={Colors.danger} />
              <Text style={styles.statPillText}>{dashboardStats.highRisk} high risk</Text>
            </View>
            <View style={styles.statPill}>
              <Ionicons name="checkmark-circle" size={13} color={Colors.success} />
              <Text style={styles.statPillText}>{dashboardStats.safePercentage}% safe</Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity onPress={() => openScanner()}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.actionsGrid}>
          {quickActions.map((a) => (
            <TouchableOpacity
              key={a.tab}
              style={[styles.actionTile, { backgroundColor: a.bg }]}
              activeOpacity={0.85}
              onPress={() => openScanner(a.tab)}
            >
              <Text style={styles.actionTitle}>{a.title}</Text>
              <View style={styles.actionBottom}>
                <View style={styles.actionIcon}>
                  <Ionicons name={a.icon} size={22} color={Colors.text.primary} />
                </View>
                <View style={styles.actionArrow}>
                  <Ionicons name="arrow-forward" size={15} color={Colors.text.primary} style={styles.arrowTilt} />
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Activity */}
        <View style={styles.activityCard}>
          <View style={styles.sectionHeaderInCard}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
              <Text style={styles.seeAll}>See all</Text>
            </TouchableOpacity>
          </View>
          {recentActivity.map((item, i) => (
            <View key={item.id}>
              {i > 0 && <View style={styles.divider} />}
              <HistoryItem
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
            </View>
          ))}
        </View>

        {/* Security Tip */}
        <View style={styles.tipCard}>
          <View style={styles.tipIcon}>
            <Ionicons name="bulb-outline" size={18} color={Colors.accent.secondary} />
          </View>
          <View style={styles.tipContent}>
            <Text style={styles.tipTitle}>Security tip</Text>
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
    padding: Spacing.md + 4,
    paddingBottom: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    marginTop: Spacing.xs,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  name: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  roundBtn: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm + 6,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  searchText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text.muted,
  },
  searchArrow: {
    transform: [{ rotate: '45deg' }],
  },
  protectCard: {
    backgroundColor: Colors.pastel.peach,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md + 2,
    marginBottom: Spacing.lg,
  },
  protectTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  protectSub: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  statPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 6,
  },
  statPillText: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm + 4,
  },
  sectionHeaderInCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm + 4,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  seeAll: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    fontWeight: '600',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: Spacing.sm + 4,
    marginBottom: Spacing.lg,
  },
  actionTile: {
    width: '48.3%',
    borderRadius: BorderRadius.lg,
    padding: Spacing.md - 2,
    minHeight: 128,
    justifyContent: 'space-between',
  },
  actionTitle: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.text.primary,
    lineHeight: 18,
  },
  actionBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: Spacing.md,
  },
  actionIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionArrow: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowTilt: {
    transform: [{ rotate: '-45deg' }],
  },
  activityCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xs,
    marginBottom: Spacing.md,
    ...Shadow.card,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm + 4,
  },
  tipCard: {
    flexDirection: 'row',
    backgroundColor: Colors.pastel.lavender,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.sm + 4,
  },
  tipIcon: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipContent: {
    flex: 1,
  },
  tipTitle: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: 4,
  },
  tipText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 19,
  },
});
