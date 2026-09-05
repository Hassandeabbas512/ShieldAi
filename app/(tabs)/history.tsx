import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/theme/colors';
import { HistoryItem } from '../../src/components/HistoryItem';
import { historyData } from '../../src/mocks/historyData';
import { ThreatLevel } from '../../src/mocks/analysisResult';

type FilterKey = 'all' | 'high' | 'medium' | 'low';

const filters: { key: FilterKey; label: string; color?: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'high', label: '🔴 High', color: Colors.danger },
  { key: 'medium', label: '🟡 Medium', color: Colors.warning },
  { key: 'low', label: '🟢 Safe', color: Colors.success },
];

export default function HistoryScreen() {
  const router = useRouter();
  const [activeFilter, setActiveFilter] = useState<FilterKey>('all');

  const filteredData = useMemo(() => {
    if (activeFilter === 'all') return historyData;
    return historyData.filter((item) => item.threatLevel === activeFilter);
  }, [activeFilter]);

  const stats = useMemo(() => {
    const high = historyData.filter((i) => i.threatLevel === 'high').length;
    const medium = historyData.filter((i) => i.threatLevel === 'medium').length;
    const low = historyData.filter((i) => i.threatLevel === 'low').length;
    return { total: historyData.length, high, medium, low };
  }, []);

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyIcon}>🔍</Text>
      <Text style={styles.emptyTitle}>No analyses found</Text>
      <Text style={styles.emptySubtitle}>
        {activeFilter === 'all'
          ? 'Start by analyzing suspicious content from the Analyze tab.'
          : `No ${activeFilter} risk analyses in your history.`}
      </Text>
      {activeFilter !== 'all' && (
        <TouchableOpacity
          style={styles.clearFilterBtn}
          onPress={() => setActiveFilter('all')}
        >
          <Text style={styles.clearFilterText}>Show All</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Stats Summary */}
      <View style={styles.statsBar}>
        <View style={styles.statItem}>
          <Text style={styles.statValue}>{stats.total}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.danger }]}>{stats.high}</Text>
          <Text style={styles.statLabel}>High</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.warning }]}>{stats.medium}</Text>
          <Text style={styles.statLabel}>Medium</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statItem}>
          <Text style={[styles.statValue, { color: Colors.success }]}>{stats.low}</Text>
          <Text style={styles.statLabel}>Safe</Text>
        </View>
      </View>

      {/* Filter Row */}
      <View style={styles.filterRow}>
        {filters.map((filter) => (
          <TouchableOpacity
            key={filter.key}
            style={[
              styles.filterChip,
              activeFilter === filter.key && styles.filterChipActive,
              activeFilter === filter.key && filter.color
                ? { borderColor: filter.color, backgroundColor: `${filter.color}15` }
                : null,
            ]}
            onPress={() => setActiveFilter(filter.key)}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterLabel,
                activeFilter === filter.key && styles.filterLabelActive,
                activeFilter === filter.key && filter.color
                  ? { color: filter.color }
                  : null,
              ]}
            >
              {filter.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Results Count */}
      <Text style={styles.resultCount}>
        {filteredData.length} {filteredData.length === 1 ? 'result' : 'results'}
      </Text>

      {/* History List */}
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
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListEmptyComponent={renderEmptyState}
        showsVerticalScrollIndicator={false}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  // Stats Bar
  statsBar: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.card,
    marginHorizontal: Spacing.lg,
    marginTop: Spacing.md,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  statItem: {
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
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  // Filter Row
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  filterChip: {
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    borderColor: Colors.accent.primary,
    backgroundColor: Colors.accent.primaryMuted,
  },
  filterLabel: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.text.muted,
  },
  filterLabelActive: {
    color: Colors.accent.primary,
  },
  // Result Count
  resultCount: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    paddingHorizontal: Spacing.lg,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  // List
  listContent: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  // Empty State
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxl * 2,
    paddingHorizontal: Spacing.xl,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: Spacing.md,
  },
  emptyTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  emptySubtitle: {
    fontSize: FontSize.md,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  clearFilterBtn: {
    marginTop: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primaryMuted,
    borderWidth: 1,
    borderColor: Colors.accent.primary,
  },
  clearFilterText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
    color: Colors.accent.primary,
  },
});
