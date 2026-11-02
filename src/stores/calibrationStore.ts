import { create } from 'zustand';

import { sha256Canonical } from '@/adapters/hash';
import { parallaxFactor } from '@/core/geometry';

export interface CalibrationInput {
  rectWidthM: number;
  rectHeightM: number;
  camHeightM: number;
  markerHeightM: number;
}

export interface CalibrationVersion extends CalibrationInput {
  version: number;
  createdAtIso: string;
  reprojErrorCm: number;
  parallaxFactor: number;
  hash: string;
}

interface CalibrationState {
  versions: readonly CalibrationVersion[];
  /** Kayıtlar append-only: yalnızca yeni sürüm eklenir, mevcut sürüm değiştirilmez. */
  addVersion: (input: CalibrationInput, reprojErrorCm: number) => Promise<CalibrationVersion>;
}

export const useCalibration = create<CalibrationState>((set, get) => ({
  versions: [],
  addVersion: async (input, reprojErrorCm) => {
    const body = {
      ...input,
      version: get().versions.length + 1,
      createdAtIso: new Date().toISOString(),
      reprojErrorCm,
      parallaxFactor: parallaxFactor(input.camHeightM, input.markerHeightM),
    };
    const hash = await sha256Canonical(body);
    const v: CalibrationVersion = Object.freeze({ ...body, hash });
    set((s) => ({ versions: Object.freeze([...s.versions, v]) }));
    return v;
  },
}));

export function activeCalibration(versions: readonly CalibrationVersion[]) {
  return versions[versions.length - 1] ?? null;
}
