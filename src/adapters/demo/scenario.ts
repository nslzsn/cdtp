// DEMO: Gerçek robot ve kamera yokken arayüzü beslemek için deterministik senaryolar.
// Bu dosya gerçek bağlantı (Faz 4) ve kamera (Faz 6) geldiğinde yalnızca mock modunda kullanılır.

import type { DemoFault } from '@/i18n/tr';
import type { GloveCmd, IntegratedPhase, Pose, RobotMode, TaskId } from '@/core/types';

export interface SimFrame {
  pose: Pose;
  robotVisible: boolean;
  boxVisible: boolean;
  boxOffsetM: number;
  tiltDeg: number;
  vbat: number;
  chg: 0 | 1;
  dock: 0 | 1;
  mode: RobotMode;
  cmd: GloveCmd | null;
  phase: IntegratedPhase | null;
  linkDown: boolean;
}

export interface SimOptions {
  expectedDir: 'FORWARD' | 'BACKWARD';
  fault: DemoFault;
}

/** Zemin koordinatları (m). Kalibrasyon dikdörtgeni (0,0)–(1,0.6). */
export const SIM_WORLD = {
  station: { xM: 1.25, yM: 0.05 },
  rect: { wM: 1.0, hM: 0.6 },
  view: { x0: -0.25, y0: -0.2, x1: 1.45, y1: 0.85 },
} as const;

const BASE_VBAT = 11.9;
const CHARGE_RATE_V_PER_S = 0.004;
const DRAIN_RATE_V_PER_S = 0.0005;
const BOX_OFFSET_M = 0.02;
const LINK_DROP = { fromMs: 12000, toMs: 14600 };

function seg(t: number, from: number, to: number): number {
  if (t <= from) return 0;
  if (t >= to) return 1;
  const u = (t - from) / (to - from);
  return u * u * (3 - 2 * u);
}

function lerp(a: number, b: number, u: number): number {
  return a + (b - a) * u;
}

function jitter(t: number, amp: number, periodMs: number, phase = 0): number {
  return amp * Math.sin((2 * Math.PI * t) / periodMs + phase);
}

function base(t: number, fault: DemoFault): SimFrame {
  return {
    pose: { xM: 0, yM: 0, yawDeg: 0 },
    robotVisible: true,
    boxVisible: true,
    boxOffsetM: BOX_OFFSET_M,
    tiltDeg: jitter(t, 1.2, 1700),
    vbat: BASE_VBAT - (DRAIN_RATE_V_PER_S * t) / 1000,
    chg: 0,
    dock: 0,
    mode: 'BAL',
    cmd: null,
    phase: null,
    linkDown: fault === 'linkDrop' && t >= LINK_DROP.fromMs && t < LINK_DROP.toMs,
  };
}

function applyBoxDrop(f: SimFrame, t: number, dropAtMs: number, fault: DemoFault): void {
  if (fault === 'boxDrop' && t >= dropAtMs) {
    f.boxVisible = false;
  }
}

function charge(f: SimFrame, t: number, dockAtMs: number, chgAtMs: number): void {
  if (t >= dockAtMs) {
    f.dock = 1;
    f.mode = 'DOCKED';
    f.tiltDeg = 4 + jitter(t, 0.1, 3000);
  }
  if (t >= chgAtMs) {
    f.chg = 1;
    f.vbat += (CHARGE_RATE_V_PER_S * (t - chgAtMs)) / 1000;
  }
}

/** Görev dışında bekleyen robot. */
export function idleFrame(t: number): SimFrame {
  const f = base(t, 'none');
  f.pose = { xM: 0.2, yM: 0.3, yawDeg: 0 };
  return f;
}

export function simulateFrame(task: TaskId, t: number, opts: SimOptions): SimFrame {
  const f = base(t, opts.fault);
  const late = opts.fault === 'overshoot';

  switch (task) {
    case 'static': {
      const drift = late ? 0.15 * seg(t, 10000, 14000) : 0;
      f.pose = {
        xM: 0.5 + jitter(t, 0.004, 2300) + drift,
        yM: 0.3 + jitter(t, 0.003, 3100, 1),
        yawDeg: jitter(t, 1.5, 2900),
      };
      applyBoxDrop(f, t, 14000, opts.fault);
      break;
    }
    case 'guidance': {
      const sign = opts.expectedDir === 'FORWARD' ? 1 : -1;
      const distM = late ? 1.35 : 1.0;
      const u = seg(t, 2000, 7000);
      const startX = sign > 0 ? 0.1 : 1.3;
      f.pose = { xM: startX + sign * distM * u, yM: 0.3, yawDeg: jitter(t, 1, 2000) };
      if (u > 0 && u < 1) {
        f.mode = 'MOVE';
        f.tiltDeg = sign * 4 + jitter(t, 1.5, 600);
      }
      f.cmd = t >= 1700 && t < 7000 ? (sign > 0 ? 'F' : 'B') : t >= 7000 ? 'S' : null;
      applyBoxDrop(f, t, 5000, opts.fault);
      break;
    }
    case 'charging': {
      const u = seg(t, 2000, 6000);
      f.pose = { xM: lerp(0.5, 1.12, u), yM: lerp(0.45, 0.12, u), yawDeg: lerp(0, -28, u) };
      if (u > 0 && u < 1) f.mode = 'DOCKING';
      charge(f, t, 6300, late ? 12500 : 8300);
      break;
    }
    case 'integrated': {
      const carry = seg(t, 5500, 10500);
      const turn = seg(t, 16500, 18000);
      const approach = seg(t, 18000, 23000);
      f.pose = {
        xM: lerp(lerp(0.05, 1.05, carry), 1.2, approach),
        yM: lerp(0.5, 0.12, approach),
        yawDeg: -90 * turn,
      };
      f.phase =
        t < 5500
          ? 'WAIT_5S'
          : t < 10500
            ? 'CARRY'
            : t < 16500
              ? 'AT_TARGET_5S'
              : t < 23500
                ? 'APPROACH'
                : 'CHARGE';
      if (carry > 0 && carry < 1) f.mode = 'MOVE';
      if (turn > 0 && turn < 1) f.mode = 'TURN';
      if (approach > 0 && approach < 1) f.mode = 'DOCKING';
      f.cmd = t >= 5200 && t < 10500 ? 'F' : t >= 10500 && t < 16200 ? 'S' : null;
      charge(f, t, 23500, late ? 30000 : 25500);
      applyBoxDrop(f, t, 8000, opts.fault);
      break;
    }
    case 'glove': {
      // Komut eldivenden gelir, robot ~300 ms sonra tepki verir.
      const fwd1 = seg(t, 2300, 3800);
      const left = seg(t, 5300, 6800);
      const fwd2 = seg(t, 8300, 9800);
      const right = seg(t, 11300, 12800);
      const yawDeg = 90 * left - 90 * right;
      f.pose = {
        xM: 0.2 + 0.5 * fwd1 + 0.5 * fwd2 * Math.cos((90 * left * Math.PI) / 180),
        yM: 0.15 + 0.5 * fwd2 * Math.sin((90 * left * Math.PI) / 180),
        yawDeg,
      };
      const cmds: [number, GloveCmd][] = [
        [2000, 'F'],
        [3900, 'S'],
        [5000, 'L'],
        [6900, 'S'],
        [8000, 'F'],
        [9900, 'S'],
        [11000, 'R'],
        [12900, 'S'],
      ];
      for (const [at, c] of cmds) if (t >= at) f.cmd = c;
      break;
    }
  }
  return f;
}
