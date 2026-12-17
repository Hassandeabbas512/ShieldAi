import React, { useState, useCallback, useEffect } from 'react';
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
import { useRouter, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../../src/theme/colors';
import { ThreatBadge } from '../../src/components/ThreatBadge';
import { getLastAnalysis, type LastAnalysis } from '../../src/services/lastAnalysis';

type InputTab = 'text' | 'screenshot' | 'audio' | 'url';
type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Tab keys are intentionally unchanged ('text' | 'screenshot' | 'audio' | 'url')
 * so the scanning-screen param contract and backend channel mapping behave
 * exactly as before. Labels/wording are presentation only.
 */
const tabs: { key: InputTab; label: string; sub: string; icon: IconName; bg: string }[] = [
  { key: 'text', label: 'Message', sub: 'Email · SMS · Chat', icon: 'chatbubble-ellipses-outline', bg: Colors.pastel.lavender },
  { key: 'screenshot', label: 'Screenshot', sub: 'OCR upload', icon: 'image-outline', bg: Colors.pastel.mint },
  { key: 'audio', label: 'Audio', sub: 'Call transcript', icon: 'call-outline', bg: Colors.pastel.yellow },
  { key: 'url', label: 'Link', sub: 'Link check', icon: 'link-outline', bg: Colors.pastel.peach },
];

const TAB_KEYS: InputTab[] = ['text', 'screenshot', 'audio', 'url'];

const textChannels = [
  { key: 'email', label: 'Email', icon: 'mail-outline' as IconName },
  { key: 'sms', label: 'SMS', icon: 'chatbox-ellipses-outline' as IconName },
  { key: 'chat', label: 'WhatsApp / Chat', icon: 'logo-whatsapp' as IconName },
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

  // Optional `tab` param from the Home quick actions: preselects an input tab.
  // Only switches the visible tab; input state and the analyze flow are untouched.
  const { tab: tabParam, t: tabNonce } = useLocalSearchParams<{ tab?: string; t?: string }>();
  useEffect(() => {
    if (tabParam && (TAB_KEYS as string[]).includes(tabParam)) {
      setActiveTab(tabParam as InputTab);
    }
  }, [tabParam, tabNonce]);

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
        {textChannels.map((ch) => {
          const on = textChannel === ch.key;
          return (
            <TouchableOpacity
              key={ch.key}
              style={[styles.channelChip, on && styles.channelChipActive]}
              onPress={() => setTextChannel(ch.key)}
              activeOpacity={0.7}
            >
              <Ionicons name={ch.icon} size={13} color={on ? Colors.text.inverse : Colors.text.secondary} />
              <Text style={[styles.channelChipLabel, on && styles.channelChipLabelActive]}>
                {ch.label}
              </Text>
            </TouchableOpacity>
          );
        })}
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
            <View style={[styles.fileIconWrap, { backgroundColor: Colors.pastel.mint }]}>
              <Ionicons name="image-outline" size={20} color={Colors.text.primary} />
            </View>
            <Text style={styles.fileName} numberOfLines={1}>
              {imageAsset.filename}
            </Text>
            <TouchableOpacity
              onPress={() => setImageAsset(null)}
              style={styles.removeBtn}
            >
              <Ionicons name="close" size={16} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.uploadPlaceholder}>
            <View style={[styles.uploadIconWrap, { backgroundColor: Colors.pastel.mint }]}>
              <Ionicons name="cloud-upload-outline" size={24} color={Colors.text.primary} />
            </View>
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
            <View style={[styles.fileIconWrap, { backgroundColor: Colors.pastel.yellow }]}>
              <Ionicons name="musical-notes-outline" size={20} color={Colors.text.primary} />
            </View>
            <Text style={styles.fileName} numberOfLines={1}>
              Recording ready
            </Text>
            <TouchableOpacity
              onPress={() => setAudioUri(null)}
              style={styles.removeBtn}
            >
              <Ionicons name="close" size={16} color={Colors.danger} />
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={[styles.uploadArea, { minHeight: 80 }]}>
          <View style={styles.uploadPlaceholder}>
            <View style={[styles.uploadIconWrap, { backgroundColor: Colors.pastel.yellow }]}>
              <Ionicons name="mic-outline" size={24} color={Colors.text.primary} />
            </View>
            <Text style={styles.uploadTitle}>Use the Record button below</Text>
            <Text style={styles.uploadSubtitle}>MP3, M4A, WAV up to 25MB</Text>
          </View>
        </View>
      )}

      {/* Record / Stop button */}
      <TouchableOpacity
        style={[
          styles.recordButton,
          isRecording && { backgroundColor: Colors.danger },
        ]}
        onPress={toggleRecording}
        activeOpacity={0.7}
      >
        <View style={[styles.recordDot, isRecording && { backgroundColor: Colors.text.inverse }]} />
        <Text style={[styles.recordText, isRecording && { color: Colors.text.inverse }]}>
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
  // XAI verdict (output) — same fields and fallbacks as before
  // ---------------------------------------------------------------------------
  const renderVerdictContent = () => {
    if (!last) {
      return (
        <View style={vStyles.emptyWrap}>
          <View style={vStyles.emptyIcon}>
            <Ionicons name="shield-checkmark-outline" size={26} color={Colors.accent.secondary} />
          </View>
          <Text style={vStyles.emptyTitle}>No verdict yet</Text>
          <Text style={vStyles.emptyText}>
            Submit content to analyze. The explainable threat verdict — risk score,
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
      <View>
        {/* Risk score + verdict badge */}
        <View style={[vStyles.verdictCard, { backgroundColor: colors.muted }]}>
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
          <View style={vStyles.metaCard}>
            <Text style={vStyles.metaLabel}>Attack Vector</Text>
            <Text style={[vStyles.metaValue, { color: colors.main }]}>{attackType}</Text>
          </View>
          <View style={vStyles.metaCard}>
            <Text style={vStyles.metaLabel}>Channel</Text>
            <Text style={vStyles.metaValue}>{last?.inputType ?? '—'}</Text>
          </View>
        </View>

        {/* Highlighted manipulation triggers in analyzed content */}
        <Text style={vStyles.paneSectionTitle}>Manipulation Triggers</Text>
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

        <Text style={vStyles.paneSectionTitle}>Trigger Highlights in Content</Text>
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
            <Text style={vStyles.paneSectionTitle}>Why This Verdict</Text>
            <View style={vStyles.contentCard}>
              <Text style={vStyles.contentText}>{explanation}</Text>
            </View>
          </>
        ) : null}

        {/* Defense steps */}
        <Text style={vStyles.paneSectionTitle}>Defense Steps</Text>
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
      </View>
    );
  };

  const verdictHeader = (
    <View style={vStyles.paneHeader}>
      <View style={vStyles.paneHeaderIcon}>
        <Ionicons name="sparkles" size={15} color={Colors.text.inverse} />
      </View>
      <Text style={vStyles.paneHeaderTitle}>Explainable AI Threat Verdict</Text>
    </View>
  );

  // ---------------------------------------------------------------------------
  // Input pane
  // ---------------------------------------------------------------------------
  const inputBody = (
    <>
      <Text style={styles.paneTitle}>Scanner</Text>
      <Text style={styles.paneSubtitle}>Choose a channel and submit suspicious content</Text>

      {/* Hero card */}
      <View style={styles.heroCard}>
        <View style={styles.heroIcon}>
          <Ionicons name="sparkles" size={18} color={Colors.text.inverse} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.heroTitle}>Is this a scam?</Text>
          <Text style={styles.heroSub}>Paste anything, get an instant AI verdict</Text>
        </View>
      </View>

      {/* Input type tiles (same keys as before) */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>What do you want to check?</Text>
      </View>
      <View style={styles.segmentedControl}>
        {tabs.map((tab) => {
          const on = activeTab === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={[styles.segment, { backgroundColor: tab.bg }, on && styles.segmentActive]}
              onPress={() => setActiveTab(tab.key)}
              activeOpacity={0.8}
            >
              <View style={[styles.segmentIconWrap, on && styles.segmentIconWrapActive]}>
                <Ionicons name={tab.icon} size={18} color={on ? Colors.text.inverse : Colors.text.primary} />
              </View>
              <Text style={styles.segmentLabel}>{tab.label}</Text>
              <Text style={styles.segmentSub} numberOfLines={1}>{tab.sub}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Input Content */}
      <View style={styles.inputCard}>{renderContent()}</View>

      {/* Info Banner */}
      <View style={styles.infoBanner}>
        <Ionicons name="lock-closed-outline" size={15} color={Colors.accent.secondary} />
        <Text style={styles.infoText}>
          Your data is sent securely to the ShieldAI analysis server and never stored permanently.
        </Text>
      </View>
    </>
  );

  const ctaButton = (
    <TouchableOpacity
      style={[styles.ctaButton, !canAnalyze() && styles.ctaButtonDisabled]}
      onPress={handleAnalyze}
      activeOpacity={0.8}
      disabled={!canAnalyze()}
    >
      <Ionicons name="shield-checkmark" size={19} color={canAnalyze() ? Colors.text.inverse : Colors.text.muted} />
      <Text style={[styles.ctaText, !canAnalyze() && styles.ctaTextDisabled]}>
        Analyze Threat
      </Text>
    </TouchableOpacity>
  );

  // ---------------------------------------------------------------------------
  // Layout: split pane on desktop, one scrolling column on phones
  // ---------------------------------------------------------------------------
  if (isDesktop) {
    return (
      <KeyboardAvoidingView
        style={[styles.container, styles.containerRow]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={[styles.pane, styles.paneSplitLeft]}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, styles.scrollContentDesktop]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {inputBody}
          </ScrollView>
          <View style={styles.ctaContainer}>{ctaButton}</View>
        </View>

        <View style={styles.pane}>
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, styles.scrollContentDesktop]}
            showsVerticalScrollIndicator={false}
          >
            {verdictHeader}
            {renderVerdictContent()}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {inputBody}
        <View style={styles.mobileVerdict}>
          {verdictHeader}
          {renderVerdictContent()}
        </View>
      </ScrollView>

      {/* CTA Button - Fixed at bottom */}
      <View style={styles.ctaContainer}>{ctaButton}</View>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.md + 4,
    paddingBottom: Spacing.lg,
  },
  scrollContentDesktop: {
    padding: Spacing.lg,
    maxWidth: 680,
    width: '100%',
    alignSelf: 'center',
  },
  paneTitle: {
    fontSize: FontSize.xxl,
    fontWeight: '800',
    color: Colors.text.primary,
    marginTop: Spacing.xs,
  },
  paneSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginTop: 2,
    marginBottom: Spacing.md,
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
    backgroundColor: Colors.pastel.lavenderDeep,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  heroSub: {
    fontSize: FontSize.xs,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  sectionHeader: {
    marginBottom: Spacing.sm + 2,
  },
  sectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  segmentedControl: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  segment: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm + 4,
    paddingHorizontal: 4,
    borderRadius: BorderRadius.md,
    borderWidth: 2,
    borderColor: 'transparent',
    gap: 3,
  },
  segmentActive: {
    borderColor: Colors.accent.primary,
  },
  segmentIconWrap: {
    width: 36,
    height: 36,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  segmentIconWrapActive: {
    backgroundColor: Colors.accent.primary,
  },
  segmentLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  segmentSub: {
    fontSize: 9,
    color: Colors.text.secondary,
  },
  inputCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    ...Shadow.card,
  },
  tabContent: {},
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
    paddingVertical: Spacing.xs + 3,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.elevated,
  },
  channelChipActive: {
    backgroundColor: Colors.accent.primary,
  },
  channelChipLabel: {
    fontSize: FontSize.xs,
    fontWeight: '600',
    color: Colors.text.secondary,
  },
  channelChipLabelActive: {
    color: Colors.text.inverse,
  },
  inputLabel: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  inputHint: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginBottom: Spacing.md,
    lineHeight: 19,
  },
  textArea: {
    backgroundColor: Colors.bg.input,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: Colors.text.primary,
    minHeight: 170,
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
    borderRadius: BorderRadius.full,
    paddingHorizontal: Spacing.md + 2,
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
    padding: Spacing.lg,
  },
  uploadIconWrap: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm + 2,
  },
  uploadTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text.primary,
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
  fileIconWrap: {
    width: 40,
    height: 40,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
  recordButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.bg.elevated,
    borderRadius: BorderRadius.full,
    padding: Spacing.md - 2,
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
    borderRadius: BorderRadius.md,
    padding: Spacing.sm + 4,
    gap: Spacing.sm,
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.accent.secondary,
    lineHeight: 16,
  },
  mobileVerdict: {
    marginTop: Spacing.lg,
  },
  ctaContainer: {
    paddingHorizontal: Spacing.md + 4,
    paddingTop: Spacing.sm + 2,
    paddingBottom: Spacing.sm + 2,
    backgroundColor: Colors.bg.primary,
  },
  ctaButton: {
    flexDirection: 'row',
    backgroundColor: Colors.accent.primary,
    borderRadius: BorderRadius.full,
    paddingVertical: Spacing.md,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  ctaButtonDisabled: {
    backgroundColor: Colors.bg.card,
  },
  ctaText: {
    fontSize: FontSize.md,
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
    marginBottom: Spacing.md,
  },
  paneHeaderIcon: {
    width: 28,
    height: 28,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paneHeaderTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  paneSectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
  },
  emptyWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.lg,
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.secondaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm + 4,
  },
  emptyTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  emptyText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 19,
  },
  verdictCard: {
    borderRadius: BorderRadius.lg,
    padding: Spacing.md + 4,
  },
  verdictTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: Spacing.sm + 4,
  },
  scoreWrap: { alignItems: 'flex-end' },
  scoreValue: { fontSize: FontSize.hero, fontWeight: '800' },
  scoreLabel: { fontSize: FontSize.xs, color: Colors.text.secondary, marginTop: 2 },
  scoreTrack: {
    height: 8,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    overflow: 'hidden',
    marginBottom: Spacing.sm + 2,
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
    marginTop: Spacing.sm + 2,
  },
  metaCard: {
    flex: 1,
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
  },
  metaLabel: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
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
  },
  triggerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  triggerDot: { width: 8, height: 8, borderRadius: BorderRadius.full },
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
  },
  contentText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 22,
  },
  highlighted: {
    backgroundColor: Colors.dangerMuted,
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
    gap: Spacing.md,
  },
  recItem: { flexDirection: 'row', gap: Spacing.sm + 4 },
  recBullet: {
    width: 24,
    height: 24,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  recBulletText: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.text.inverse,
  },
  recText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text.primary,
    lineHeight: 21,
  },
});
