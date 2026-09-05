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
import { Colors, Spacing, FontSize, BorderRadius } from '../src/theme/colors';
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
  text: '📝 Text Analysis',
  screenshot: '📸 Image Analysis',
  image: '📸 Image Analysis',
  audio: '🎤 Audio Analysis',
  url: '🔗 URL Analysis',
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
        <Text style={styles.errorIcon}>⚠️</Text>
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
      <View style={[styles.threatBanner, { backgroundColor: colors.muted, borderColor: colors.main }]}>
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
          <View style={[styles.attackChip, { backgroundColor: colors.muted, borderColor: colors.main }]}>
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
            <Text style={styles.sectionIcon}>🎭</Text>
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
          <Text style={styles.sectionIcon}>🔬</Text>
          <Text style={styles.sectionTitle}>Detailed Analysis</Text>
        </View>
        <View style={styles.explanationCard}>
          <Text style={styles.explanationText}>{result.explanation}</Text>
        </View>
      </View>

      {/* Recommendations */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionIcon}>✅</Text>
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
        <Text style={styles.timestampIcon}>🕐</Text>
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
          <Text style={styles.shareIcon}>📤</Text>
          <Text style={styles.shareText}>Share Report</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.analyzeButton}
          onPress={handleAnalyzeAnother}
          activeOpacity={0.8}
        >
          <Text style={styles.analyzeIcon}>🔍</Text>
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
    padding: Spacing.lg,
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
    fontSize: 48,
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
    paddingVertical: Spacing.md,
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.md,
  },
  retryText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
  // Threat Banner
  threatBanner: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    marginBottom: Spacing.lg,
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
    fontSize: FontSize.hero,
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
    fontWeight: '500',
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
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  metaLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: Spacing.sm,
  },
  metaValue: {
    fontSize: FontSize.sm,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  attackChip: {
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 4,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  attackChipText: {
    fontSize: FontSize.sm,
    fontWeight: '600',
  },
  // Sections
  section: {
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  sectionIcon: {
    fontSize: 20,
  },
  sectionTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  // Techniques
  techniquesGrid: {
    gap: Spacing.sm,
  },
  techniqueCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  techniqueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  techniqueDot: {
    width: 10,
    height: 10,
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
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  explanationText: {
    fontSize: FontSize.md,
    color: Colors.text.secondary,
    lineHeight: 24,
  },
  // Recommendations
  recsCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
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
    backgroundColor: Colors.accent.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  recBulletText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.accent.primary,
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
    gap: Spacing.sm,
    marginBottom: Spacing.lg,
    paddingVertical: Spacing.sm,
  },
  timestampIcon: {
    fontSize: 14,
  },
  timestampText: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  // Actions
  actions: {
    gap: Spacing.sm,
  },
  shareButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.sm,
  },
  shareIcon: {
    fontSize: 18,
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
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  analyzeIcon: {
    fontSize: 18,
  },
  analyzeText: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
});
