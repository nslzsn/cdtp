// Türkçe sayı/süre biçimlendirme. Intl'e bağımlı değil (Hermes'te tr-TR garantisi yok).

import { CONFIG } from './config';

const MS_PER_S = 1000;
const S_PER_MIN = 60;
const PCT = 100;

/** 1.04 → "1,0" (ondalık ayırıcı virgül). */
export function fmtNum(value: number, digits: number): string {
  if (!Number.isFinite(value)) return '—';
  const text = value.toFixed(digits);
  // -0,3 → "-0" gibi yuvarlamada kalan eksi işareti atılır.
  const isZero = Number(text) === 0;
  return (isZero ? text.replace('-', '') : text).replace('.', ',');
}

/** Süre sayacı: 72300 ms → "01:12,3". */
export function fmtClock(ms: number): string {
  const safeMs = Math.max(0, ms);
  const totalTenths = Math.floor(safeMs / (MS_PER_S / 10));
  const tenths = totalTenths % 10;
  const totalS = Math.floor(totalTenths / 10);
  const s = totalS % S_PER_MIN;
  const min = Math.floor(totalS / S_PER_MIN);
  return `${String(min).padStart(2, '0')}:${String(s).padStart(2, '0')},${tenths}`;
}

/** Saniye cinsinden kısa süre: 5300 → "5,3 s". */
export function fmtSeconds(ms: number, digits = 1): string {
  return `${fmtNum(ms / MS_PER_S, digits)} s`;
}

/** 3S paket geriliminden kaba doğrusal SoC tahmini (robot soc göndermezse). */
export function socFromVbat(vbat: number): number {
  const { vbatMin, vbatMax } = CONFIG.battery;
  const ratio = (vbat - vbatMin) / (vbatMax - vbatMin);
  return Math.round(Math.min(1, Math.max(0, ratio)) * PCT);
}

/** Hash'i ekranda kısaltır: "a1b2c3…f9e8". */
export function shortHash(hash: string, head = 8, tail = 6): string {
  if (hash.length <= head + tail + 1) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}
