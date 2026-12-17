import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../src/theme/colors';
import { ThreatBadge } from '../src/components/ThreatBadge';
import { AnalysisResult } from '../src/mocks/analysisResult';
import { historyData } from '../src/mocks/historyData';

const threatColors = {
  high: { main: Colors.danger, muted: Colors.dangerMuted },
  medium: { main: Colors.warning, muted: Colors.warningMuted },
  low: { main: Colors.success, muted: Colors.successMuted },
};

// The backend returns inputType as 'text' | 'image' | 'audio' | 'url'.
// The frontend also uses 'screenshot' as a tab key — map both.
const inputTypeLabels: Record<string, string> = {
  text: 'Text Analysis',
  screenshot: 'Image Analysis',
  image: 'Image Analysis',
  audio: 'Audio Analysis',
  url: 'URL Analysis',
};

/**
 * Resolves the result to display.
 *
 * Priority:
 *  1. resultJson param  — fresh analysis from the Analyze screen (real backend data)
 *  2. id param          — history deep-link (still uses local mock history)
 */
function resolveResult(
  resultJson?: string,
  id?: string,
): AnalysisResult | null {
  // Fresh analysis result (JSON-serialised by scanning.tsx)
  if (resultJson) {
    try {
      return JSON.parse(resultJson) as AnalysisResult;
    } catch {
      return null;
    }
  }

  // History deep-link fallback
  if (id) {
    const found = historyData.find((item) => item.id === id);
    if (found) return found;
  }

  return null;
}

export default function ResultScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    resultJson?: string;
    id?: string;
  }>();

  const result = React.useMemo(
    () => resolveResult(params.resultJson, params.id),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Edge-case: result couldn't be resolved (e.g. corrupted param)
  if (!result) {
    return (
      <View style={styles.errorContainer}>
        <View style={styles.errorIcon}>
          <Ionicons name="alert-circle-outline" size={28} color={Colors.danger} />
        </View>
        <Text style={styles.errorTitle}>Result Unavailable</Text>
        <Text style={styles.errorSubtitle}>
          The analysis result could not be loaded.
        </Text>
        <TouchableOpacity
          style={styles.retryButton}
          onPress={() => router.replace('/(tabs)/analyze')}
        >
          <Text style={styles.retryText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const colors = threatColors[result.threatLevel] ?? threatColors.low;

  const handleShare = async () => {
    try {
      await Share.share({
        message: `🛡️ ShieldAI Threat Report\n\nThreat Level: ${result.threatLevel.toUpperCase()}\nAttack Type: ${result.attackType}\nConfidence: ${result.confidenceScore}%\n\n${result.explanation}\n\nRecommendations:\n${result.recommendations.map((r) => `• ${r}`).join('\n')}`,
      });
    } catch {
      Alert.alert('Error', 'Unable to share the report.');
    }
  };

  const handleAnalyzeAnother = () => {
    router.replace('/(tabs)/analyze');
  };

  const confidenceLabel =
    result.confidenceScore >= 80
      ? 'Very High'
      : result.confidenceScore >= 60
        ? 'High'
        : result.confidenceScore >= 40
          ? 'Moderate'
          : 'Low';

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Threat Level Banner */}
      <View style={[styles.threatBanner, { backgroundColor: colors.muted }]}>
        <View style={styles.threatBannerTop}>
          <ThreatBadge level={result.threatLevel} size="lg" />
          <View style={styles.confidenceContainer}>
            <Text style={[styles.confidenceScore, { color: colors.main }]}>
              {result.confidenceScore}%
            </Text>
            <Text style={styles.confidenceLabel}>Confidence ({confidenceLabel})</Text>
          </View>
        </View>
        <Text style={styles.threatSummary}>{result.summary}</Text>
      </View>

      {/* Attack Type & Input Type Row */}
      <View style={styles.metaRow}>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Attack Type</Text>
          <View style={[styles.attackChip, { backgroundColor: colors.muted }]}>
            <Text style={[styles.attackChipText, { color: colors.main }]}>
              {result.attackType}
            </Text>
          </View>
        </View>
        <View style={styles.metaCard}>
          <Text style={styles.metaLabel}>Input Analyzed</Text>
          <Text style={styles.metaValue}>
            {inputTypeLabels[result.inputType] ?? result.inputType}
          </Text>
        </View>
      </View>

      {/* Manipulation Techniques */}
      {result.techniques.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionIcon}>
              <Ionicons name="layers-outline" size={15} color={Colors.text.inverse} />
            </View>
            <Text style={styles.sectionTitle}>Manipulation Techniques Detected</Text>
          </View>
          <View style={styles.techniquesGrid}>
            {result.techniques.map((technique, index) => (
              <View key={index} style={styles.techniqueCard}>
                <View style={styles.techniqueHeader}>
                  <View style={[styles.techniqueDot, { backgroundColor: colors.main }]} />
                  <Text style={styles.techniqueName}>{technique.name}</Text>
                </View>
                <Text style={styles.techniqueDesc}>{technique.description}</Text>
              </View>
            ))}
          </View>
        </View>
      )}

      {/* Detailed Explanation */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons name="search-outline" size={15} color={Colors.text.inverse} />
          </View>
          <Text style={styles.sectionTitle}>Detailed Analysis</Text>
        </View>
        <View style={styles.explanationCard}>
          <Text style={styles.explanationText}>{result.explanation}</Text>
        </View>
      </View>

      {/* Recommendations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionIcon}>
            <Ionicons name="checkmark-circle" size={15} color={Colors.text.inverse} />
          </View>
          <Text style={styles.sectionTitle}>Recommendations</Text>
        </View>
        <View style={styles.recsCard}>
          {result.recommendations.map((rec, index) => (
            <View key={index} style={styles.recItem}>
              <View style={styles.recBullet}>
                <Text style={styles.recBulletText}>{index + 1}</Text>
              </View>
              <Text style={styles.recText}>{rec}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Timestamp */}
      <View style={styles.timestampRow}>
        <Ionicons name="time-outline" size={14} color={Colors.text.muted} />
        <Text style={styles.timestampText}>
          Analyzed on{' '}
          {new Date(result.timestamp).toLocaleDateString('en-US', {
            month: 'long',
            day: 'numeric',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.shareButton}
          onPress={handleShare}
          activeOpacity={0.7}
        >
          <Ionicons name="share-outline" size={18} color={Colors.text.primary} />
          <Text style={styles.shareText}>Share Report</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.analyzeButton}
          onPress={handleAnalyzeAnother}
          activeOpacity={0.8}
        >
          <Ionicons name="scan" size={18} color={Colors.text.inverse} />
          <Text style={styles.analyzeText}>Analyze Another</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  content: {
    padding: Spacing.md + 4,
    paddingBottom: Spacing.xxl + Spacing.lg,
  },
  // Error state
  errorContainer: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  errorIcon: {
    width: 60,
    height: 60,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.dangerMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  errorTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  errorSubtitle: {
    fontSize: FontSize.md,
    color: Colors.text.secondary,
    textAlign: 'center',
    marginBottom: Spacing.lg,
  },
  retryButton: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md - 2,
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.full,
  },
  retryText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
  // Threat Banner
  threatBanner: {
    borderRadius: BorderRadius.xl,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
  },
  threatBannerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.md,
  },
  confidenceContainer: {
    alignItems: 'flex-end',
  },
  confidenceScore: {
    fontSize: FontSize.hero + 4,
    fontWeight: '800',
  },
  confidenceLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  threatSummary: {
    fontSize: FontSize.md,
    color: Colors.text.primary,
    fontWeight: '600',
    lineHeight: 22,
  },
  // Meta Row
  metaRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  metaCard: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    ...Shadow.card,
  },
  metaLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginBottom: Spacing.sm,
  },
  metaValue: {
    fontSize: FontSize.sm,
    color: Colors.text.primary,
    fontWeight: '600',
  },
  attackChip: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 5,
    alignSelf: 'flex-start',
  },
  attackChipText: {
    fontSize: FontSize.sm,
    fontWeight: '700',
  },
  // Sections
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm + 4,
  },
  sectionIcon: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  // Techniques
  techniquesGrid: {
    gap: Spacing.sm,
  },
  techniqueCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  techniqueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs + 2,
  },
  techniqueDot: {
    width: 8,
    height: 8,
    borderRadius: BorderRadius.full,
  },
  techniqueName: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  techniqueDesc: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  // Explanation
  explanationCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
  },
  explanationText: {
    fontSize: FontSize.md - 1,
    color: Colors.text.secondary,
    lineHeight: 23,
  },
  // Recommendations
  recsCard: {
    backgroundColor: Colors.pastel.mint,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  recItem: {
    flexDirection: 'row',
    gap: Spacing.sm + 4,
  },
  recBullet: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.card,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  recBulletText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  recText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text.primary,
    lineHeight: 21,
  },
  // Timestamp
  timestampRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs + 2,
    marginBottom: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  timestampText: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  // Actions
  actions: {
    gap: Spacing.sm + 2,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md - 1,
    gap: Spacing.sm,
  },
  shareText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  analyzeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md - 1,
    gap: Spacing.sm,
  },
  analyzeText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
});
