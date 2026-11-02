import { create } from 'zustand';

import { DEFAULT_THRESHOLDS, type EditableThresholds } from '@/core/config';
import type { DemoFault } from '@/i18n/tr';

export interface RobotAddress {
  ssid: string;
  host: string;
  port: string;
  path: string;
}

export interface FinalModeLogEntry {
  atIso: string;
  on: boolean;
}

const MIN_PIN_LEN = 4;

interface SettingsState {
  robot: RobotAddress;
  thresholds: EditableThresholds;
  finalMode: boolean;
  finalPin: string | null;
  finalLog: FinalModeLogEntry[];
  demoFault: DemoFault;
  setRobot: (patch: Partial<RobotAddress>) => void;
  setThreshold: (key: keyof EditableThresholds, value: number) => void;
  resetThresholds: () => void;
  /** Başarılıysa null, değilse hata anahtarı döner. */
  enableFinal: (pin: string) => 'pinTooShort' | null;
  disableFinal: (pin: string) => 'wrongPin' | null;
  setDemoFault: (fault: DemoFault) => void;
}

export const useSettings = create<SettingsState>((set, get) => ({
  robot: { ssid: 'CDTP-ROBOT', host: '192.168.4.1', port: '81', path: '/ws' },
  thresholds: { ...DEFAULT_THRESHOLDS },
  finalMode: false,
  finalPin: null,
  finalLog: [],
  demoFault: 'none',

  setRobot: (patch) => set((s) => ({ robot: { ...s.robot, ...patch } })),

  setThreshold: (key, value) => {
    if (get().finalMode) return;
    set((s) => ({ thresholds: { ...s.thresholds, [key]: value } }));
  },

  resetThresholds: () => {
    if (get().finalMode) return;
    set({ thresholds: { ...DEFAULT_THRESHOLDS } });
  },

  enableFinal: (pin) => {
    if (pin.length < MIN_PIN_LEN) return 'pinTooShort';
    set((s) => ({
      finalMode: true,
      finalPin: pin,
      finalLog: [...s.finalLog, { atIso: new Date().toISOString(), on: true }],
    }));
    return null;
  },

  disableFinal: (pin) => {
    if (pin !== get().finalPin) return 'wrongPin';
    set((s) => ({
      finalMode: false,
      finalPin: null,
      finalLog: [...s.finalLog, { atIso: new Date().toISOString(), on: false }],
    }));
    return null;
  },

  setDemoFault: (fault) => set({ demoFault: fault }),
}));
