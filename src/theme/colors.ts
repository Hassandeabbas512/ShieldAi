/**
 * ShieldAI theme: light and neutral.
 *
 * Every key from the previous dark theme is kept (same names), so all
 * existing screens keep compiling; only the values changed. New keys
 * (pastel, shadow) are additive.
 */

export const Colors = {
  bg: {
    primary: '#F4F4F2', // light grey page background
    card: '#FFFFFF',
    elevated: '#F0F0ED', // soft fills: tracks, inactive chips, icon wells
    input: '#F7F7F5',
  },
  accent: {
    primary: '#161616', // main buttons, active items
    secondary: '#2F55C4', // links, info
    primaryMuted: '#ECECE8',
    secondaryMuted: '#E8EDFA',
  },
  danger: '#C8373C',
  dangerMuted: '#FBE9E8',
  warning: '#A86A12',
  warningMuted: '#FBF1DD',
  success: '#23845A',
  successMuted: '#E4F3EB',
  text: {
    primary: '#161616',
    secondary: '#55524D',
    muted: '#8E8A84',
    inverse: '#FFFFFF',
  },
  border: '#E4E3DF',
  tabBar: {
    bg: '#FFFFFF',
    active: '#161616',
    inactive: '#8E8A84',
  },
  /**
   * Soft tints. Kept under the old names so every screen keeps compiling,
   * but toned down to near-neutral for a plain, professional look.
   */
  pastel: {
    lavender: '#EEF0F6',
    lavenderDeep: '#E6E9F3',
    peach: '#F3F1EC',
    yellow: '#F5F1E4',
    mint: '#ECF3EF',
    rose: '#F7EDEC',
  },
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const FontSize = {
  xs: 11,
  sm: 13,
  md: 15,
  lg: 18,
  xl: 22,
  xxl: 28,
  hero: 34,
};

export const BorderRadius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 18,
  full: 999,
};

/** Card outline: a thin border instead of drop shadows. */
export const Shadow = {
  card: {
    borderWidth: 1,
    borderColor: '#E4E3DF',
  },
};
