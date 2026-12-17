import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';
import { ThreatBadge } from './ThreatBadge';

interface HistoryItemProps {
  date: string;
  inputType: 'text' | 'screenshot' | 'audio' | 'url';
  threatLevel: 'high' | 'medium' | 'low';
  summary: string;
  onPress?: () => void;
}

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const inputTypeIcons: Record<string, { icon: IconName; bg: string }> = {
  text: { icon: 'chatbubble-ellipses-outline', bg: Colors.pastel.lavender },
  screenshot: { icon: 'image-outline', bg: Colors.pastel.mint },
  audio: { icon: 'call-outline', bg: Colors.pastel.yellow },
  url: { icon: 'link-outline', bg: Colors.pastel.peach },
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
  const typeMeta = inputTypeIcons[inputType] ?? { icon: 'document-text-outline' as IconName, bg: Colors.bg.elevated };

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={[styles.iconContainer, { backgroundColor: typeMeta.bg }]}>
        <Ionicons name={typeMeta.icon} size={18} color={Colors.text.primary} />
      </View>
      <View style={styles.content}>
        <Text style={styles.summary} numberOfLines={1}>
          {summary}
        </Text>
        <View style={styles.meta}>
          <Text style={styles.type}>{inputType.charAt(0).toUpperCase() + inputType.slice(1)}</Text>
          <Text style={styles.dot}>•</Text>
          <Text style={styles.date}>{formatDate(date)}</Text>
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
    paddingVertical: Spacing.sm + 4,
    paddingHorizontal: Spacing.sm + 4,
    gap: Spacing.sm + 4,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  summary: {
    fontSize: FontSize.sm + 1,
    color: Colors.text.primary,
    fontWeight: '600',
    marginBottom: 3,
  },
  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
