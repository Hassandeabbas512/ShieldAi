import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: string;
  color?: string;
  bgColor?: string;
}

/**
 * Pastel stat tile. Same props as before; `bgColor` now fills the whole
 * tile and `icon` sits in a small white circle.
 */
export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon,
  color = Colors.accent.primary,
  bgColor = Colors.accent.primaryMuted,
}) => {
  return (
    <View style={[styles.container, { backgroundColor: bgColor }]}>
      <View style={styles.iconContainer}>
        <Text style={[styles.icon, { color }]}>{icon}</Text>
      </View>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.title}>{title}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md - 2,
  },
  iconContainer: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm + 4,
  },
  icon: {
    fontSize: 16,
  },
  value: {
    fontSize: FontSize.xl,
    fontWeight: '800',
    color: Colors.text.primary,
    marginBottom: 2,
  },
  title: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
});
