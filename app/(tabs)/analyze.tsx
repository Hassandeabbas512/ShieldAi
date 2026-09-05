import React, { useState } from 'react';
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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/theme/colors';

type InputTab = 'text' | 'screenshot' | 'audio' | 'url';

const tabs: { key: InputTab; label: string; icon: string }[] = [
  { key: 'text', label: 'Text', icon: '📝' },
  { key: 'screenshot', label: 'Image', icon: '📸' },
  { key: 'audio', label: 'Audio', icon: '🎤' },
  { key: 'url', label: 'URL', icon: '🔗' },
];

export default function AnalyzeScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<InputTab>('text');
  const [textInput, setTextInput] = useState('');
  const [urlInput, setUrlInput] = useState('');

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
      <TextInput
        style={styles.textArea}
        multiline
        numberOfLines={8}
        placeholder="Paste the suspicious message here..."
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
              <Text
                style={[
                  styles.segmentLabel,
                  activeTab === tab.key && styles.segmentLabelActive,
                ]}
              >
                {tab.label}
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

      {/* CTA Button - Fixed at bottom */}
      <View style={styles.ctaContainer}>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: 4,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segment: {
    flex: 1,
    flexDirection: 'column',
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.sm,
    gap: 4,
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
    fontWeight: '600',
    color: Colors.text.muted,
    letterSpacing: 0.3,
  },
  segmentLabelActive: {
    color: Colors.accent.primary,
  },
  tabContent: {
    marginBottom: Spacing.lg,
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
