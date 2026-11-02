import { create } from 'zustand';

import { evaluateDemo, type RunSample } from '@/adapters/demo/demoEvaluator';
import { SIM_WORLD, simulateFrame, type SimFrame } from '@/adapters/demo/scenario';
import { CONFIG } from '@/core/config';
import { distM } from '@/core/geometry';
import {
  estimateMotion,
  isRecovering,
  wrapDeg,
  type MotionEstimate,
  type PoseSample,
} from '@/core/tracking/motion';
import type { EndReason, TaskId } from '@/core/types';

import { activeCalibration, useCalibration } from './calibrationStore';
import { useConnection } from './connectionStore';
import { useHistory } from './historyStore';
import { useSettings } from './settingsStore';

export type RunStatus = 'idle' | 'running' | 'finishing';

const IDLE_MOTION: MotionEstimate = {
  state: 'STATIC',
  direction: 'NONE',
  speedCmS: 0,
  yawRateDegS: 0,
};

interface TestState {
  taskId: TaskId | null;
  expectedDir: 'FORWARD' | 'BACKWARD';
  status: RunStatus;
  startMonoMs: number;
  startWallIso: string;
  elapsedMs: number;
  frame: SimFrame | null;
  trail: { xM: number; yM: number }[];
  motion: MotionEstimate;
  netDistM: number;
  netYawDeg: number;
  lastResultId: string | null;
  selectTask: (id: TaskId) => void;
  setExpectedDir: (d: 'FORWARD' | 'BACKWARD') => void;
  start: (nowMs: number) => void;
  tick: (nowMs: number) => void;
  finish: (reason: EndReason) => Promise<string | null>;
}

// Değerlendirme için ham örnekler; her karede yeniden render tetiklememek için store dışında.
let samples: RunSample[] = [];
let poseWindow: PoseSample[] = [];
let movedSinceMs: number | null = null;
let stillSinceMs: number | null = null;
let chgSinceMs: number | null = null;

/** Şarj üç kaynakla doğrulanabilsin diye chg sinyali bu kadar sürdükten sonra bitirilir. */
const CHARGE_CONFIRM_MS = 1000;

function chargeConfirmed(t: number): boolean {
  return chgSinceMs !== null && t - chgSinceMs >= CHARGE_CONFIRM_MS;
}

function shouldAutoEnd(s: TestState): EndReason | null {
  const t = s.elapsedMs;
  const { tasks } = CONFIG;
  switch (s.taskId) {
    case 'static':
      return t >= tasks.static.autoEndMs ? 'auto' : null;
    case 'guidance': {
      if (t >= tasks.guidance.timeoutMs) return 'timeout';
      return movedSinceMs !== null &&
        stillSinceMs !== null &&
        t - stillSinceMs >= tasks.guidance.stillEndMs
        ? 'auto'
        : null;
    }
    case 'charging':
      if (chargeConfirmed(t)) return 'auto';
      return t >= tasks.charging.timeoutMs ? 'timeout' : null;
    case 'integrated':
      if (chargeConfirmed(t)) return 'auto';
      return t >= tasks.integrated.timeoutMs ? 'timeout' : null;
    default:
      return null;
  }
}

export const useTest = create<TestState>((set, get) => ({
  taskId: null,
  expectedDir: 'FORWARD',
  status: 'idle',
  startMonoMs: 0,
  startWallIso: '',
  elapsedMs: 0,
  frame: null,
  trail: [],
  motion: IDLE_MOTION,
  netDistM: 0,
  netYawDeg: 0,
  lastResultId: null,

  selectTask: (id) => {
    if (get().status !== 'idle') return;
    set({ taskId: id, frame: null, trail: [], elapsedMs: 0 });
  },

  setExpectedDir: (d) => {
    if (get().status !== 'idle') return;
    set({ expectedDir: d });
  },

  start: (nowMs) => {
    const s = get();
    if (s.status !== 'idle' || !s.taskId) return;
    samples = [];
    poseWindow = [];
    movedSinceMs = null;
    stillSinceMs = null;
    chgSinceMs = null;
    useConnection.getState().resetTestWindow();
    set({
      status: 'running',
      startMonoMs: nowMs,
      startWallIso: new Date().toISOString(),
      elapsedMs: 0,
      trail: [],
      motion: IDLE_MOTION,
      netDistM: 0,
      netYawDeg: 0,
      lastResultId: null,
    });
    get().tick(nowMs);
  },

  tick: (nowMs) => {
    const s = get();
    if (s.status !== 'running' || !s.taskId) return;
    const elapsedMs = nowMs - s.startMonoMs;
    const frame = simulateFrame(s.taskId, elapsedMs, {
      expectedDir: s.expectedDir,
      fault: useSettings.getState().demoFault,
    });

    samples.push({
      tMs: elapsedMs,
      pose: frame.pose,
      robotVisible: frame.robotVisible,
      boxVisible: frame.boxVisible,
      boxOffsetM: frame.boxOffsetM,
      tiltDeg: frame.tiltDeg,
      chg: frame.chg,
      cmd: frame.cmd,
      phase: frame.phase,
    });
    poseWindow = [...poseWindow, { tMs: elapsedMs, pose: frame.pose }].filter(
      (p) => p.tMs >= elapsedMs - CONFIG.motion.windowMs,
    );

    const tiltHistory = useConnection.getState().tiltHistory;
    const motion = estimateMotion(poseWindow, isRecovering(tiltHistory, nowMs));
    const firstPose = samples[0]?.pose ?? frame.pose;
    const netDistM = distM(firstPose, frame.pose);

    if (netDistM >= CONFIG.tasks.guidance.startMoveM) movedSinceMs ??= elapsedMs;
    if (motion.state === 'STATIC') stillSinceMs ??= elapsedMs;
    else stillSinceMs = null;
    if (frame.chg === 1 && frame.dock === 1) chgSinceMs ??= elapsedMs;
    else chgSinceMs = null;

    set({
      elapsedMs,
      frame,
      motion,
      netDistM,
      netYawDeg: wrapDeg(frame.pose.yawDeg - firstPose.yawDeg),
      trail: [...s.trail, { xM: frame.pose.xM, yM: frame.pose.yM }].slice(
        -CONFIG.ui.trailMaxPoints,
      ),
    });

    const end = shouldAutoEnd(get());
    if (end) void get().finish(end);
  },

  finish: async (reason) => {
    const s = get();
    if (s.status !== 'running' || !s.taskId) return null;
    set({ status: 'finishing' });

    const settings = useSettings.getState();
    const conn = useConnection.getState();
    const linkViolations = conn.testWindow.ruleViolations;
    const decision = evaluateDemo({
      taskId: s.taskId,
      expectedDir: s.expectedDir,
      samples,
      durationMs: s.elapsedMs,
      endReason: reason,
      thresholds: settings.thresholds,
      linkViolations,
      station: SIM_WORLD.station,
    });

    const rec = await useHistory.getState().append({
      id: `T${Date.now().toString(36).toUpperCase()}`,
      taskId: s.taskId,
      expectedDir: s.taskId === 'guidance' ? s.expectedDir : null,
      startedAtIso: s.startWallIso,
      durationMs: s.elapsedMs,
      endReason: reason,
      decision,
      connection: { ...conn.metrics, ...conn.testWindow },
      finalMode: settings.finalMode,
      calibrationHash: activeCalibration(useCalibration.getState().versions)?.hash ?? null,
      thresholds: { ...settings.thresholds },
      trail: s.trail,
      tilt: samples.filter((_, i) => i % 5 === 0).map((x) => x.tiltDeg),
    });

    set({ status: 'idle', lastResultId: rec.id });
    return rec.id;
  },
}));
