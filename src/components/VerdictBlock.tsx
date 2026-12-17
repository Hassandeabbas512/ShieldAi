import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../theme/colors';

interface VerdictBlockProps {
  level: 'high' | 'medium' | 'low';
  /** Model confidence, 0–100. */
  score: number;
  summary?: string;
  /** Optional wording after the score, e.g. "Very High". */
  confidenceLabel?: string;
}

/** Plain words for each risk level. */
export const VERDICT_TEXT: Record<'high' | 'medium' | 'low', string> = {
  high: 'Likely scam',
  medium: 'Suspicious',
  low: 'Looks safe',
};

/**
 * The main result block. Monochrome so it reads as a plain report:
 *  - scam: solid black with white text (stands out most)
 *  - suspicious: black outline
 *  - safe: light outline
 */
export const VerdictBlock: React.FC<VerdictBlockProps> = ({ level, score, summary, confidenceLabel }) => {
  const dark = level === 'high';
  const fg = dark ? Colors.text.inverse : Colors.text.primary;
  const sub = dark ? 'rgba(255, 255, 255, 0.72)' : Colors.text.secondary;

  return (
    <View style={[styles.block, level === 'high' ? styles.high : level === 'medium' ? styles.medium : styles.low]}>
      <Text style={[styles.kicker, { color: sub }]}>RESULT</Text>
      <Text style={[styles.title, { color: fg }]}>{VERDICT_TEXT[level] ?? VERDICT_TEXT.low}</Text>
      <Text style={[styles.score, { color: sub }]}>
        {Math.round(score)}% model confidence{confidenceLabel ? ` (${confidenceLabel.toLowerCase()})` : ''}
      </Text>
      {summary ? (
        <>
          <View style={[styles.rule, { backgroundColor: dark ? 'rgba(255, 255, 255, 0.18)' : Colors.border }]} />
          <Text style={[styles.summary, { color: fg }]}>{summary}</Text>
        </>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  block: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md + 4,
    borderWidth: 1.5,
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
  kicker: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
  },
  score: {
    fontSize: FontSize.sm,
    marginTop: 4,
  },
  rule: {
    height: 1,
    marginVertical: Spacing.sm + 4,
  },
  summary: {
    fontSize: FontSize.md,
    lineHeight: 22,
  },
});
