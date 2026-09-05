import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Colors, Spacing, FontSize, BorderRadius } from '../src/theme/colors';

type Language = 'en' | 'ur';

export default function SettingsScreen() {
  const router = useRouter();
  const [pushNotifications, setPushNotifications] = useState(true);
  const [saveHistory, setSaveHistory] = useState(true);
  const [language, setLanguage] = useState<Language>('en');
  const [languagePickerOpen, setLanguagePickerOpen] = useState(false);

  const languages: { key: Language; label: string; native: string }[] = [
    { key: 'en', label: 'English', native: 'English' },
    { key: 'ur', label: 'Urdu', native: 'اردو' },
  ];

  const selectedLang = languages.find((l) => l.key === language);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Profile Header */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>🛡️</Text>
        </View>
        <View>
          <Text style={styles.profileName}>Security Analyst</Text>
          <Text style={styles.profileRole}>ShieldAI v1.0.0</Text>
        </View>
      </View>

      {/* ---- Notifications Section ---- */}
      <Text style={styles.sectionLabel}>NOTIFICATIONS</Text>
      <View style={styles.sectionCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingIcon}>🔔</Text>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Push Notifications</Text>
              <Text style={styles.settingDesc}>
                Get alerts for new threat intelligence updates
              </Text>
            </View>
          </View>
          <Switch
            value={pushNotifications}
            onValueChange={setPushNotifications}
            trackColor={{ false: Colors.bg.elevated, true: Colors.accent.primaryMuted }}
            thumbColor={pushNotifications ? Colors.accent.primary : Colors.text.muted}
          />
        </View>
      </View>

      {/* ---- Data & Storage Section ---- */}
      <Text style={styles.sectionLabel}>DATA & STORAGE</Text>
      <View style={styles.sectionCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingIcon}>💾</Text>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Save History Locally</Text>
              <Text style={styles.settingDesc}>
                Store analysis results on your device
              </Text>
            </View>
          </View>
          <Switch
            value={saveHistory}
            onValueChange={setSaveHistory}
            trackColor={{ false: Colors.bg.elevated, true: Colors.accent.primaryMuted }}
            thumbColor={saveHistory ? Colors.accent.primary : Colors.text.muted}
          />
        </View>

        <View style={styles.divider} />

        {/* Language Selector */}
        <TouchableOpacity
          style={styles.settingRow}
          onPress={() => setLanguagePickerOpen(!languagePickerOpen)}
          activeOpacity={0.7}
        >
          <View style={styles.settingInfo}>
            <Text style={styles.settingIcon}>🌐</Text>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Primary Analysis Language</Text>
              <Text style={styles.settingDesc}>
                Language for NLP analysis and OCR
              </Text>
            </View>
          </View>
          <View style={styles.langChip}>
            <Text style={styles.langChipText}>
              {selectedLang?.label} {languagePickerOpen ? '▲' : '▼'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Language Options Dropdown */}
        {languagePickerOpen && (
          <View style={styles.langOptions}>
            {languages.map((lang) => (
              <TouchableOpacity
                key={lang.key}
                style={[
                  styles.langOption,
                  language === lang.key && styles.langOptionActive,
                ]}
                onPress={() => {
                  setLanguage(lang.key);
                  setLanguagePickerOpen(false);
                }}
                activeOpacity={0.7}
              >
                <View>
                  <Text
                    style={[
                      styles.langOptionText,
                      language === lang.key && styles.langOptionTextActive,
                    ]}
                  >
                    {lang.label}
                  </Text>
                  <Text style={styles.langOptionNative}>{lang.native}</Text>
                </View>
                {language === lang.key && (
                  <Text style={styles.checkmark}>✓</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </View>

      {/* ---- Privacy & Data Section ---- */}
      <Text style={styles.sectionLabel}>PRIVACY & DATA</Text>
      <View style={styles.sectionCard}>
        <View style={styles.privacyItem}>
          <View style={styles.privacyHeader}>
            <Text style={styles.privacyIcon}>🔐</Text>
            <Text style={styles.privacyTitle}>On-Device Processing</Text>
          </View>
          <Text style={styles.privacyText}>
            All NLP inference, OCR, and audio processing is designed to run securely on-device. 
            Your content is never uploaded to external servers for analysis.
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.privacyItem}>
          <View style={styles.privacyHeader}>
            <Text style={styles.privacyIcon}>🗑️</Text>
            <Text style={styles.privacyTitle}>Data Retention</Text>
          </View>
          <Text style={styles.privacyText}>
            Analysis history is stored locally on your device only. You can clear all data at any 
            time. No personal data is collected or shared with third parties.
          </Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.privacyItem}>
          <View style={styles.privacyHeader}>
            <Text style={styles.privacyIcon}>🛡️</Text>
            <Text style={styles.privacyTitle}>Secure Architecture</Text>
          </View>
          <Text style={styles.privacyText}>
            ShieldAI uses end-to-end encryption for any cloud-based threat intelligence updates. 
            Model weights and detection patterns are verified with cryptographic signatures.
          </Text>
        </View>
      </View>

      {/* ---- About Section ---- */}
      <Text style={styles.sectionLabel}>ABOUT</Text>
      <View style={styles.sectionCard}>
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>Version</Text>
          <Text style={styles.aboutValue}>1.0.0 (Build 1)</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>SDK</Text>
          <Text style={styles.aboutValue}>Expo SDK 57</Text>
        </View>
        <View style={styles.divider} />
        <View style={styles.aboutRow}>
          <Text style={styles.aboutLabel}>Platform</Text>
          <Text style={styles.aboutValue}>React Native 0.86</Text>
        </View>
      </View>

      {/* Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          ShieldAI — AI-Powered Social Engineering Detection
        </Text>
        <Text style={styles.footerCopyright}>© 2026 Final Year Project</Text>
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
  // Profile Card
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: Colors.accent.primary,
  },
  avatarText: {
    fontSize: 28,
  },
  profileName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  profileRole: {
    fontSize: FontSize.sm,
    color: Colors.text.muted,
    marginTop: 2,
  },
  // Section Labels
  sectionLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.text.muted,
    letterSpacing: 1,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  // Section Card
  sectionCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
  },
  // Setting Rows
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.md,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: Spacing.sm + 4,
    marginRight: Spacing.sm,
  },
  settingIcon: {
    fontSize: 22,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: FontSize.md,
    fontWeight: '600',
    color: Colors.text.primary,
  },
  settingDesc: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 2,
    lineHeight: 16,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.border,
    marginHorizontal: Spacing.md,
  },
  // Language Selector
  langChip: {
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  langChipText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    fontWeight: '500',
  },
  langOptions: {
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm + 4,
    borderRadius: BorderRadius.sm,
    backgroundColor: Colors.bg.elevated,
  },
  langOptionActive: {
    backgroundColor: Colors.accent.primaryMuted,
    borderWidth: 1,
    borderColor: Colors.accent.primary,
  },
  langOptionText: {
    fontSize: FontSize.md,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  langOptionTextActive: {
    color: Colors.accent.primary,
    fontWeight: '700',
  },
  langOptionNative: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  checkmark: {
    fontSize: FontSize.lg,
    color: Colors.accent.primary,
    fontWeight: '700',
  },
  // Privacy Section
  privacyItem: {
    padding: Spacing.md,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  privacyIcon: {
    fontSize: 18,
  },
  privacyTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  privacyText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 21,
  },
  // About Section
  aboutRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: Spacing.md,
  },
  aboutLabel: {
    fontSize: FontSize.md,
    color: Colors.text.secondary,
  },
  aboutValue: {
    fontSize: FontSize.md,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  // Footer
  footer: {
    alignItems: 'center',
    paddingVertical: Spacing.lg,
  },
  footerText: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginBottom: 4,
  },
  footerCopyright: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
  },
});
