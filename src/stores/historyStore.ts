import { create } from 'zustand';

import { sha256Canonical } from '@/adapters/hash';
import type { EditableThresholds } from '@/core/config';
import type { ConnectionMetrics, Decision, EndReason, TaskId } from '@/core/types';

export interface TestRecordBody {
  id: string;
  taskId: TaskId;
  expectedDir: 'FORWARD' | 'BACKWARD' | null;
  startedAtIso: string;
  durationMs: number;
  endReason: EndReason;
  decision: Decision;
  connection: ConnectionMetrics;
  finalMode: boolean;
  calibrationHash: string | null;
  thresholds: EditableThresholds;
  trail: { xM: number; yM: number }[];
  tilt: number[];
}

export interface TestRecord extends TestRecordBody {
  lastHash: string;
}

export type VerifyStatus = 'verifying' | 'verified' | 'corrupted';

interface HistoryState {
  records: readonly TestRecord[];
  verify: Record<string, VerifyStatus>;
  /** Yalnızca ekleme. Kayıtlar dondurulur; güncelleme/silme fonksiyonu YOK. */
  append: (body: TestRecordBody) => Promise<TestRecord>;
  runVerify: (id: string) => Promise<void>;
}

function deepFreeze<T>(obj: T): T {
  if (obj && typeof obj === 'object') {
    for (const v of Object.values(obj)) deepFreeze(v);
    Object.freeze(obj);
  }
  return obj;
}

export const useHistory = create<HistoryState>((set, get) => ({
  records: [],
  verify: {},

  append: async (body) => {
    const lastHash = await sha256Canonical(body);
    const rec = deepFreeze<TestRecord>({ ...body, lastHash });
    set((s) => ({ records: Object.freeze([rec, ...s.records]) }));
    return rec;
  },

  runVerify: async (id) => {
    const rec = get().records.find((r) => r.id === id);
    if (!rec) return;
    set((s) => ({ verify: { ...s.verify, [id]: 'verifying' } }));
    const { lastHash, ...body } = rec;
    const recomputed = await sha256Canonical(body);
    set((s) => ({
      verify: { ...s.verify, [id]: recomputed === lastHash ? 'verified' : 'corrupted' },
    }));
  },
}));
