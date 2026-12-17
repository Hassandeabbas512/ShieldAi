import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../theme/colors';

interface StatCardProps {
  title: string;
  value: string | number;
  /** Kept for compatibility; not displayed. */
  icon?: string;
  /** Colour of the number. */
  color?: string;
  /** Kept for compatibility; not displayed. */
  bgColor?: string;
}

/** Plain stat tile: a number and a label. */
export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  color = Colors.text.primary,
}) => {
  return (
    <View style={styles.container}>
      <Text style={[styles.value, { color }]}>{value}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md - 2,
    ...Shadow.card,
  },
  value: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    marginBottom: 2,
  },
  title: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
});
