/**
 * ProjectNow design tokens (native). Mirrors ProjectNow-Design-System.md.
 * Dark only. This file and /theme are the only places raw values may live.
 */

export const colors = {
  bg: '#0B0B0C',
  surface: '#131314',
  /** `text` mixed into `bg`: cards and the tab bar, then controls on top of them. */
  raised: '#1B1B1B',
  raised2: '#2A2A29',
  hairline: 'rgba(244,241,236,0.10)',
  hairlineStrong: 'rgba(244,241,236,0.18)',
  text: '#F4F1EC',
  text2: '#A29E98',
  text3: '#8E8A84',
  ember: '#E2723B',
  emberSoft: 'rgba(226,114,59,0.12)',
  emberRing: 'rgba(226,114,59,0.35)',
  /** Reserved for Day 7 / Challenge-completion surfaces only. */
  dawn: '#F2D4B0',
  horizon1: '#16122B',
  horizon2: '#3B2438',
  /** Lowest edge of the sky. Text never sits on this stop. */
  horizon3: '#7A3F2E',
  plane: '#151117',
  /** Fades to `bg` without a grey edge. */
  bgClear: 'rgba(11,11,12,0)',
  transparent: 'transparent',
} as const;

export type ColorName = keyof typeof colors;

/** Keys mirror the design system's `space-N` tokens. */
export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
  12: 48,
  14: 56,
  16: 64,
  21: 84,
} as const;

export const radius = {
  field: 20,
  photo: 16,
  panel: 28,
  full: 999,
} as const;

export const layout = {
  gutter: spacing[5],
  headerHeight: 56,
  sectionPadding: spacing[16],
  tapTarget: 44,
  hairlineWidth: 1,
  control: { primary: 56, toggle: 44, pill: 36 },
  /** The floating tab bar. */
  tabBar: { height: 68, margin: 12 },
  focusRing: { width: 2, offset: 3 },
  icon: { size: 16, stroke: 1.3, tab: 22 },
  mark: {
    default: 30,
    minWidth: 24,
    wordmarkGap: 10,
    /** Wordmark font size as a fraction of the mark width. */
    wordmarkScale: 0.56,
    /** Day 0 sun ink. */
    sunsetOpacity: 0.28,
    hero: 200,
    /** Radial ember glow size as a multiple of the hero mark width. */
    heroGlowScale: 1.8,
    challenge: 120,
  },
  dayMarker: 28,
  disabledOpacity: 0.4,
} as const;

/** Longest name for a schedule or group. */
export const NAME_LENGTH = 40;

/** The website's sunrise. Only components/SunriseScene.tsx uses these. */
export const sunrise = {
  sky: [colors.bg, '#0D0C14', colors.horizon1, colors.horizon2, colors.horizon3],
  skyStops: [0, 0.3, 0.58, 0.82, 1],
  sun: ['#F4F1EC', '#EEE7DD', '#DDD0C0', '#C49A7C', '#B97A57'],
  sunStops: [0, 0.42, 0.66, 0.88, 1],
  walker: '#0C090C',
  ground: '#08070A',
  lamp: '#FFD6A0',
} as const;

/** Colours of the app tiles around the Focus Device, as on the website. */
export const tileColors = ['#5B7896', '#A65A68', '#5E8C6E', '#B48D52', '#7A649C', '#4F7F87'] as const;

/** The other gradient: hero and Challenge-complete surfaces. */
export const horizonGradient = [colors.bg, colors.horizon1, colors.horizon2, colors.horizon3] as const;

export const motion = {
  duration: {
    ui: 150,
    hover: 300,
    reveal: 900,
    scene: 1400,
    settle: 6000,
    countUp: 1200,
  },
  /** Cubic-bezier control points. No bounce, no overshoot, no springs. */
  easing: {
    ui: [0.4, 0, 0.2, 1],
    weight: [0.22, 1, 0.36, 1],
  },
  reveal: { distance: 12, stagger: 120, maxItems: 3 },
  nudge: 3,
} as const;

export const fontFamily = {
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
} as const;

interface FluidSize {
  min: number;
  max: number;
  /** Fraction of the window width, clamped to [min, max]. */
  vw: number;
}

export interface TypeSpec {
  size: number | FluidSize;
  /** Line height as a multiple of the font size. */
  lineHeight: number;
  weight: keyof typeof fontFamily;
  /** Letter spacing in em, converted to px per size. */
  tracking?: number;
  color: ColorName;
  uppercase?: boolean;
  tabular?: boolean;
}

export const typeScale = {
  h1: { size: { min: 44, max: 56, vw: 0.14 }, lineHeight: 1.1, weight: 'semibold', tracking: -0.045, color: 'text' },
  stat: { size: 72, lineHeight: 1, weight: 'semibold', tracking: -0.045, color: 'text', tabular: true },
  h2: { size: { min: 30, max: 32, vw: 0.08 }, lineHeight: 1.1, weight: 'semibold', tracking: -0.02, color: 'text' },
  h3: { size: 20, lineHeight: 1.3, weight: 'semibold', tracking: -0.01, color: 'text' },
  lede: { size: 18, lineHeight: 28 / 18, weight: 'medium', color: 'text2' },
  body: { size: 16, lineHeight: 24 / 16, weight: 'medium', color: 'text2' },
  label: { size: 14, lineHeight: 20 / 14, weight: 'semibold', color: 'text' },
  footnote: { size: 15, lineHeight: 22 / 15, weight: 'semibold', color: 'ember' },
  caption: { size: 13, lineHeight: 20 / 13, weight: 'medium', color: 'text2' },
  eyebrow: { size: 12, lineHeight: 16 / 12, weight: 'semibold', tracking: 0.08, color: 'ember', uppercase: true },
} as const satisfies Record<string, TypeSpec>;

export type TypeVariant = keyof typeof typeScale;
