import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';

interface ThreatBadgeProps {
  level: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md' | 'lg';
}

const threatConfig = {
  high: {
    label: 'HIGH RISK',
    emoji: '🔴',
    color: Colors.danger,
    bgColor: Colors.dangerMuted,
  },
  medium: {
    label: 'MEDIUM RISK',
    emoji: '🟡',
    color: Colors.warning,
    bgColor: Colors.warningMuted,
  },
  low: {
    label: 'LOW RISK',
    emoji: '🟢',
    color: Colors.success,
    bgColor: Colors.successMuted,
  },
};

export const ThreatBadge: React.FC<ThreatBadgeProps> = ({ level, size = 'md' }) => {
  const config = threatConfig[level];
  const fontSize = size === 'sm' ? FontSize.xs : size === 'lg' ? FontSize.md : FontSize.sm;
  const paddingH = size === 'sm' ? Spacing.sm : size === 'lg' ? Spacing.md : Spacing.sm + 4;
  const paddingV = size === 'sm' ? 2 : size === 'lg' ? Spacing.sm : 4;

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.bgColor,
          borderColor: config.color,
          paddingHorizontal: paddingH,
          paddingVertical: paddingV,
        },
      ]}
    >
      <Text style={styles.emoji}>{config.emoji}</Text>
      <Text style={[styles.label, { color: config.color, fontSize }]}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
    gap: 6,
  },
  emoji: {
    fontSize: 12,
  },
  label: {
    fontWeight: '700',
    letterSpacing: 0.8,
  },
});
