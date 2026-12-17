import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../../src/theme/colors';
import { HistoryItem } from '../../src/components/HistoryItem';
import { loadHistory, type HistoryEntry } from '../../src/services/historyStore';

type FilterKey = 'all' | 'high' | 'medium' | 'low';

const filters: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'high', label: 'High risk' },
  { key: 'medium', label: 'Medium' },
  { key: 'low', label: 'Safe' },
];

export default function HistoryScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');
  const [historyData, setHistoryData] = useState<HistoryEntry[]>([]);

  // Reload the saved checks each time this tab is opened
  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadHistory().then((list) => {
        if (active) setHistoryData([...list]);
      });
      return () => {
        active = false;
      };
    }, []),
  );

  const filteredData = useMemo(() => {
    if (activeFilter === 'all') return historyData;
    return historyData.filter((item) => item.threatLevel === activeFilter);
  }, [activeFilter, historyData]);

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Ionicons name="time-outline" size={28} color={Colors.text.muted} style={{ marginBottom: Spacing.sm }} />
      <Text style={styles.emptyTitle}>{activeFilter === 'all' ? 'No checks yet' : 'Nothing here'}</Text>
      <Text style={styles.emptySubtitle}>
        {activeFilter === 'all'
          ? 'Checks you run will be saved here on this phone.'
          : 'None of your checks match this filter.'}
      </Text>
      {activeFilter !== 'all' && (
        <TouchableOpacity
          style={styles.clearFilterBtn}
          onPress={() => setActiveFilter('all')}
        >
          <Text style={styles.clearFilterText}>Show all</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>History</Text>
        <Text style={styles.subtitle}>Your previous checks</Text>
      </View>

      {/* Filter Row */}
      <View style={styles.filterRow}>
        {filters.map((filter) => {
          const on = activeFilter === filter.key;
          return (
            <TouchableOpacity
              key={filter.key}
              style={[styles.filterChip, on && styles.filterChipActive]}
              onPress={() => setActiveFilter(filter.key)}
              activeOpacity={0.7}
            >
              <Text style={[styles.filterLabel, on && styles.filterLabelActive]}>
                {filter.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Results Count */}
      <Text style={styles.resultCount}>
        {filteredData.length} {filteredData.length === 1 ? 'check' : 'checks'}
      </Text>

      {/* History List */}
      <View style={styles.listCard}>
        <FlatList
          data={filteredData}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <HistoryItem
              date={item.timestamp}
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
          )}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          ListEmptyComponent={renderEmptyState}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  header: {
    paddingHorizontal: Spacing.md + 4,
    paddingTop: Spacing.md,
  },
  title: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  subtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  // Stats
  statsBar: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginHorizontal: Spacing.md + 4,
    marginTop: Spacing.md,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    ...Shadow.card,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.sm + 4,
  },
  statValue: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  statLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    marginTop: 2,
    fontWeight: '600',
  },
  // Filter Row
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.md + 4,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md - 2,
    paddingVertical: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.card,
  },
  filterChipActive: {
    backgroundColor: Colors.accent.primary,
  },
  filterDot: {
    width: 7,
    height: 7,
    borderRadius: BorderRadius.full,
  },
  filterLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  filterLabelActive: {
    color: Colors.text.inverse,
  },
  // Result Count
  resultCount: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    paddingHorizontal: Spacing.md + 4,
    marginBottom: Spacing.sm,
  },
  // List
  listCard: {
    flex: 1,
    marginHorizontal: Spacing.md + 4,
    marginBottom: Spacing.sm,
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    overflow: 'hidden',
    ...Shadow.card,
  },
  listContent: {
    padding: Spacing.xs,
    paddingBottom: Spacing.md,
  },
  separator: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.sm + 4,
  },
  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.secondaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  clearFilterBtn: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
  },
  clearFilterText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text.inverse,
  },
});
