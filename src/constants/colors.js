/**
 * Color palette for Interval Runner.
 * Each workout phase gets a distinct, energetic hue so users can
 * identify their current phase at a glance — even in motion.
 */

/** Primary background color per phase */
export const PHASE_COLORS = {
  idle: '#0A0A1A',
  warmup: '#FF8C42',   // energetic orange
  run: '#FF2D55',      // vivid red-pink
  walk: '#0A84FF',     // calm blue
  cooldown: '#5E5CE6', // purple
  finished: '#30D158', // green celebration
};

/** Darker shade for gradient bottom / accents */
export const PHASE_DARK_COLORS = {
  idle: '#050510',
  warmup: '#C2621E',
  run: '#B5001E',
  walk: '#0055CC',
  cooldown: '#3A38A0',
  finished: '#1A8C3A',
};

/** Human-readable phase labels */
export const PHASE_LABELS = {
  idle: 'Ready',
  warmup: 'Warm Up',
  run: 'Run!',
  walk: 'Walk',
  cooldown: 'Cool Down',
  finished: 'Finished!',
};

/** UI structural colors */
export const UI = {
  background: '#0A0A1A',
  card: 'rgba(255,255,255,0.08)',
  cardBorder: 'rgba(255,255,255,0.12)',
  accent: '#FF6B35',
  textPrimary: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.7)',
  textMuted: 'rgba(255,255,255,0.4)',
  danger: '#FF453A',
  buttonActive: 'rgba(255,255,255,0.2)',
  buttonDisabled: 'rgba(255,255,255,0.06)',
};
