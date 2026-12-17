import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, FontSize } from '../theme/colors';

interface ThreatBadgeProps {
  level: 'high' | 'medium' | 'low';
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Small monochrome tag for lists:
 *  - Scam: solid black
 *  - Suspicious: black outline
 *  - Safe: light outline, grey text
 */
const threatConfig: Record<'high' | 'medium' | 'low', { label: string }> = {
  high: { label: 'Scam' },
  medium: { label: 'Suspicious' },
  low: { label: 'Safe' },
};

export const ThreatBadge: React.FC<ThreatBadgeProps> = ({ level, size = 'md' }) => {
  const config = threatConfig[level] ?? threatConfig.low;
  const fontSize = size === 'sm' ? FontSize.xs : size === 'lg' ? FontSize.sm + 1 : FontSize.xs + 1;

  return (
    <View
      style={[
        styles.tag,
        level === 'high' ? styles.high : level === 'medium' ? styles.medium : styles.low,
        size === 'lg' && styles.tagLg,
      ]}
    >
      <Text
        style={[
          styles.label,
          { fontSize },
          level === 'high' ? styles.labelHigh : level === 'medium' ? styles.labelMedium : styles.labelLow,
        ]}
      >
        {config.label}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  tag: {
    alignSelf: 'flex-start',
    borderRadius: 4,
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  tagLg: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  high: {
    backgroundColor: Colors.accent.primary,
    borderColor: Colors.accent.primary,
  },
  medium: {
    backgroundColor: Colors.bg.card,
    borderColor: Colors.accent.primary,
  },
  low: {
    backgroundColor: Colors.bg.card,
    borderColor: Colors.border,
  },
  label: {
    fontWeight: '600',
  },
  labelHigh: {
    color: Colors.text.inverse,
  },
  labelMedium: {
    color: Colors.text.primary,
  },
  labelLow: {
    color: Colors.text.secondary,
  },
});
