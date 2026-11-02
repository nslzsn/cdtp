// Koyu tema; laboratuvarda uzaktan okunabilirlik için büyük tipografi.
export const colors = {
  bg: '#0B0F14',
  surface: '#141B23',
  surfaceAlt: '#1C2530',
  border: '#2A3542',
  text: '#E8EEF4',
  textDim: '#8A98A8',
  accent: '#4FA3FF',
  ok: '#2ECC71',
  warn: '#F5B700',
  err: '#FF4D4F',
  okBg: '#12321F',
  warnBg: '#3A2E05',
  errBg: '#3D1416',
  overlayRobot: '#4FA3FF',
  overlayBox: '#F5B700',
  overlayStation: '#2ECC71',
  overlayCalib: '#B48CFF',
} as const;

export const font = {
  xs: 13,
  sm: 15,
  md: 18,
  lg: 22,
  xl: 30,
  xxl: 44,
  timer: 60,
  huge: 72,
} as const;

export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
} as const;

export type Tone = 'ok' | 'warn' | 'err' | 'neutral';

export function toneColor(tone: Tone): string {
  switch (tone) {
    case 'ok':
      return colors.ok;
    case 'warn':
      return colors.warn;
    case 'err':
      return colors.err;
    default:
      return colors.textDim;
  }
}

export function toneBg(tone: Tone): string {
  switch (tone) {
    case 'ok':
      return colors.okBg;
    case 'warn':
      return colors.warnBg;
    case 'err':
      return colors.errBg;
    default:
      return colors.surfaceAlt;
  }
}
