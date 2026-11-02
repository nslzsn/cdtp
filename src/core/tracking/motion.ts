// Hareket durumu (D8) ve yön sınıflandırıcı. Saf, deterministik.
//
// Konvansiyon: zemin düzleminde x/y metre, yaw derece, saat yönünün TERSİ pozitif.
// yaw = 0 → robot +x yönüne bakar. Yaw artıyorsa robot SOLA, azalıyorsa SAĞA döner.

import { CONFIG } from '../config';
import type { Direction, MotionState, Pose } from '../types';

export interface PoseSample {
  tMs: number;
  pose: Pose;
}

export interface MotionEstimate {
  state: MotionState;
  direction: Direction;
  speedCmS: number;
  yawRateDegS: number;
}

const CM_PER_M = 100;
const MS_PER_S = 1000;
const HALF_TURN_DEG = 180;
const FULL_TURN_DEG = 360;

/** Açı farkını (-180, 180] aralığına sarar. */
export function wrapDeg(deg: number): number {
  let d = deg % FULL_TURN_DEG;
  if (d <= -HALF_TURN_DEG) d += FULL_TURN_DEG;
  if (d > HALF_TURN_DEG) d -= FULL_TURN_DEG;
  return d;
}

/**
 * Kayan penceredeki ilk ve son poz arasından hız ve yaw hızını hesaplar.
 * `samples` zamana göre sıralı olmalıdır; pencere dışındakiler yok sayılır.
 */
export function estimateMotion(
  samples: readonly PoseSample[],
  recovering: boolean,
  windowMs: number = CONFIG.motion.windowMs,
): MotionEstimate {
  const last = samples[samples.length - 1];
  const idle: MotionEstimate = {
    state: recovering ? 'RECOVERING' : 'STATIC',
    direction: 'NONE',
    speedCmS: 0,
    yawRateDegS: 0,
  };
  if (!last) return idle;

  const first = samples.find((s) => s.tMs >= last.tMs - windowMs);
  if (!first || first === last) return idle;

  const dtS = (last.tMs - first.tMs) / MS_PER_S;
  const dxM = last.pose.xM - first.pose.xM;
  const dyM = last.pose.yM - first.pose.yM;
  const speedCmS = (Math.hypot(dxM, dyM) * CM_PER_M) / dtS;
  const yawRateDegS = wrapDeg(last.pose.yawDeg - first.pose.yawDeg) / dtS;

  const { moveSpeedCmS, turnRateDegS, turnMaxSpeedCmS } = CONFIG.motion;

  if (recovering) {
    return { state: 'RECOVERING', direction: 'NONE', speedCmS, yawRateDegS };
  }

  if (Math.abs(yawRateDegS) > turnRateDegS && speedCmS < turnMaxSpeedCmS) {
    return {
      state: 'TURNING',
      direction: yawRateDegS > 0 ? 'LEFT' : 'RIGHT',
      speedCmS,
      yawRateDegS,
    };
  }

  if (speedCmS > moveSpeedCmS) {
    // Hız vektörünün robot ileri vektörüne izdüşümü.
    const yawRad = (first.pose.yawDeg * Math.PI) / HALF_TURN_DEG;
    const along = dxM * Math.cos(yawRad) + dyM * Math.sin(yawRad);
    return {
      state: 'MOVING',
      direction: along >= 0 ? 'FORWARD' : 'BACKWARD',
      speedCmS,
      yawRateDegS,
    };
  }

  return { state: 'STATIC', direction: 'NONE', speedCmS, yawRateDegS };
}

/**
 * Toparlanma: |tilt| eşiği aşıldıktan sonra pencere içinde henüz oturmadıysa true.
 * `tiltHistory` zamana göre sıralı (tMs, tiltDeg) çiftleridir.
 */
export function isRecovering(
  tiltHistory: readonly { tMs: number; tiltDeg: number }[],
  nowMs: number,
): boolean {
  const { recoverTiltDeg, recoverSettleDeg, recoverWindowMs } = CONFIG.motion;
  let lastSpikeMs: number | null = null;
  for (const s of tiltHistory) {
    if (Math.abs(s.tiltDeg) > recoverTiltDeg) lastSpikeMs = s.tMs;
  }
  if (lastSpikeMs === null || nowMs - lastSpikeMs > recoverWindowMs) return false;
  const latest = tiltHistory[tiltHistory.length - 1];
  return latest !== undefined && Math.abs(latest.tiltDeg) >= recoverSettleDeg;
}
