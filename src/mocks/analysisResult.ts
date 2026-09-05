export type ThreatLevel = 'high' | 'medium' | 'low';
export type InputType = 'text' | 'screenshot' | 'audio' | 'url';

export interface Technique {
  name: string;
  description: string;
}

export interface AnalysisResult {
  id: string;
  threatLevel: ThreatLevel;
  confidenceScore: number;
  attackType: string;
  techniques: Technique[];
  explanation: string;
  recommendations: string[];
  inputType: InputType;
  timestamp: string;
  summary: string;
}

export const mockHighRiskResult: AnalysisResult = {
  id: 'result-001',
  threatLevel: 'high',
  confidenceScore: 94,
  attackType: 'Bank Impersonation',
  techniques: [
    {
      name: 'Authority',
      description: 'The message impersonates a trusted financial institution to gain compliance.',
    },
    {
      name: 'Urgency',
      description: 'Creates time pressure by claiming the account will be suspended within 24 hours.',
    },
    {
      name: 'Fear',
      description: 'Threatens negative consequences (account closure, fund loss) to prompt immediate action.',
    },
  ],
  explanation:
    'This message exhibits multiple high-confidence indicators of a social engineering attack. The sender impersonates a well-known bank and uses urgency-based language to pressure the recipient into clicking a malicious link. The URL domain does not match the official bank domain, and the email headers show signs of spoofing. The request for sensitive account credentials via email is a strong indicator of credential harvesting.',
  recommendations: [
    'Do NOT click any links in this message.',
    'Do NOT provide any personal or financial information.',
    'Contact your bank directly using the official phone number on their website.',
    'Report this email as phishing to your email provider.',
    'If you have already clicked the link, change your banking passwords immediately and enable two-factor authentication.',
  ],
  inputType: 'text',
  timestamp: '2026-08-21T14:32:00Z',
  summary: 'Suspicious bank verification email detected',
};

export const mockMediumRiskResult: AnalysisResult = {
  id: 'result-002',
  threatLevel: 'medium',
  confidenceScore: 67,
  attackType: 'Phishing Link',
  techniques: [
    {
      name: 'Deception',
      description: 'The URL uses typosquatting to mimic a legitimate domain.',
    },
    {
      name: 'Curiosity',
      description: 'The link promises exclusive content to entice clicks.',
    },
  ],
  explanation:
    'The submitted URL contains characteristics commonly associated with phishing attempts. The domain uses a subtle character substitution (typosquatting) to appear similar to a legitimate website. While the page content appears functional, the SSL certificate is self-signed and the domain was registered very recently.',
  recommendations: [
    'Avoid entering any credentials on this website.',
    'Verify the URL carefully — check for subtle misspellings.',
    'Use a URL scanner service for a second opinion.',
    'If received via email, check the sender\'s address for legitimacy.',
  ],
  inputType: 'url',
  timestamp: '2026-08-21T11:15:00Z',
  summary: 'Potentially misleading URL with typosquatting',
};

export const mockLowRiskResult: AnalysisResult = {
  id: 'result-003',
  threatLevel: 'low',
  confidenceScore: 12,
  attackType: 'None Detected',
  techniques: [],
  explanation:
    'The analyzed content appears to be a legitimate promotional email from a verified sender. The domain matches the official company domain, DKIM and SPF records are valid, and the content does not contain manipulative language patterns or suspicious links.',
  recommendations: [
    'This content appears safe, but always remain vigilant.',
    'Verify unexpected offers or promotions independently.',
    'Keep your email security settings up to date.',
  ],
  inputType: 'screenshot',
  timestamp: '2026-08-20T18:45:00Z',
  summary: 'Legitimate promotional email from verified sender',
};
