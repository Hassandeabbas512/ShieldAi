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
import { Ionicons } from '@expo/vector-icons';
import { Colors, Spacing, FontSize, BorderRadius, Shadow } from '../src/theme/colors';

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
          <Ionicons name="shield-checkmark" size={26} color={Colors.text.inverse} />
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
            <View style={[styles.settingIcon, { backgroundColor: Colors.pastel.lavender }]}>
              <Ionicons name="notifications-outline" size={18} color={Colors.text.primary} />
            </View>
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
            trackColor={{ false: Colors.border, true: Colors.accent.primary }}
            thumbColor={Colors.bg.card}
          />
        </View>
      </View>

      {/* ---- Data & Storage Section ---- */}
      <Text style={styles.sectionLabel}>DATA & STORAGE</Text>
      <View style={styles.sectionCard}>
        <View style={styles.settingRow}>
          <View style={styles.settingInfo}>
            <View style={[styles.settingIcon, { backgroundColor: Colors.pastel.mint }]}>
              <Ionicons name="save-outline" size={18} color={Colors.text.primary} />
            </View>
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
            trackColor={{ false: Colors.border, true: Colors.accent.primary }}
            thumbColor={Colors.bg.card}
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
            <View style={[styles.settingIcon, { backgroundColor: Colors.pastel.peach }]}>
              <Ionicons name="globe-outline" size={18} color={Colors.text.primary} />
            </View>
            <View style={styles.settingText}>
              <Text style={styles.settingTitle}>Primary Analysis Language</Text>
              <Text style={styles.settingDesc}>
                Language for NLP analysis and OCR
              </Text>
            </View>
          </View>
          <View style={styles.langChip}>
            <Text style={styles.langChipText}>
              {selectedLang?.label}
            </Text>
            <Ionicons
              name={languagePickerOpen ? 'chevron-up' : 'chevron-down'}
              size={13}
              color={Colors.text.secondary}
            />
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
                  <Ionicons name="checkmark-circle" size={20} color={Colors.accent.primary} />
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
            <View style={[styles.privacyIcon, { backgroundColor: Colors.pastel.lavender }]}>
              <Ionicons name="lock-closed-outline" size={16} color={Colors.text.primary} />
            </View>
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
            <View style={[styles.privacyIcon, { backgroundColor: Colors.pastel.rose }]}>
              <Ionicons name="trash-outline" size={16} color={Colors.text.primary} />
            </View>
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
            <View style={[styles.privacyIcon, { backgroundColor: Colors.pastel.mint }]}>
              <Ionicons name="shield-checkmark-outline" size={16} color={Colors.text.primary} />
            </View>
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
    padding: Spacing.md + 4,
    paddingBottom: Spacing.xxl + Spacing.lg,
  },
  // Profile Card
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.pastel.lavenderDeep,
    borderRadius: BorderRadius.xl,
    padding: Spacing.md + 4,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.accent.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  profileRole: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    marginTop: 2,
  },
  // Section Labels
  sectionLabel: {
    fontSize: FontSize.xs,
    fontWeight: '700',
    color: Colors.text.muted,
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.sm,
  },
  // Section Card
  sectionCard: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.lg,
    marginBottom: Spacing.lg,
    overflow: 'hidden',
    ...Shadow.card,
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
    width: 38,
    height: 38,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: Spacing.sm + 4,
    paddingVertical: 6,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.bg.elevated,
  },
  langChipText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    fontWeight: '600',
  },
  langOptions: {
    padding: Spacing.sm,
    paddingTop: 0,
    gap: Spacing.xs + 2,
  },
  langOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.sm + 4,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.bg.elevated,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  langOptionActive: {
    backgroundColor: Colors.bg.card,
    borderColor: Colors.accent.primary,
  },
  langOptionText: {
    fontSize: FontSize.md,
    color: Colors.text.primary,
    fontWeight: '500',
  },
  langOptionTextActive: {
    fontWeight: '700',
  },
  langOptionNative: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  // Privacy Section
  privacyItem: {
    padding: Spacing.md,
  },
  privacyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 2,
    marginBottom: Spacing.sm,
  },
  privacyIcon: {
    width: 32,
    height: 32,
    borderRadius: BorderRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
    fontWeight: '600',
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
