/**
 * Analytics: a plain summary of the checks saved on this phone.
 * Uses only real data from the on-device history (no sample numbers).
 */
import React, { useCallback, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity } from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../../src/theme/colors';
import { ThreatBadge } from '../../src/components/ThreatBadge';
import { loadHistory, type HistoryEntry } from '../../src/services/historyStore';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const CHANNELS: { key: string; label: string; icon: IconName }[] = [
  { key: 'text', label: 'Messages', icon: 'chatbubble-ellipses-outline' },
  { key: 'screenshot', label: 'Screenshots', icon: 'image-outline' },
  { key: 'audio', label: 'Call recordings', icon: 'call-outline' },
];

export default function AnalyticsScreen() {
  const router = useRouter();
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadHistory().then((list) => {
        if (active) setHistory([...list]);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const countFor = (key: string) => history.filter((h) => h.inputType === key).length;
  const total = history.length;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView style={styles.container} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.title}>Analytics</Text>
        <Text style={styles.subtitle}>
          {total === 0
            ? 'Nothing to show yet. Run a check and it will be counted here.'
            : `You have run ${total} ${total === 1 ? 'check' : 'checks'} on this phone.`}
        </Text>

        <Text style={styles.sectionTitle}>Checks by type</Text>
        <View style={styles.card}>
          {CHANNELS.map((c, i) => (
            <View key={c.key}>
              {i > 0 && <View style={styles.divider} />}
              <View style={styles.row}>
                <View style={styles.rowIcon}>
                  <Ionicons name={c.icon} size={18} color={Colors.text.primary} />
                </View>
                <Text style={styles.rowLabel}>{c.label}</Text>
                <Text style={styles.rowValue}>{countFor(c.key)}</Text>
              </View>
            </View>
          ))}
        </View>

        <Text style={styles.sectionTitle}>Recent checks</Text>
        <View style={styles.card}>
          {history.length === 0 && <Text style={styles.emptyText}>No checks yet.</Text>}
          {history.slice(0, 5).map((item, i) => (
            <View key={item.id}>
              {i > 0 && <View style={styles.divider} />}
              <TouchableOpacity
                style={styles.recentRow}
                activeOpacity={0.7}
                onPress={() => router.push({ pathname: '/result', params: { id: item.id } })}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.recentText} numberOfLines={1}>{item.summary || item.attackType}</Text>
                  <Text style={styles.recentDate}>
                    {item.timestamp
                      ? new Date(item.timestamp).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      : ''}
                  </Text>
                </View>
                <ThreatBadge level={item.threatLevel} size="sm" />
              </TouchableOpacity>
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
  content: { padding: Spacing.md, paddingBottom: Spacing.xl },
  title: { fontSize: FontSize.xl, fontWeight: '700', color: Colors.text.primary, marginTop: Spacing.sm },
  subtitle: { fontSize: FontSize.sm, color: Colors.text.secondary, marginTop: 4, marginBottom: Spacing.lg, lineHeight: 19 },
  sectionTitle: { fontSize: FontSize.md, fontWeight: '700', color: Colors.text.primary, marginBottom: Spacing.sm },
  card: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    paddingHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
    ...Shadow.card,
  },
  divider: { height: 1, backgroundColor: Colors.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm + 4, paddingVertical: Spacing.sm + 4 },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: { flex: 1, fontSize: FontSize.md, color: Colors.text.primary },
  rowValue: { fontSize: FontSize.md, fontWeight: '600', color: Colors.text.primary },
  recentRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingVertical: Spacing.sm + 4 },
  recentText: { fontSize: FontSize.sm, color: Colors.text.primary, fontWeight: '500' },
  recentDate: { fontSize: FontSize.xs, color: Colors.text.muted, marginTop: 2 },
  emptyText: { fontSize: FontSize.sm, color: Colors.text.muted, paddingVertical: Spacing.md },
});
