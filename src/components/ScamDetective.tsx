/**
 * Scam Detective Component
 *
 * Interactive message dissection: users tap on words/phrases within
 * a message to identify red flags. Shows immediate feedback for
 * correct and incorrect identifications.
 *
 * Key feature: includes legitimate messages so users learn to
 * make evidence-based decisions, not blind classification.
 */

import React, { useState, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView, LayoutAnimation, Platform, UIManager, SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../theme/colors';
import { DETECTIVE_SCENARIOS, RED_FLAG_TYPE_META, type DetectiveScenario, type RedFlag } from '../data/detectiveScenarios';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface Props {
  scenario: DetectiveScenario;
  onComplete: (score: number, total: number) => void;
  onBack: () => void;
}

export function ScamDetective({ scenario, onComplete, onBack }: Props) {
  const [foundFlags, setFoundFlags] = useState<Set<string>>(new Set());
  const [wrongTaps, setWrongTaps] = useState<string[]>([]);
  const [selectedFlag, setSelectedFlag] = useState<RedFlag | null>(null);
  const [showResult, setShowResult] = useState(false);

  const totalFlags = scenario.redFlags.length;
  const foundCount = foundFlags.size;
  const allFound = foundCount === totalFlags;

  const handleWordTap = (word: string) => {
    if (foundFlags.has(word)) return;
    if (wrongTaps.includes(word)) return;

    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);

    // Check if this word matches any red flag
    const flag = scenario.redFlags.find(f => f.text.toLowerCase().includes(word.toLowerCase()) || word.toLowerCase().includes(f.text.toLowerCase()));

    if (flag && !foundFlags.has(flag.text)) {
      const newFound = new Set(foundFlags);
      newFound.add(flag.text);
      setFoundFlags(newFound);
      setSelectedFlag(flag);

      if (newFound.size === totalFlags) {
        setTimeout(() => setShowResult(true), 600);
        const penalty = wrongTaps.length * 5;
        const score = Math.max(0, totalFlags * 10 - penalty);
        onComplete(score, totalFlags);
      }
    } else if (scenario.safeIndicators && scenario.safeIndicators.length > 0) {
      // This is a legitimate message - check if user is incorrectly flagging
      const safeHit = scenario.safeIndicators.find(s => s.text.toLowerCase().includes(word.toLowerCase()));
      if (safeHit) {
        // They tapped on a safe indicator - that is fine, just not a red flag
        setWrongTaps([...wrongTaps, word]);
      } else {
        setWrongTaps([...wrongTaps, word]);
      }
    } else {
      setWrongTaps([...wrongTaps, word]);
    }
  };

  // Split message into tappable words
  const renderMessage = () => {
    const words = scenario.message.split(' ');
    return words.map((word, idx) => {
      const cleanWord = word.replace(/[.,!?;:]/g, '');
      const isFound = Array.from(foundFlags).some(f => f.toLowerCase().includes(cleanWord.toLowerCase()) || cleanWord.toLowerCase().includes(f.toLowerCase()));
      const isWrong = wrongTaps.includes(cleanWord);

      let bgColor = 'transparent';
      let textColor = Colors.text.primary;
      let borderColor = 'transparent';

      if (isFound) {
        bgColor = Colors.successMuted;
        borderColor = Colors.success;
      } else if (isWrong) {
        bgColor = Colors.dangerMuted;
        borderColor = 'rgba(217, 63, 68, 0.35)';
      }

      return (
        <TouchableOpacity
          key={idx}
          onPress={() => handleWordTap(cleanWord)}
          disabled={isFound}
          activeOpacity={0.6}
          style={[
            styles.wordContainer,
            { backgroundColor: bgColor, borderColor, borderWidth: isFound || isWrong ? 1 : 0 },
          ]}
        >
          <Text style={[styles.wordText, { color: textColor, fontWeight: isFound ? '600' : '400' }]}>
            {word}
          </Text>
        </TouchableOpacity>
      );
    });
  };

  // === Result Screen ===
  if (showResult || (allFound && !scenario.isScam && foundCount === 0 && scenario.safeIndicators && scenario.safeIndicators.length > 0)) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView style={styles.container} contentContainerStyle={styles.content}>
          <TouchableOpacity onPress={onBack} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={18} color={Colors.accent.secondary} />
            <Text style={styles.backBtnText}>Back</Text>
          </TouchableOpacity>

          <View style={styles.resultHeader}>
            <View style={styles.resultIcon}>
              <Ionicons
                name={scenario.isScam ? 'flag-outline' : 'checkmark'}
                size={28}
                color={scenario.isScam ? Colors.danger : Colors.success}
              />
            </View>
            <Text style={styles.resultTitle}>
              {scenario.isScam ? 'Red flags found' : 'This message is legitimate'}
            </Text>
            <Text style={styles.resultTitleUrdu}>
              {scenario.isScam ? 'Red flags mil gaye!' : 'Yeh message asli hai!'}
            </Text>
          </View>

          {/* Score */}
          <View style={styles.scoreCard}>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreLabel}>Red flags found</Text>
              <Text style={styles.scoreValue}>{foundCount} / {totalFlags}</Text>
            </View>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreLabel}>Wrong taps</Text>
              <Text style={[styles.scoreValue, { color: wrongTaps.length > 0 ? Colors.warning : Colors.success }]}>
                {wrongTaps.length}
              </Text>
            </View>
            <View style={styles.scoreRow}>
              <Text style={styles.scoreLabel}>Score</Text>
              <Text style={[styles.scoreValue, { color: Colors.accent.secondary }]}>
                {Math.max(0, totalFlags * 10 - wrongTaps.length * 5)}
              </Text>
            </View>
          </View>

          {/* All red flags explained */}
          {scenario.isScam && scenario.redFlags.length > 0 && (
            <View style={styles.flagsSection}>
              <Text style={styles.sectionTitle}>Red flags</Text>
              {scenario.redFlags.map((flag, i) => {
                const meta = RED_FLAG_TYPE_META[flag.type];
                return (
                  <View key={i} style={styles.flagCard}>
                    <View style={[styles.flagTypeBadge, { backgroundColor: meta.color + '20' }]}>
                      <Text style={[styles.flagTypeText, { color: meta.color }]}>{meta.label}</Text>
                    </View>
                    <Text style={styles.flagText}>"{flag.text}"</Text>
                    <Text style={styles.flagExplanation}>{flag.explanation}</Text>
                    <Text style={styles.flagExplanationUrdu}>{flag.explanationUrdu}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {/* Safe indicators for legitimate messages */}
          {!scenario.isScam && scenario.safeIndicators && (
            <View style={styles.flagsSection}>
              <Text style={styles.sectionTitle}>Why this is legitimate</Text>
              {scenario.safeIndicators.map((safe, i) => (
                <View key={i} style={styles.safeCard}>
                  <Ionicons name="checkmark-circle-outline" size={20} color={Colors.success} />
                  <View style={styles.safeContent}>
                    <Text style={styles.safeText}>"{safe.text}"</Text>
                    <Text style={styles.safeExplanation}>{safe.explanation}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Coaching tip */}
          <View style={styles.coachingCard}>
            <Text style={styles.coachingLabel}>Remember</Text>
            <Text style={styles.coachingTip}>{scenario.coachingTip}</Text>
            <Text style={styles.coachingTipUrdu}>{scenario.coachingTipUrdu}</Text>
          </View>

          <TouchableOpacity style={styles.doneBtn} onPress={onBack} activeOpacity={0.8}>
            <Text style={styles.doneBtnText}>Done</Text>
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // === Detective Screen ===
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <TouchableOpacity onPress={onBack} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={18} color={Colors.accent.secondary} />
          <Text style={styles.backBtnText}>Back</Text>
        </TouchableOpacity>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {/* Instructions */}
          <View style={styles.instructionCard}>
            <Text style={styles.instructionText}>
              {scenario.isScam
                ? 'Tap on suspicious words, links, or phrases in the message below to identify red flags.'
                : 'Read this message carefully. Is it a scam or legitimate? Tap anything that looks suspicious.'}
            </Text>
            <Text style={styles.instructionUrdu}>
              {scenario.isScam
                ? 'Neeche message par suspicious words, links, ya phrases tap karo.'
                : 'Yeh message parho. Scam hai ya asli? Suspicious lage toh tap karo.'}
            </Text>
          </View>

          {/* Progress */}
          {scenario.isScam && (
            <View style={styles.progressRow}>
              <Text style={styles.progressLabel}>Red flags found: {foundCount} / {totalFlags}</Text>
              {wrongTaps.length > 0 && (
                <Text style={styles.wrongTapsLabel}>Wrong taps: {wrongTaps.length}</Text>
              )}
            </View>
          )}

          {/* Simulated Message */}
          <View style={styles.phoneSim}>
            <View style={styles.phoneSimHeader}>
              <Text style={styles.phoneSimType}>
                {scenario.type === 'sms' ? 'SMS' : scenario.type === 'call' ? 'Incoming call' : scenario.type === 'whatsapp' ? 'WhatsApp' : 'Email'}
              </Text>
              <Text style={styles.phoneSimTime}>{scenario.time}</Text>
            </View>
            <View style={styles.phoneSimBody}>
              <Text style={styles.phoneSimSender}>{scenario.sender}</Text>
              <View style={styles.messageWrap}>
                <View style={styles.messageBubble}>
                  <View style={styles.messageWordsWrap}>
                    {renderMessage()}
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Selected flag explanation */}
          {selectedFlag && (
            <View style={[styles.flagPopup, { borderColor: RED_FLAG_TYPE_META[selectedFlag.type].color + '40' }]}>
              <View style={[styles.flagPopupHeader, { backgroundColor: RED_FLAG_TYPE_META[selectedFlag.type].color + '20' }]}>
                <Text style={[styles.flagPopupType, { color: RED_FLAG_TYPE_META[selectedFlag.type].color }]}>
                  {RED_FLAG_TYPE_META[selectedFlag.type].label}
                </Text>
                <Text style={styles.flagPopupText}>"{selectedFlag.text}"</Text>
              </View>
              <Text style={styles.flagPopupExplanation}>{selectedFlag.explanation}</Text>
              <Text style={styles.flagPopupExplanationUrdu}>{selectedFlag.explanationUrdu}</Text>
            </View>
          )}

          {/* Legitimate message check */}
          {!scenario.isScam && scenario.safeIndicators && wrongTaps.length > 0 && (
            <View style={styles.hintCard}>
              <Ionicons name="information-circle-outline" size={20} color={Colors.accent.secondary} />
              <Text style={styles.hintText}>
                This message looks suspicious but it is actually legitimate. Look for: specific timestamps, transaction IDs, official helplines, and instructions to NOT share.
              </Text>
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg.primary },
  container: { flex: 1 },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 2, paddingVertical: 8, paddingHorizontal: 24 },
  backBtnText: { fontSize: 15, color: Colors.accent.secondary, fontWeight: '600' },
  content: { padding: 24, paddingBottom: 40 },
  instructionCard: { backgroundColor: Colors.bg.card, borderRadius: 14, padding: 16, marginBottom: 20, ...Shadow.card },
  instructionIcon: { fontSize: 24, marginBottom: 8 },
  instructionText: { fontSize: 14, color: Colors.text.primary, lineHeight: 20 },
  instructionUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 18, marginTop: 6, fontStyle: 'italic' },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, paddingHorizontal: 4 },
  progressLabel: { fontSize: 13, fontWeight: '700', color: Colors.text.primary },
  wrongTapsLabel: { fontSize: 12, color: Colors.warning },
  phoneSim: { backgroundColor: Colors.bg.card, borderRadius: 14, overflow: 'hidden', marginBottom: 20, ...Shadow.card },
  phoneSimHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, paddingHorizontal: 16, backgroundColor: Colors.bg.elevated },
  phoneSimType: { fontSize: 12, fontWeight: '600', color: Colors.text.secondary },
  phoneSimTime: { fontSize: 11, color: Colors.text.muted },
  phoneSimBody: { padding: 16 },
  phoneSimSender: { fontSize: 15, fontWeight: '700', color: Colors.text.primary, marginBottom: 10 },
  messageWrap: {},
  messageBubble: { backgroundColor: Colors.bg.elevated, borderRadius: 12, padding: 14 },
  messageWordsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  wordContainer: { paddingHorizontal: 4, paddingVertical: 2, borderRadius: 6, margin: 1 },
  wordText: { fontSize: 15, lineHeight: 24 },
  flagPopup: { borderRadius: 14, padding: 16, borderWidth: 1, marginBottom: 16, backgroundColor: Colors.bg.card },
  flagPopupHeader: { borderRadius: 10, padding: 12, marginBottom: 12 },
  flagPopupType: { fontSize: 12, fontWeight: '700', marginBottom: 4 },
  flagPopupText: { fontSize: 14, color: Colors.text.primary, fontStyle: 'italic' },
  flagPopupExplanation: { fontSize: 14, color: Colors.text.primary, lineHeight: 20 },
  flagPopupExplanationUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 18, marginTop: 8, fontStyle: 'italic' },
  hintCard: { flexDirection: 'row', gap: 12, backgroundColor: Colors.accent.secondaryMuted, borderRadius: 14, padding: 16 },
  hintIcon: { fontSize: 20 },
  hintText: { flex: 1, fontSize: 13, color: Colors.text.primary, lineHeight: 20 },
  resultHeader: { alignItems: 'center', marginTop: 32, marginBottom: 24 },
  resultIcon: { width: 60, height: 60, borderRadius: 999, backgroundColor: Colors.bg.card, alignItems: 'center', justifyContent: 'center', marginBottom: 12, ...Shadow.card },
  resultTitle: { fontSize: 22, fontWeight: '700', color: Colors.text.primary, textAlign: 'center' },
  resultTitleUrdu: { fontSize: 15, color: Colors.text.secondary, marginTop: 4, textAlign: 'center' },
  scoreCard: { backgroundColor: Colors.bg.card, borderRadius: 12, padding: 20, ...Shadow.card, marginBottom: 24 },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8 },
  scoreLabel: { fontSize: 14, color: Colors.text.secondary },
  scoreValue: { fontSize: 16, fontWeight: '700', color: Colors.text.primary },
  flagsSection: { marginBottom: 24 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: Colors.text.primary, marginBottom: 12 },
  flagCard: { backgroundColor: Colors.bg.card, borderRadius: 12, padding: 16, ...Shadow.card, marginBottom: 10 },
  flagTypeBadge: { alignSelf: 'flex-start', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, marginBottom: 8 },
  flagTypeText: { fontSize: 11, fontWeight: '600' },
  flagText: { fontSize: 14, color: Colors.text.primary, fontStyle: 'italic', marginBottom: 6 },
  flagExplanation: { fontSize: 13, color: Colors.text.secondary, lineHeight: 20 },
  flagExplanationUrdu: { fontSize: 12, color: Colors.text.muted, lineHeight: 18, marginTop: 6, fontStyle: 'italic' },
  safeCard: { flexDirection: 'row', gap: 12, backgroundColor: Colors.bg.card, borderRadius: 12, padding: 16, marginBottom: 10, ...Shadow.card },
  safeIcon: { fontSize: 20 },
  safeContent: { flex: 1 },
  safeText: { fontSize: 14, color: Colors.text.primary, fontStyle: 'italic', marginBottom: 4 },
  safeExplanation: { fontSize: 13, color: Colors.text.secondary, lineHeight: 20 },
  coachingCard: { backgroundColor: Colors.bg.card, borderRadius: 14, padding: 16, marginBottom: 24, borderLeftWidth: 3, borderLeftColor: Colors.success, ...Shadow.card },
  coachingLabel: { fontSize: 12, fontWeight: '700', color: Colors.success, marginBottom: 6 },
  coachingTip: { fontSize: 14, color: Colors.text.primary, lineHeight: 20 },
  coachingTipUrdu: { fontSize: 13, color: Colors.text.secondary, lineHeight: 18, marginTop: 8, fontStyle: 'italic' },
  doneBtn: { backgroundColor: Colors.accent.primary, paddingHorizontal: 32, paddingVertical: 15, borderRadius: 12, alignItems: 'center' },
  doneBtnText: { fontSize: 16, fontWeight: '700', color: Colors.text.inverse },
});