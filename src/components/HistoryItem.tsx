import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';
import { ThreatBadge } from './ThreatBadge';

interface HistoryItemProps {
  date: string;
  inputType: 'text' | 'screenshot' | 'audio' | 'url';
  threatLevel: 'high' | 'medium' | 'low';
  summary: string;
  onPress?: () => void;
}

const inputTypeIcons: Record<string, string> = {
  text: '📝',
  screenshot: '📸',
  audio: '🎤',
  url: '🔗',
};

const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  
  if (diffHours < 1) return 'Just now';
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

export const HistoryItem: React.FC<HistoryItemProps> = ({
  date,
  inputType,
  threatLevel,
  summary,
  onPress,
}) => {
  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.iconContainer}>
        <Text style={styles.icon}>{inputTypeIcons[inputType] || '📄'}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.summary} numberOfLines={1}>
          {summary}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.date}>{formatDate(date)}</Text>
          <Text style={styles.dot}>·</Text>
          <Text style={styles.type}>{inputType.charAt(0).toUpperCase() + inputType.slice(1)}</Text>
        </View>
      </View>
      <ThreatBadge level={threatLevel} size="sm" />
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm + 4,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.bg.elevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 18,
  },
  content: {
    flex: 1,
  },
  summary: {
    fontSize: FontSize.md,
    color: Colors.text.primary,
    fontWeight: '500',
    marginBottom: 4,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  date: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  dot: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  type: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
  },
});
