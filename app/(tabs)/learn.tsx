import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { Colors, Spacing, FontSize, BorderRadius } from '../../src/theme/colors';

// Enable LayoutAnimation on Android
if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

interface ThreatInfo {
  icon: string;
  title: string;
  subtitle: string;
  color: string;
  definition: string;
  warningSigns: string[];
  examples: string[];
  protection: string[];
}

const threats: ThreatInfo[] = [
  {
    icon: '🎣',
    title: 'Phishing',
    subtitle: 'Email-Based Deception',
    color: Colors.danger,
    definition:
      'Phishing is a social engineering attack where malicious actors send fraudulent emails designed to trick recipients into revealing sensitive information, clicking malicious links, or downloading malware.',
    warningSigns: [
      'Sender address doesn\'t match the claimed organization',
      'Generic greetings like "Dear Customer" instead of your name',
      'Urgent language demanding immediate action',
      'Suspicious links or attachments',
      'Spelling and grammar errors in the message',
    ],
    examples: [
      '"Your account has been compromised. Click here to verify your identity within 24 hours."',
      '"You have an unclaimed tax refund. Enter your banking details to receive payment."',
    ],
    protection: [
      'Always verify sender email addresses carefully',
      'Hover over links before clicking to check the actual URL',
      'Never provide passwords or sensitive data via email',
      'Enable multi-factor authentication on all accounts',
    ],
  },
  {
    icon: '📞',
    title: 'Vishing',
    subtitle: 'Voice Call Attacks',
    color: Colors.warning,
    definition:
      'Vishing (Voice Phishing) uses phone calls to deceive victims into sharing personal information, financial details, or granting remote access to their devices. Attackers often spoof caller IDs to appear legitimate.',
    warningSigns: [
      'Unsolicited calls claiming to be from your bank or government',
      'Caller requests sensitive information (SSN, passwords, PINs)',
      'Threats of legal action or account suspension',
      'Requests to install remote access software',
      'Pressure to make immediate decisions',
    ],
    examples: [
      '"This is the IRS. You owe back taxes and a warrant will be issued unless you pay immediately."',
      '"This is Microsoft Support. We\'ve detected malware on your computer and need remote access to fix it."',
    ],
    protection: [
      'Hang up and call the organization directly using their official number',
      'Never give out personal information to unsolicited callers',
      'Be wary of caller ID — it can be spoofed',
      'Register your number on the Do Not Call list',
    ],
  },
  {
    icon: '💬',
    title: 'Smishing',
    subtitle: 'SMS & Text Attacks',
    color: '#8B5CF6',
    definition:
      'Smishing (SMS Phishing) uses text messages to lure victims into clicking malicious links, calling fraudulent numbers, or providing personal information. These attacks exploit the trust and urgency associated with text messages.',
    warningSigns: [
      'Unexpected texts from unknown numbers with links',
      'Messages claiming package delivery issues',
      'Texts requesting you to verify account information',
      'Messages with shortened or suspicious URLs',
      'Unsolicited prize or reward notifications',
    ],
    examples: [
      '"Your package could not be delivered. Schedule re-delivery: [suspicious link]"',
      '"Your bank account has been locked. Tap here to unlock: [malicious URL]"',
    ],
    protection: [
      'Never click links in unexpected text messages',
      'Verify delivery status through official carrier apps',
      'Block and report spam text numbers',
      'Contact your bank through official channels if concerned',
    ],
  },
  {
    icon: '💼',
    title: 'Business Email Compromise',
    subtitle: 'Corporate Fraud (BEC)',
    color: Colors.accent.secondary,
    definition:
      'BEC is a sophisticated attack targeting businesses that conduct wire transfers or have suppliers abroad. Attackers compromise or impersonate executive email accounts to authorize fraudulent financial transactions.',
    warningSigns: [
      'Email from executive requesting urgent wire transfer',
      'Changes to established payment procedures',
      'Requests to keep the transaction confidential',
      'Slight variations in email addresses or domain names',
      'Pressure to bypass normal approval processes',
    ],
    examples: [
      '"Hi, I need you to wire $45,000 to this new vendor account before end of business today. This is confidential. - CEO"',
      '"Our supplier has changed their banking details. Please update the payment information for the next invoice."',
    ],
    protection: [
      'Verify wire transfer requests via phone or in-person confirmation',
      'Implement multi-person approval for financial transactions',
      'Train employees on BEC red flags',
      'Use email authentication (DMARC, SPF, DKIM)',
    ],
  },
  {
    icon: '🎭',
    title: 'Pretexting',
    subtitle: 'Fabricated Scenarios',
    color: Colors.accent.primary,
    definition:
      'Pretexting involves creating a fabricated scenario (pretext) to engage a victim and gain their trust. The attacker assumes a false identity — such as a coworker, IT support, or authority figure — to manipulate the target into divulging information or performing actions.',
    warningSigns: [
      'Someone you don\'t recognize claims to need help urgently',
      'Requests for information they should already have access to',
      'Unusual verification requests from "IT support"',
      'Stories that seem designed to build sympathy or trust',
      'Requests that bypass normal security protocols',
    ],
    examples: [
      '"Hi, I\'m from the IT department. We\'re doing a security audit and need your login credentials to verify your account."',
      '"I\'m a new employee and locked out of my account. Can you let me use your computer to send an urgent email?"',
    ],
    protection: [
      'Always verify the identity of anyone requesting sensitive information',
      'Follow established verification protocols — never bypass them',
      'Be skeptical of unsolicited requests, especially urgent ones',
      'Report suspicious requests to your security team',
    ],
  },
];

const securityTips = [
  {
    tip: 'Always verify unexpected requests through a separate communication channel before taking action.',
    category: 'Verification',
  },
  {
    tip: 'Enable multi-factor authentication (MFA) on all accounts. Even if a password is compromised, MFA provides an additional layer of security.',
    category: 'Authentication',
  },
  {
    tip: 'Legitimate organizations will never ask for your password, PIN, or full credit card number via email, phone, or text.',
    category: 'Awareness',
  },
];

function ExpandableCard({ threat }: { threat: ThreatInfo }) {
  const [expanded, setExpanded] = useState(false);

  const toggle = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded(!expanded);
  };

  return (
    <TouchableOpacity
      style={[styles.card, expanded && { borderColor: threat.color }]}
      onPress={toggle}
      activeOpacity={0.8}
    >
      {/* Card Header */}
      <View style={styles.cardHeader}>
        <View style={[styles.cardIconContainer, { backgroundColor: `${threat.color}20` }]}>
          <Text style={styles.cardIcon}>{threat.icon}</Text>
        </View>
        <View style={styles.cardTitleContainer}>
          <Text style={styles.cardTitle}>{threat.title}</Text>
          <Text style={styles.cardSubtitle}>{threat.subtitle}</Text>
        </View>
        <Text style={styles.chevron}>{expanded ? '▲' : '▼'}</Text>
      </View>

      {/* Expanded Content */}
      {expanded && (
        <View style={styles.expandedContent}>
          {/* Definition */}
          <Text style={styles.definition}>{threat.definition}</Text>

          {/* Warning Signs */}
          <View style={styles.subsection}>
            <View style={styles.subsectionHeader}>
              <Text style={styles.subsectionIcon}>⚠️</Text>
              <Text style={styles.subsectionTitle}>Warning Signs</Text>
            </View>
            {threat.warningSigns.map((sign, idx) => (
              <View key={idx} style={styles.bulletItem}>
                <View style={[styles.bulletDot, { backgroundColor: Colors.warning }]} />
                <Text style={styles.bulletText}>{sign}</Text>
              </View>
            ))}
          </View>

          {/* Real-World Examples */}
          <View style={styles.subsection}>
            <View style={styles.subsectionHeader}>
              <Text style={styles.subsectionIcon}>💡</Text>
              <Text style={styles.subsectionTitle}>Real-World Examples</Text>
            </View>
            {threat.examples.map((example, idx) => (
              <View key={idx} style={styles.exampleCard}>
                <Text style={styles.exampleText}>{example}</Text>
              </View>
            ))}
          </View>

          {/* How to Protect Yourself */}
          <View style={styles.subsection}>
            <View style={styles.subsectionHeader}>
              <Text style={styles.subsectionIcon}>🛡️</Text>
              <Text style={styles.subsectionTitle}>How to Protect Yourself</Text>
            </View>
            {threat.protection.map((tip, idx) => (
              <View key={idx} style={styles.bulletItem}>
                <View style={[styles.bulletDot, { backgroundColor: Colors.accent.primary }]} />
                <Text style={styles.bulletText}>{tip}</Text>
              </View>
            ))}
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
}

export default function LearnScreen() {
  const todayTip = securityTips[Math.floor(Date.now() / 86400000) % securityTips.length];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Security Tip of the Day */}
      <View style={styles.tipBanner}>
        <View style={styles.tipHeader}>
          <Text style={styles.tipIcon}>💡</Text>
          <View>
            <Text style={styles.tipTitle}>Security Tip of the Day</Text>
            <Text style={styles.tipCategory}>{todayTip.category}</Text>
          </View>
        </View>
        <Text style={styles.tipText}>{todayTip.tip}</Text>
      </View>

      {/* Section Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Threat Awareness Hub</Text>
        <Text style={styles.sectionSubtitle}>
          Tap any card to learn about common attack vectors
        </Text>
      </View>

      {/* Expandable Cards */}
      <View style={styles.cardsContainer}>
        {threats.map((threat, index) => (
          <ExpandableCard key={index} threat={threat} />
        ))}
      </View>

      {/* Bottom CTA */}
      <View style={styles.bottomCta}>
        <Text style={styles.bottomCtaIcon}>🎓</Text>
        <Text style={styles.bottomCtaTitle}>Stay Informed, Stay Safe</Text>
        <Text style={styles.bottomCtaText}>
          Understanding social engineering tactics is your first line of defense. 
          Use ShieldAI to analyze suspicious content in real-time.
        </Text>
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
  // Tip Banner
  tipBanner: {
    backgroundColor: Colors.accent.secondaryMuted,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
    marginBottom: Spacing.lg,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
    marginBottom: Spacing.md,
  },
  tipIcon: {
    fontSize: 28,
  },
  tipTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.accent.secondary,
  },
  tipCategory: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  tipText: {
    fontSize: FontSize.md,
    color: Colors.text.primary,
    lineHeight: 24,
  },
  // Section Header
  sectionHeader: {
    marginBottom: Spacing.lg,
  },
  sectionTitle: {
    fontSize: FontSize.xl,
    fontWeight: '700',
    color: Colors.text.primary,
    marginBottom: Spacing.xs,
  },
  sectionSubtitle: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
  },
  // Cards
  cardsContainer: {
    gap: Spacing.sm + 4,
    marginBottom: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.bg.card,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm + 4,
  },
  cardIconContainer: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardIcon: {
    fontSize: 22,
  },
  cardTitleContainer: {
    flex: 1,
  },
  cardTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  cardSubtitle: {
    fontSize: FontSize.xs,
    color: Colors.text.muted,
    marginTop: 2,
  },
  chevron: {
    fontSize: 12,
    color: Colors.text.muted,
  },
  // Expanded Content
  expandedContent: {
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  definition: {
    fontSize: FontSize.md,
    color: Colors.text.secondary,
    lineHeight: 24,
    marginBottom: Spacing.lg,
  },
  subsection: {
    marginBottom: Spacing.lg,
  },
  subsectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.sm + 4,
  },
  subsectionIcon: {
    fontSize: 16,
  },
  subsectionTitle: {
    fontSize: FontSize.md,
    fontWeight: '700',
    color: Colors.text.primary,
  },
  bulletItem: {
    flexDirection: 'row',
    gap: Spacing.sm + 4,
    marginBottom: Spacing.sm,
    paddingRight: Spacing.sm,
  },
  bulletDot: {
    width: 6,
    height: 6,
    borderRadius: BorderRadius.full,
    marginTop: 7,
  },
  bulletText: {
    flex: 1,
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 20,
  },
  exampleCard: {
    backgroundColor: Colors.bg.elevated,
    borderRadius: BorderRadius.sm,
    padding: Spacing.sm + 4,
    marginBottom: Spacing.sm,
    borderLeftWidth: 3,
    borderLeftColor: Colors.warning,
  },
  exampleText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    lineHeight: 20,
    fontStyle: 'italic',
  },
  // Bottom CTA
  bottomCta: {
    alignItems: 'center',
    backgroundColor: Colors.accent.primaryMuted,
    borderRadius: BorderRadius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(0, 212, 170, 0.3)',
  },
  bottomCtaIcon: {
    fontSize: 32,
    marginBottom: Spacing.sm,
  },
  bottomCtaTitle: {
    fontSize: FontSize.lg,
    fontWeight: '700',
    color: Colors.accent.primary,
    marginBottom: Spacing.sm,
  },
  bottomCtaText: {
    fontSize: FontSize.sm,
    color: Colors.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
});
