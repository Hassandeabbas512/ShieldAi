export const dashboardStats = {
  totalAnalyses: 127,
  highRisk: 31,
  mediumRisk: 23,
  lowRisk: 73,
  safePercentage: 89,
  lastScanDate: '2026-08-21T14:32:00Z',
};

export const recentActivity = [
  {
    id: '1',
    date: '2026-08-21T14:32:00Z',
    inputType: 'text' as const,
    threatLevel: 'high' as const,
    summary: 'Suspicious bank verification email detected',
    attackType: 'Bank Impersonation',
  },
  {
    id: '2',
    date: '2026-08-21T11:15:00Z',
    inputType: 'url' as const,
    threatLevel: 'medium' as const,
    summary: 'Potentially misleading URL with typosquatting',
    attackType: 'Phishing Link',
  },
  {
    id: '3',
    date: '2026-08-20T18:45:00Z',
    inputType: 'screenshot' as const,
    threatLevel: 'low' as const,
    summary: 'Legitimate promotional email from verified sender',
    attackType: 'None Detected',
  },
];
