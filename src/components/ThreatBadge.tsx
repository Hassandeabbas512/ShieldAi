import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';

interface ThreatBadgeProps {
  level: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md' | 'lg';
}

const threatConfig = {
  high: {
    label: 'High risk',
    color: Colors.danger,
    bgColor: Colors.dangerMuted,
  },
  medium: {
    label: 'Medium risk',
    color: Colors.warning,
    bgColor: Colors.warningMuted,
  },
  low: {
    label: 'Low risk',
    color: Colors.success,
    bgColor: Colors.successMuted,
  },
};

export const ThreatBadge: React.FC<ThreatBadgeProps> = ({ level, size = 'md' }) => {
  const config = threatConfig[level] ?? threatConfig.low;
  const fontSize = size === 'sm' ? FontSize.xs : size === 'lg' ? FontSize.md : FontSize.sm;
  const paddingH = size === 'sm' ? Spacing.sm + 2 : size === 'lg' ? Spacing.md : Spacing.sm + 4;
  const paddingV = size === 'sm' ? 4 : size === 'lg' ? Spacing.sm : 5;
  const dot = size === 'lg' ? 8 : 6;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bgColor,
          paddingHorizontal: paddingH,
          paddingVertical: paddingV,
        },
      ]}
    >
      <View style={[styles.dot, { width: dot, height: dot, backgroundColor: config.color }]} />
      <Text style={[styles.label, { color: config.color, fontSize }]}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    alignSelf: 'flex-start',
    gap: 6,
  },
  dot: {
    borderRadius: BorderRadius.full,
  },
  label: {
    fontWeight: '700',
  },
});
