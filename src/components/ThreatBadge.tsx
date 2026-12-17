import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, FontSize } from '../theme/colors';

interface ThreatBadgeProps {
  level: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md' | 'lg';
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Risk label: a simple line icon and plain text in the risk colour. */
const threatConfig: Record<'high' | 'medium' | 'low', { label: string; color: string; icon: IconName }> = {
  high: { label: 'High risk', color: Colors.danger, icon: 'alert-circle-outline' },
  medium: { label: 'Medium risk', color: Colors.warning, icon: 'help-circle-outline' },
  low: { label: 'Low risk', color: Colors.success, icon: 'checkmark-circle-outline' },
};

export const ThreatBadge: React.FC<ThreatBadgeProps> = ({ level, size = 'md' }) => {
  const config = threatConfig[level] ?? threatConfig.low;
  const fontSize = size === 'sm' ? FontSize.xs + 1 : size === 'lg' ? FontSize.md + 1 : FontSize.sm;
  const iconSize = size === 'sm' ? 14 : size === 'lg' ? 20 : 16;

  return (
    <View style={styles.row}>
      <Ionicons name={config.icon} size={iconSize} color={config.color} />
      <Text style={[styles.label, { color: config.color, fontSize }]}>{config.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
  },
  label: {
    fontWeight: '600',
  },
});
