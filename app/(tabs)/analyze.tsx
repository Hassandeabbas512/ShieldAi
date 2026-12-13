import React, { useState, useCallback } from 'react';
import {
  AudioModule,
  useAudioRecorder,
  RecordingPresets,
  setAudioModeAsync,
} from 'expo-audio';
import * as ImagePicker from 'expo-image-picker';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/theme/colors';
import { ThreatBadge } from '../../src/components/ThreatBadge';
import { getLastAnalysis, type LastAnalysis } from '../../src/services/lastAnalysis';

type InputTab = 'text' | 'screenshot' | 'audio' | 'url';

/**
 * Tab keys are intentionally unchanged ('text' | 'screenshot' | 'audio' | 'url')
 * so the scanning-screen param contract and backend channel mapping behave
 * exactly as before. Labels/wording are presentation only.
 */
const tabs: { key: InputTab; label: string; sub: string; icon: string }[] = [
  { key: 'text', label: 'Message', sub: 'Email · SMS · Chat', icon: '📝' },
  { key: 'screenshot', label: 'Screenshot', sub: 'OCR upload', icon: '📸' },
  { key: 'audio', label: 'Audio', sub: 'Call transcript', icon: '🎤' },
  { key: 'url', label: 'URL', sub: 'Link check', icon: '🔗' },
];

const textChannels = [
  { key: 'email', label: 'Email', icon: '✉️' },
  { key: 'sms', label: 'SMS', icon: '💬' },
  { key: 'chat', label: 'WhatsApp / Chat', icon: '🟢' },
] as const;

const threatColors: Record<string, { main: string; muted: string }> = {
  high: { main: Colors.danger, muted: Colors.dangerMuted },
  medium: { main: Colors.warning, muted: Colors.warningMuted },
  low: { main: Colors.success, muted: Colors.successMuted },
};

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Splits `text` around `tokens` and highlights the matches. */
function renderHighlighted(text: string, tokens: string[]) {
  const usable = tokens.filter((t) => typeof t === 'string' && t.length > 2);
  if (!text || usable.length === 0) {
    return <Text style={vStyles.contentText}>{text || '—'}</Text>;
  }
  const pattern = new RegExp(`(${usable.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  return (
    <Text style={vStyles.contentText}>
      {parts.map((part, i) =>
        usable.some((t) => t.toLowerCase() === part.toLowerCase()) ? (
          <Text key={i} style={vStyles.highlighted}>
            {part}
          </Text>
        ) : (
          <Text key={i}>{part}</Text>
        ),
      )}
    </Text>
  );
}

export default function AnalyzeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 900;

  const [activeTab, setActiveTab] = useState<InputTab>('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');
  const [textChannel, setTextChannel] = useState<(typeof textChannels)[number]['key']>('email');

  // Image state: store the full asset from the picker
  const [imageAsset, setImageAsset] = useState<{
    uri: string;
    mimeType: string;
    filename: string;
  } | null>(null);

  // Audio state: either a recorded URI or null
  const [audioUri, setAudioUri] = useState<string | null>(null);

  // Live recording state
  const [isRecording, setIsRecording] = useState(false);
  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // Latest verdict for the XAI output pane (session store; no flow changes)
  const [last, setLast] = useState<LastAnalysis | null>(null);

  useFocusEffect(
    useCallback(() => {
      setLast(getLastAnalysis());
    }, []),
  );

  // ---------------------------------------------------------------------------
  // Image picker
  // ---------------------------------------------------------------------------
  const handlePickImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: 'images',
        quality: 0.85,
        allowsEditing: false,
      });

      if (!result.canceled && result.assets.length > 0) {
        const asset = result.assets[0];
        const mimeType = asset.mimeType ?? 'image/jpeg';
        const filename =
          asset.fileName ?? `screenshot_${Date.now()}.${mimeType.split('/')[1] ?? 'jpg'}`;
        setImageAsset({ uri: asset.uri, mimeType, filename });
      }
    } catch (error) {
      console.error('Image pick failed:', error);
      Alert.alert('Error', 'Failed to open the image library. Please try again.');
    }
  };

  // ---------------------------------------------------------------------------
  // Audio recording
  // ---------------------------------------------------------------------------
  const toggleRecording = async () => {
    try {
      if (isRecording) {
        await audioRecorder.stop();
        setIsRecording(false);
        const recordedUri = audioRecorder.uri;
        if (recordedUri) {
          setAudioUri(recordedUri);
        }
      } else {
        const permission = await AudioModule.requestRecordingPermissionsAsync();
        if (!permission.granted) {
          Alert.alert(
            'Permission Denied',
            'Microphone access is required to record live audio.',
          );
          return;
        }

        await setAudioModeAsync({
          allowsRecording: true,
          playsInSilentMode: true,
        });

        await audioRecorder.prepareToRecordAsync();
        audioRecorder.record();
        setIsRecording(true);
      }
    } catch (error) {
      console.error('Audio recording failed:', error);
      Alert.alert('Recording Error', 'Failed to process audio recording.');
      setIsRecording(false);
    }
  };

  // ---------------------------------------------------------------------------
  // Validation
  // ---------------------------------------------------------------------------
  const canAnalyze = (): boolean => {
    switch (activeTab) {
      case 'text':
        return textInput.trim().length > 0;
      case 'screenshot':
        return imageAsset !== null;
      case 'audio':
        return audioUri !== null;
      case 'url':
        return urlInput.trim().length > 0;
    }
  };

  // ---------------------------------------------------------------------------
  // Navigate to scanning screen, passing all input data as params
  // ---------------------------------------------------------------------------
  const handleAnalyze = () => {
    if (!canAnalyze()) {
      Alert.alert('Input Required', 'Please provide content to analyze.');
      return;
    }

    router.push({
      pathname: '/scanning',
      params: {
        inputType: activeTab,
        // Text / URL
        textInput: activeTab === 'text' ? textInput : '',
        urlInput: activeTab === 'url' ? urlInput : '',
        // Image
        imageUri: imageAsset?.uri ?? '',
        imageMime: imageAsset?.mimeType ?? '',
        imageFilename: imageAsset?.filename ?? '',
        // Audio
        audioUri: audioUri ?? '',
      },
    });
  };

  // ---------------------------------------------------------------------------
  // Tab renderers
  // ---------------------------------------------------------------------------
  const renderTextTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.inputLabel}>Paste suspicious content</Text>
      <Text style={styles.inputHint}>
        Email text, SMS messages, chat messages, or any suspicious communication
      </Text>

      {/* Cosmetic channel chips — only affect placeholder wording */}
      <View style={styles.channelRow}>
        {textChannels.map((ch) => (
          <TouchableOpacity
            key={ch.key}
            style={[styles.channelChip, textChannel === ch.key && styles.channelChipActive]}
            onPress={() => setTextChannel(ch.key)}
            activeOpacity={0.7}
          >
            <Text style={styles.channelChipIcon}>{ch.icon}</Text>
            <Text style={[styles.channelChipLabel, textChannel === ch.key && styles.channelChipLabelActive]}>
              {ch.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <TextInput
        style={styles.textArea}
        multiline
        numberOfLines={8}
        placeholder={
          textChannel === 'email'
            ? 'Paste the suspicious email here...'
            : textChannel === 'sms'
              ? 'Paste the suspicious SMS here...'
              : 'Paste the suspicious chat message here...'
        }
        placeholderTextColor={Colors.text.muted}
        value={textInput}
        onChangeText={setTextInput}
        textAlignVertical="top"
      />
      <View style={styles.charCount}>
        <Text style={styles.charCountText}>{textInput.length} characters</Text>
      </View>
    </View>
  );

  const renderScreenshotTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.inputLabel}>Upload a screenshot</Text>
      <Text style={styles.inputHint}>
        Screenshots of suspicious emails, SMS messages, or websites
      </Text>
      <TouchableOpacity
        style={styles.uploadArea}
        onPress={handlePickImage}
        activeOpacity={0.7}
      >
        {imageAsset ? (
          <View style={styles.fileSelected}>
            <Text style={styles.fileIcon}>🖼️</Text>
            <Text style={styles.fileName} numberOfLines={1}>
              {imageAsset.filename}
            </Text>
            <TouchableOpacity
              onPress={() => setImageAsset(null)}
              style={styles.removeBtn}
            >
              <Text style={styles.removeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.uploadPlaceholder}>
            <Text style={styles.uploadIcon}>📤</Text>
            <Text style={styles.uploadTitle}>Tap to select image</Text>
            <Text style={styles.uploadSubtitle}>PNG, JPG up to 10MB</Text>
          </View>
        )}
      </TouchableOpacity>
    </View>
  );

  const renderAudioTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.inputLabel}>Record or upload audio</Text>
      <Text style={styles.inputHint}>
        Phone call recordings, voicemails, or voice messages
      </Text>

      {/* Recorded file display */}
      {audioUri ? (
        <View style={[styles.uploadArea, { minHeight: 80 }]}>
          <View style={styles.fileSelected}>
            <Text style={styles.fileIcon}>🎵</Text>
            <Text style={styles.fileName} numberOfLines={1}>
              Recording ready
            </Text>
            <TouchableOpacity
              onPress={() => setAudioUri(null)}
              style={styles.removeBtn}
            >
              <Text style={styles.removeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.uploadArea, { minHeight: 80 }]}>
          <View style={styles.uploadPlaceholder}>
            <Text style={styles.uploadIcon}>🎙️</Text>
            <Text style={styles.uploadTitle}>Use the Record button below</Text>
            <Text style={styles.uploadSubtitle}>MP3, M4A, WAV up to 25MB</Text>
          </View>
        </View>
      )}

      {/* Record / Stop button */}
      <TouchableOpacity
        style={[
          styles.recordButton,
          isRecording && { borderColor: Colors.danger, backgroundColor: Colors.dangerMuted },
        ]}
        onPress={toggleRecording}
        activeOpacity={0.7}
      >
        <View style={[styles.recordDot, isRecording && { backgroundColor: Colors.danger }]} />
        <Text style={styles.recordText}>
          {isRecording ? 'Stop Recording' : 'Record Live Audio'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  const renderUrlTab = () => (
    <View style={styles.tabContent}>
      <Text style={styles.inputLabel}>Enter suspicious URL</Text>
      <Text style={styles.inputHint}>
        Links from emails, messages, or websites you want to verify
      </Text>
      <TextInput
        style={styles.urlInput}
        placeholder="https://example.com/suspicious-link"
        placeholderTextColor={Colors.text.muted}
        value={urlInput}
        onChangeText={setUrlInput}
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
      />
    </View>
  );

  const renderContent = () => {
    switch (activeTab) {
      case 'text':
        return renderTextTab();
      case 'screenshot':
        return renderScreenshotTab();
      case 'audio':
        return renderAudioTab();
      case 'url':
        return renderUrlTab();
    }
  };

  // ---------------------------------------------------------------------------
  // XAI verdict pane (output)
  // ---------------------------------------------------------------------------
  const renderVerdictPane = () => {
    if (!last) {
      return (
        <View style={vStyles.emptyWrap}>
          <Text style={vStyles.emptyIcon}>🛡️</Text>
          <Text style={vStyles.emptyTitle}>No verdict yet</Text>
          <Text style={vStyles.emptyText}>
            Submit content on the left. The explainable threat verdict — risk score,
            attack vector, highlighted manipulation triggers, and defense steps —
            will appear here after each analysis.
          </Text>
        </View>
      );
    }

    const result = last?.result ?? null;
    const level = (result?.threatLevel ?? 'low') as 'high' | 'medium' | 'low';
    const colors = threatColors[level] ?? threatColors.low;
    const score = result?.confidenceScore ?? 0;
    const attackType = result?.attackType ?? 'Unclassified';
    const techniques = result?.techniques ?? [];
    const recommendations = result?.recommendations ?? [];
    const explanation = result?.explanation ?? '';
    const summary = result?.summary ?? '';
    const content = last?.content ?? '';
    const tokens = techniques
      .map((t) => t?.name)
      .filter((n): n is string => typeof n === 'string' && n.length > 2);

    return (
      <ScrollView style={vStyles.paneScroll} contentContainerStyle={vStyles.paneContent} showsVerticalScrollIndicator={false}>
        {/* Risk score + verdict badge */}
        <View style={[vStyles.verdictCard, { borderColor: colors.main, backgroundColor: colors.muted }]}>
          <View style={vStyles.verdictTop}>
            <ThreatBadge level={level} size="lg" />
            <View style={vStyles.scoreWrap}>
              <Text style={[vStyles.scoreValue, { color: colors.main }]}>{score}%</Text>
              <Text style={vStyles.scoreLabel}>Risk Confidence</Text>
            </View>
          </View>
          <View style={vStyles.scoreTrack}>
            <View style={[vStyles.scoreFill, { width: `${Math.min(100, Math.max(0, score))}%`, backgroundColor: colors.main }]} />
          </View>
          {summary ? <Text style={vStyles.summaryText}>{summary}</Text> : null}
        </View>

        {/* Attack vector */}
        <View style={vStyles.metaRow}>
          <View style={[vStyles.metaCard, { borderColor: colors.main }]}>
            <Text style={vStyles.metaLabel}>Attack Vector</Text>
            <Text style={[vStyles.metaValue, { color: colors.main }]}>{attackType}</Text>
          </View>
          <View style={vStyles.metaCard}>
            <Text style={vStyles.metaLabel}>Channel</Text>
            <Text style={vStyles.metaValue}>{last?.inputType ?? '—'}</Text>
          </View>
        </View>

        {/* Highlighted manipulation triggers in analyzed content */}
        <Text style={vStyles.paneSectionTitle}>🎭 Manipulation Triggers</Text>
        {techniques.length === 0 ? (
          <Text style={vStyles.mutedNote}>No manipulation triggers were flagged.</Text>
        ) : (
          <View style={vStyles.triggerList}>
            {techniques.map((t, i) => (
              <View key={i} style={vStyles.triggerCard}>
                <View style={vStyles.triggerHeader}>
                  <View style={[vStyles.triggerDot, { backgroundColor: colors.main }]} />
                  <Text style={vStyles.triggerName}>{t?.name ?? 'Unnamed trigger'}</Text>
                </View>
                <Text style={vStyles.triggerDesc}>{t?.description ?? ''}</Text>
              </View>
            ))}
          </View>
        )}

        <Text style={vStyles.paneSectionTitle}>🖍️ Trigger Highlights in Content</Text>
        <View style={vStyles.contentCard}>
          {content ? (
            renderHighlighted(content, tokens)
          ) : (
            <Text style={vStyles.mutedNote}>
              Source content (OCR / audio transcript) is not available for inline highlighting.
            </Text>
          )}
        </View>

        {/* Why it is dangerous */}
        {explanation ? (
          <>
            <Text style={vStyles.paneSectionTitle}>🔬 Why This Verdict</Text>
            <View style={vStyles.contentCard}>
              <Text style={vStyles.contentText}>{explanation}</Text>
            </View>
          </>
        ) : null}

        {/* Defense steps */}
        <Text style={vStyles.paneSectionTitle}>✅ Defense Steps</Text>
        <View style={vStyles.recCard}>
          {recommendations.length === 0 ? (
            <Text style={vStyles.mutedNote}>No defense steps were returned.</Text>
          ) : (
            recommendations.map((rec, i) => (
              <View key={i} style={vStyles.recItem}>
                <View style={vStyles.recBullet}>
                  <Text style={vStyles.recBulletText}>{i + 1}</Text>
                </View>
                <Text style={vStyles.recText}>{rec ?? ''}</Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    );
  };

  // ---------------------------------------------------------------------------
  // Layout: split pane on desktop, stacked on small screens
  // ---------------------------------------------------------------------------
  const inputPane = (
    <ScrollView
      style={styles.scroll}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={styles.paneTitle}>Multi-Channel Scanner</Text>
      <Text style={styles.paneSubtitle}>Choose a channel and submit suspicious content</Text>

      {/* Segmented Tabs */}
      <View style={styles.segmentedControl}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            style={[
              styles.segment,
              activeTab === tab.key && styles.segmentActive,
            ]}
            onPress={() => setActiveTab(tab.key)}
            activeOpacity={0.7}
          >
            <Text style={styles.segmentIcon}>{tab.icon}</Text>
            <Text style={[styles.segmentLabel, activeTab === tab.key && styles.segmentLabelActive]}>
              {tab.label}
            </Text>
            <Text style={[styles.segmentSub, activeTab === tab.key && styles.segmentLabelActive]}>
              {tab.sub}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Input Content */}
      {renderContent()}

      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <Text style={styles.infoIcon}>🔒</Text>
        <Text style={styles.infoText}>
          Your data is sent securely to the ShieldAI analysis server and never stored permanently.
        </Text>
      </View>
    </ScrollView>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.container, isDesktop && styles.containerRow]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.pane, isDesktop && styles.paneSplitLeft]}>
        {inputPane}
      </View>

      <View style={[styles.pane, styles.paneOutput, isDesktop && styles.paneSplitRight]}>
        <View style={vStyles.paneHeader}>
          <Text style={vStyles.paneHeaderIcon}>🧠</Text>
          <Text style={vStyles.paneHeaderTitle}>Explainable AI Threat Verdict</Text>
        </View>
        <View style={vStyles.paneBody}>{renderVerdictPane()}</View>
      </View>

      {/* CTA Button - Fixed at bottom */}
      <View style={[styles.ctaContainer, isDesktop && styles.ctaContainerRow]}>
        <TouchableOpacity
          style={[styles.ctaButton, !canAnalyze() && styles.ctaButtonDisabled]}
          onPress={handleAnalyze}
          activeOpacity={0.8}
          disabled={!canAnalyze()}
        >
          <Text style={styles.ctaIcon}>🛡️</Text>
          <Text style={[styles.ctaText, !canAnalyze() && styles.ctaTextDisabled]}>
            Analyze Threat
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg.primary,
  },
  containerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  pane: {
    flex: 1,
    minWidth: 0,
  },
  paneSplitLeft: {
    borderRightWidth: 1,
    borderRightColor: Colors.border,
  },
  paneSplitRight: {},
  paneOutput: {
    backgroundColor: Colors.bg.primary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  paneTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.text.primary,
  },
  paneSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: Spacing.lg,
  },
  segmentedControl: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 4,
  },
  segment: {
    flexBasis: '24%',
    flexGrow: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.sm,
    gap: 2,
  },
  segmentActive: {
    backgroundColor: Colors.accent.primaryMuted,
    borderWidth: 1,
    borderColor: Colors.accent.primary,
  },
  segmentIcon: {
    fontSize: 18,
  },
  segmentLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.text.muted,
    letterSpacing: 0.3,
  },
  segmentSub: {
    fontSize: 9,
    color: Colors.text.muted,
  },
  segmentLabelActive: {
    color: Colors.accent.primary,
  },
  tabContent: {
    marginBottom: Spacing.lg,
  },
  channelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  channelChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.input,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  channelChipActive: {
    backgroundColor: Colors.accent.secondaryMuted,
    borderColor: Colors.accent.secondary,
  },
  channelChipIcon: {
    fontSize: 12,
  },
  channelChipLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  channelChipLabelActive: {
    color: Colors.accent.secondary,
  },
  inputLabel: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  inputHint: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginBottom: Spacing.md,
    lineHeight: 20,
  },
  textArea: {
    backgroundColor: Colors.bg.input,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text.primary,
    minHeight: 180,
    lineHeight: 22,
  },
  charCount: {
    alignItems: 'flex-end',
    marginTop: Spacing.xs,
  },
  charCountText: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  urlInput: {
    backgroundColor: Colors.bg.input,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text.primary,
    height: 52,
  },
  uploadArea: {
    backgroundColor: Colors.bg.input,
    borderRadius: BorderRadius.md,
    borderWidth: 1.5,
    borderColor: Colors.border,
    borderStyle: 'dashed',
    minHeight: 160,
    justifyContent: 'center',
    alignItems: 'center',
  },
  uploadPlaceholder: {
    alignItems: 'center',
    padding: Spacing.xl,
  },
  uploadIcon: {
    fontSize: 36,
    marginBottom: Spacing.sm,
  },
  uploadTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text.secondary,
    marginBottom: Spacing.xs,
  },
  uploadSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
  fileSelected: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.md,
    width: '100%',
    gap: Spacing.sm + 4,
  },
  fileIcon: {
    fontSize: 28,
  },
  fileName: {
    flex: 1,
    fontSize: FontSize.md,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.dangerMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtnText: {
    color: Colors.danger,
    fontSize: 14,
    fontWeight: '700',
  },
  recordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    marginTop: Spacing.md,
    gap: Spacing.sm,
  },
  recordDot: {
    width: 12,
    height: 12,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.danger,
  },
  recordText: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.accent.secondaryMuted,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm + 4,
    gap: Spacing.sm,
  },
  infoIcon: {
    fontSize: 16,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.accent.secondary,
    lineHeight: 16,
  },
  ctaContainer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    backgroundColor: Colors.bg.primary,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  ctaContainerRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.md,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  ctaButtonDisabled: {
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  ctaIcon: {
    fontSize: 20,
  },
  ctaText: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
  ctaTextDisabled: {
    color: Colors.text.muted,
  },
});

const vStyles = StyleSheet.create({
  paneHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    backgroundColor: Colors.bg.card,
  },
  paneHeaderIcon: { fontSize: 18 },
  paneHeaderTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  paneBody: { flex: 1 },
  paneScroll: { flex: 1 },
  paneContent: { padding: Spacing.lg, paddingBottom: Spacing.xxl },
  paneSectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.xl,
  },
  emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
  emptyTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.sm,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  verdictCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
  },
  verdictTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm,
  },
  scoreWrap: { alignItems: 'flex-end' },
  scoreValue: { fontSize: FontSize.hero, fontWeight: '800' },
  scoreLabel: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 2 },
  scoreTrack: {
    height: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.elevated,
    overflow: 'hidden',
    marginBottom: Spacing.sm,
  },
  scoreFill: { height: '100%', borderRadius: BorderRadius.full },
  summaryText: {
    fontSize: FontSize.sm,
    color: Colors.text.primary,
    fontWeight: '500',
    lineHeight: 20,
  },
  metaRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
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
    marginBottom: Spacing.xs,
  },
  metaValue: {
    fontSize: FontSize.sm,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  triggerList: { gap: Spacing.sm },
  triggerCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  triggerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  triggerDot: { width: 10, height: 10, borderRadius: BorderRadius.full },
  triggerName: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  triggerDesc: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  contentCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  contentText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 22,
  },
  highlighted: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    color: Colors.danger,
    fontWeight: '700',
  },
  mutedNote: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
    lineHeight: 20,
  },
  recCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  recItem: { flexDirection: 'row', gap: Spacing.sm + 4 },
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
});