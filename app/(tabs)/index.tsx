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
 * Each option opens the Scanner with the matching input tab selected.
 * `tab` uses the Scanner's existing keys: text | screenshot | audio | url.
 */
const checkOptions: { tab: string; title: string; sub: string; icon: IconName }[] = [
  { tab: 'text', title: 'Message', sub: 'SMS, email or chat text', icon: 'chatbubble-ellipses-outline' },
  { tab: 'url', title: 'Link', sub: 'A website address', icon: 'link-outline' },
  { tab: 'screenshot', title: 'Screenshot', sub: 'An image of a message', icon: 'image-outline' },
  { tab: 'audio', title: 'Call recording', sub: 'Record a call or voice note', icon: 'call-outline' },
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
          <View style={styles.brand}>
            <View style={styles.brandMark}>
              <Ionicons name="shield-checkmark" size={16} color={Colors.text.inverse} />
            </View>
            <Text style={styles.brandName}>ShieldAI</Text>
          </View>
          <TouchableOpacity
            style={styles.iconBtn}
            onPress={() => router.push('/settings')}
            accessibilityLabel="Settings"
          >
            <Ionicons name="settings-outline" size={20} color={Colors.text.primary} />
          </TouchableOpacity>
        </View>

        {/* Main action */}
        <View style={styles.mainCard}>
          <Text style={styles.mainTitle}>Check something suspicious</Text>
          <Text style={styles.mainSub}>
            Paste a message or link, or upload a screenshot or call recording. ShieldAI will tell
            you if it looks like a scam.
          </Text>
          <TouchableOpacity style={styles.mainBtn} activeOpacity={0.85} onPress={() => openScanner()}>
            <Text style={styles.mainBtnText}>Start a check</Text>
          </TouchableOpacity>
        </View>

        {/* Summary (same stats as before) */}
        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{dashboardStats.totalAnalyses}</Text>
            <Text style={styles.statLabel}>Checks</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: Colors.danger }]}>{dashboardStats.highRisk}</Text>
            <Text style={styles.statLabel}>High risk</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: Colors.success }]}>{dashboardStats.safePercentage}%</Text>
            <Text style={styles.statLabel}>Safe</Text>
          </View>
        </View>

        {/* What to check */}
        <Text style={styles.sectionTitle}>What do you want to check?</Text>
        <View style={styles.listCard}>
          {checkOptions.map((o, i) => (
            <View key={o.tab}>
              {i > 0 && <View style={styles.divider} />}
              <TouchableOpacity style={styles.optionRow} activeOpacity={0.7} onPress={() => openScanner(o.tab)}>
                <View style={styles.optionIcon}>
                  <Ionicons name={o.icon} size={18} color={Colors.text.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.optionTitle}>{o.title}</Text>
                  <Text style={styles.optionSub}>{o.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={Colors.text.muted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Recent Activity */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitleInline}>Recent checks</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/history')}>
            <Text style={styles.seeAll}>See all</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.listCard}>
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
          <Text style={styles.tipTitle}>Tip</Text>
          <Text style={styles.tipText}>
            Check the sender's address before you click a link. Banks and other real
            organisations never ask for your password, PIN or OTP by message or phone.
          </Text>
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
    padding: Spacing.md,
    paddingBottom: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.md,
    marginTop: Spacing.xs,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  brandMark: {
    width: 30,
    height: 30,
    borderRadius: 8,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md + 2,
    marginBottom: Spacing.md,
    ...Shadow.card,
  },
  mainTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  mainSub: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 19,
    marginTop: 6,
    marginBottom: Spacing.md,
  },
  mainBtn: {
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: 13,
    alignItems: 'center',
  },
  mainBtnText: {
    color: Colors.text.inverse,
    fontSize: FontSize.md,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md - 2,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statValue: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: Spacing.sm,
  },
  sectionTitleInline: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  seeAll: {
    fontSize: FontSize.sm,
    color: Colors.accent.secondary,
    fontWeight: '600',
  },
  listCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.xs,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
    paddingVertical: Spacing.sm + 4,
    paddingHorizontal: Spacing.sm + 4,
  },
  optionIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  optionSub: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 1,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm + 4,
  },
  tipCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    borderLeftWidth: 3,
    borderLeftColor: Colors.accent.secondary,
    ...Shadow.card,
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
