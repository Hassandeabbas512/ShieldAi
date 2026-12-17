/**
 * ShieldAI theme — light, warm, pastel.
 *
 * Every key from the previous dark theme is kept (same names), so all
 * existing screens keep compiling; only the values changed. New keys
 * (pastel, shadow) are additive.
 */

export const Colors = {
  bg: {
    primary: '#EFEAE4', // warm beige page background
    card: '#FFFFFF', // white rounded cards
    elevated: '#F5F1EC', // soft fills: tracks, inactive chips
    input: '#F7F4F0', // text inputs inside cards
  },
  accent: {
    primary: '#151515', // black: main buttons, active pills
    secondary: '#5B5FD6', // indigo: links, info
    primaryMuted: '#ECE7E1',
    secondaryMuted: '#E4E5FC',
  },
  danger: '#D93F44',
  dangerMuted: '#FCE4E3',
  warning: '#B7791F',
  warningMuted: '#FBF0CF',
  success: '#2E9467',
  successMuted: '#DDF2E7',
  text: {
    primary: '#161616',
    secondary: '#5E5953',
    muted: '#9C958E',
    inverse: '#FFFFFF',
  },
  border: '#ECE6DF',
  tabBar: {
    bg: '#FFFFFF',
    active: '#151515',
    inactive: '#9C958E',
  },
  /** Pastel tile colours, as in the reference design. */
  pastel: {
    lavender: '#D8DBFB',
    lavenderDeep: '#B9BEF8',
    peach: '#EFE3D4',
    yellow: '#F1DF8C',
    mint: '#CBE9DF',
    rose: '#F6DCDC',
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
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  full: 999,
};

/** Soft card shadow (iOS/web) + elevation (Android). */
export const Shadow = {
  card: {
    shadowColor: '#5A4A3A',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
};
