import { create } from 'zustand';

import { CONFIG } from '@/core/config';
import type { ConnState, ConnectionMetrics, RobotInfo, Telemetry } from '@/core/types';

export interface TiltPoint {
  tMs: number;
  tiltDeg: number;
}

const EMPTY_METRICS: ConnectionMetrics = {
  hz: 0,
  lastPacketAgeMs: 0,
  maxGapMs: 0,
  lostPackets: 0,
  rttMs: null,
  dropCount: 0,
  ruleViolations: 0,
};

/** Yalnızca o anki teste ait kopma metrikleri; rapora bunlar yazılır. */
export type TestLinkWindow = Pick<ConnectionMetrics, 'maxGapMs' | 'dropCount' | 'ruleViolations'>;

const EMPTY_WINDOW: TestLinkWindow = { maxGapMs: 0, dropCount: 0, ruleViolations: 0 };

interface ConnectionStoreState {
  state: ConnState;
  confirmed: boolean;
  info: RobotInfo | null;
  lastTel: Telemetry | null;
  tiltHistory: TiltPoint[];
  metrics: ConnectionMetrics;
  testWindow: TestLinkWindow;
  setState: (state: ConnState) => void;
  setInfo: (info: RobotInfo | null) => void;
  confirm: () => void;
  pushTelemetry: (tel: Telemetry, nowMs: number) => void;
  setMetrics: (patch: Partial<ConnectionMetrics>) => void;
  /** Paketler arası boşluğu hem oturum hem test penceresine işler. */
  recordGap: (gapMs: number) => void;
  /** 2 s kuralı ihlali (LOST'a geçiş) hem oturum hem test penceresine işlenir. */
  recordDrop: () => void;
  resetTestWindow: () => void;
  reset: () => void;
}

export const useConnection = create<ConnectionStoreState>((set) => ({
  state: 'DISCONNECTED',
  confirmed: false,
  info: null,
  lastTel: null,
  tiltHistory: [],
  metrics: EMPTY_METRICS,
  testWindow: EMPTY_WINDOW,

  setState: (state) => set({ state }),
  setInfo: (info) => set({ info }),
  confirm: () => set({ confirmed: true }),
  pushTelemetry: (tel, nowMs) =>
    set((s) => ({
      lastTel: tel,
      tiltHistory: [...s.tiltHistory, { tMs: nowMs, tiltDeg: tel.tilt_deg }].slice(
        -CONFIG.ui.tiltHistoryLen,
      ),
    })),
  setMetrics: (patch) => set((s) => ({ metrics: { ...s.metrics, ...patch } })),
  recordGap: (gapMs) =>
    set((s) => ({
      metrics: { ...s.metrics, maxGapMs: Math.max(s.metrics.maxGapMs, gapMs) },
      testWindow: { ...s.testWindow, maxGapMs: Math.max(s.testWindow.maxGapMs, gapMs) },
    })),
  recordDrop: () =>
    set((s) => ({
      metrics: {
        ...s.metrics,
        dropCount: s.metrics.dropCount + 1,
        ruleViolations: s.metrics.ruleViolations + 1,
      },
      testWindow: {
        ...s.testWindow,
        dropCount: s.testWindow.dropCount + 1,
        ruleViolations: s.testWindow.ruleViolations + 1,
      },
    })),
  resetTestWindow: () => set({ testWindow: EMPTY_WINDOW }),
  reset: () =>
    set({
      state: 'DISCONNECTED',
      confirmed: false,
      info: null,
      lastTel: null,
      tiltHistory: [],
      metrics: EMPTY_METRICS,
      testWindow: EMPTY_WINDOW,
    }),
}));

/** Test başlatmaya hazır mı: bağlı (zayıf da olsa) ve kullanıcı onaylamış. */
export function isLinkUsable(s: Pick<ConnectionStoreState, 'state' | 'confirmed'>): boolean {
  return s.confirmed && (s.state === 'CONNECTED' || s.state === 'DEGRADED');
}
