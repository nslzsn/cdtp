// DEMO değerlendirici: arayüzü uçtan uca göstermek için basitleştirilmiş GEÇTİ/KALDI kararı.
// Gerçek, deterministik durum makineleri Faz 2'de src/core/tasks/ altında yazılacak ve bunun yerini alacak.

import { CONFIG, type EditableThresholds } from '@/core/config';
import { fmtNum } from '@/core/format';
import { distM } from '@/core/geometry';
import type {
  CriterionRow,
  Decision,
  EndReason,
  GloveCmd,
  IntegratedPhase,
  Pose,
  TaskId,
} from '@/core/types';
import { tr } from '@/i18n/tr';

export interface RunSample {
  tMs: number;
  pose: Pose;
  robotVisible: boolean;
  boxVisible: boolean;
  boxOffsetM: number;
  tiltDeg: number;
  chg: 0 | 1;
  cmd: GloveCmd | null;
  phase: IntegratedPhase | null;
}

export interface EvalInput {
  taskId: TaskId;
  expectedDir: 'FORWARD' | 'BACKWARD';
  samples: readonly RunSample[];
  durationMs: number;
  endReason: EndReason;
  thresholds: EditableThresholds;
  linkViolations: number;
  station: { xM: number; yM: number };
}

const CM_PER_M = 100;
const MS_PER_S = 1000;
const PCT = 100;
const STILL_LOOKBACK_MS = 500;
const STILL_MAX_M = 0.01;
const WRONG_DIR_TOLERANCE_M = 0.05;
const MOVE_DETECT_M = 0.01;
const PHASE_ORDER: IntegratedPhase[] = ['WAIT_5S', 'CARRY', 'AT_TARGET_5S', 'APPROACH', 'CHARGE'];

const s1 = (ms: number) => fmtNum(ms / MS_PER_S, 1);
const m2 = (m: number) => fmtNum(m, 2);

function boxDropAtMs(samples: readonly RunSample[], th: EditableThresholds): number | null {
  let hiddenSince: number | null = null;
  for (const s of samples) {
    if (!s.robotVisible) continue;
    if (s.boxOffsetM * CM_PER_M > th.boxMaxOffsetCm) return s.tMs;
    if (!s.boxVisible) {
      hiddenSince ??= s.tMs;
      if (s.tMs - hiddenSince >= CONFIG.box.lostMs) return hiddenSince;
    } else {
      hiddenSince = null;
    }
  }
  return null;
}

function sampleAt(samples: readonly RunSample[], tMs: number): RunSample | undefined {
  return samples.find((s) => s.tMs >= tMs);
}

/** Şarj üç kaynak: (a) kamera konumu, (b) eğim stabil, (c) chg == 1. */
function chargeTimes(samples: readonly RunSample[], input: EvalInput) {
  const radiusM = input.thresholds.dockRadiusCm / CM_PER_M;
  let dockAt: number | null = null;
  let chargeAt: number | null = null;
  for (const s of samples) {
    const before = sampleAt(samples, s.tMs - STILL_LOOKBACK_MS);
    const still = before !== undefined && distM(before.pose, s.pose) < STILL_MAX_M;
    const camOk = s.robotVisible && distM(s.pose, input.station) <= radiusM && still;
    if (camOk) dockAt ??= s.tMs;
    const window = samples.filter(
      (w) => w.tMs >= s.tMs - CONFIG.charging.tiltStableMs && w.tMs <= s.tMs,
    );
    const tilts = window.map((w) => w.tiltDeg);
    const tiltOk =
      s.tMs - (samples[0]?.tMs ?? 0) >= CONFIG.charging.tiltStableMs &&
      Math.max(...tilts) - Math.min(...tilts) < CONFIG.charging.tiltStableDeg;
    if (camOk && tiltOk && s.chg === 1) {
      chargeAt = s.tMs;
      break;
    }
  }
  return { dockAt, chargeAt };
}

export function evaluateDemo(input: EvalInput): Decision {
  const { samples, thresholds: th, durationMs } = input;
  const rows: CriterionRow[] = [];
  const reasons: string[] = [];
  const metrics: Record<string, number> = { durationMs };
  const first = samples[0];
  const last = samples[samples.length - 1];

  const addBoxAndLink = () => {
    const dropAt = boxDropAtMs(samples, th);
    rows.push({
      key: 'box',
      expected: tr.tiles.boxOk,
      measured: dropAt === null ? tr.tiles.boxOk : tr.tiles.boxDropped,
      ok: dropAt === null,
    });
    if (dropAt !== null) reasons.push(tr.reasons.boxDropped(s1(dropAt)));
    rows.push({
      key: 'link',
      expected: '0',
      measured: String(input.linkViolations),
      ok: input.linkViolations === 0,
    });
    if (input.linkViolations > 0) reasons.push(tr.reasons.linkLost(input.linkViolations));
  };

  const addCharge = () => {
    const { dockAt, chargeAt } = chargeTimes(samples, input);
    const maxMs = th.chargeMaxDelayS * MS_PER_S;
    rows.push({
      key: 'sources',
      expected: '3 / 3',
      measured: chargeAt === null ? '< 3' : '3 / 3',
      ok: chargeAt !== null,
    });
    if (dockAt === null || chargeAt === null) {
      reasons.push(tr.reasons.chargeNotDetected);
      rows.push({ key: 'chargeDelay', expected: `≤ ${s1(maxMs)} s`, measured: '—', ok: false });
      return;
    }
    const delay = chargeAt - dockAt;
    metrics.chargeDelayMs = delay;
    rows.push({
      key: 'chargeDelay',
      expected: `≤ ${s1(maxMs)} s`,
      measured: `${s1(delay)} s`,
      ok: delay <= maxMs,
    });
    if (delay > maxMs) reasons.push(tr.reasons.chargeLate(s1(delay), s1(maxMs)));
  };

  if (!first || !last) {
    return { result: 'FAIL', reasons: [tr.reasons.chargeNotDetected], criteria: [], metrics };
  }

  switch (input.taskId) {
    case 'static': {
      const expMs = CONFIG.tasks.static.durationMs;
      const tolMs = th.durationToleranceS * MS_PER_S;
      // Dengede kalma süresi: en az (30 − tolerans) s. Otomatik bitiş 32 s'de olduğundan
      // fazlası başarısızlık değildir; üst sınır yalnızca bitiş zamanını belirler.
      const minMs = expMs - tolMs;
      const durOk = durationMs >= minMs;
      rows.push({
        key: 'duration',
        expected: `≥ ${s1(minMs)} s (${s1(expMs)} ± ${s1(tolMs)})`,
        measured: `${s1(durationMs)} s`,
        ok: durOk,
      });
      if (!durOk) reasons.push(tr.reasons.durationOut(s1(durationMs), s1(expMs)));

      const maxDispCm = Math.max(...samples.map((s) => distM(first.pose, s.pose))) * CM_PER_M;
      metrics.maxDisplacementCm = maxDispCm;
      const dispOk = maxDispCm < th.staticMaxDisplacementCm;
      rows.push({
        key: 'displacement',
        expected: `< ${fmtNum(th.staticMaxDisplacementCm, 0)} cm`,
        measured: `${fmtNum(maxDispCm, 1)} cm`,
        ok: dispOk,
      });
      if (!dispOk)
        reasons.push(
          tr.reasons.displacementHigh(fmtNum(maxDispCm, 1), fmtNum(th.staticMaxDisplacementCm, 0)),
        );

      const maxTilt = Math.max(...samples.map((s) => Math.abs(s.tiltDeg)));
      metrics.maxTiltDeg = maxTilt;
      rows.push({
        key: 'tilt',
        expected: `< ${fmtNum(th.staticMaxTiltDeg, 0)}°`,
        measured: `${fmtNum(maxTilt, 1)}°`,
        ok: maxTilt < th.staticMaxTiltDeg,
      });

      const visPct = (PCT * samples.filter((s) => s.robotVisible).length) / samples.length;
      metrics.visibilityPct = visPct;
      rows.push({
        key: 'visibility',
        expected: `≥ %${CONFIG.tasks.static.minVisibilityPct}`,
        measured: `%${fmtNum(visPct, 0)}`,
        ok: visPct >= CONFIG.tasks.static.minVisibilityPct,
      });
      addBoxAndLink();
      break;
    }
    case 'guidance': {
      const sign = input.expectedDir === 'FORWARD' ? 1 : -1;
      const yawRad = (first.pose.yawDeg * Math.PI) / 180;
      const along = (p: Pose) =>
        sign *
        ((p.xM - first.pose.xM) * Math.cos(yawRad) + (p.yM - first.pose.yM) * Math.sin(yawRad));
      const netM = along(last.pose);
      metrics.distM = netM;
      const minAlong = Math.min(...samples.map((s) => along(s.pose)));
      const dirOk = netM > 0 && minAlong > -WRONG_DIR_TOLERANCE_M;
      rows.push({
        key: 'direction',
        expected: tr.direction[input.expectedDir],
        measured: dirOk ? tr.direction[input.expectedDir] : tr.reasons.wrongDirection,
        ok: dirOk,
      });
      if (!dirOk) reasons.push(tr.reasons.wrongDirection);
      const distOk = netM >= th.guidanceMinDistM && netM <= th.guidanceMaxDistM;
      rows.push({
        key: 'distance',
        expected: `${m2(th.guidanceMinDistM)}–${m2(th.guidanceMaxDistM)} m`,
        measured: `${m2(netM)} m`,
        ok: distOk,
      });
      if (netM < th.guidanceMinDistM)
        reasons.push(tr.reasons.distanceLow(m2(netM), m2(th.guidanceMinDistM)));
      if (netM > th.guidanceMaxDistM)
        reasons.push(tr.reasons.distanceHigh(m2(netM), m2(th.guidanceMaxDistM)));
      addBoxAndLink();
      break;
    }
    case 'charging': {
      addCharge();
      addBoxAndLink();
      break;
    }
    case 'integrated': {
      const reached = PHASE_ORDER.filter((p) => samples.some((s) => s.phase === p));
      const missing = PHASE_ORDER.find((p) => !reached.includes(p));
      rows.push({
        key: 'phases',
        expected: `${PHASE_ORDER.length} / ${PHASE_ORDER.length}`,
        measured: `${reached.length} / ${PHASE_ORDER.length}`,
        ok: missing === undefined,
      });
      if (missing) reasons.push(tr.reasons.phaseIncomplete(tr.phase[missing]));
      const carryM = Math.max(
        ...samples
          .filter((s) => s.phase === 'CARRY' || s.phase === 'AT_TARGET_5S')
          .map((s) => distM(first.pose, s.pose)),
        0,
      );
      metrics.carryM = carryM;
      rows.push({
        key: 'distance',
        expected: `≥ ${m2(CONFIG.tasks.integrated.minCarryM)} m`,
        measured: `${m2(carryM)} m`,
        ok: carryM >= CONFIG.tasks.integrated.minCarryM,
      });
      if (carryM < CONFIG.tasks.integrated.minCarryM)
        reasons.push(tr.reasons.distanceLow(m2(carryM), m2(CONFIG.tasks.integrated.minCarryM)));
      addCharge();
      addBoxAndLink();
      break;
    }
    case 'glove': {
      const latencies: number[] = [];
      let prevCmd: GloveCmd | null = null;
      for (const s of samples) {
        if (s.cmd !== prevCmd && s.cmd !== null && s.cmd !== 'S') {
          const moved = samples.find(
            (m) =>
              m.tMs > s.tMs &&
              (distM(s.pose, m.pose) > MOVE_DETECT_M ||
                Math.abs(m.pose.yawDeg - s.pose.yawDeg) > 1),
          );
          if (moved) latencies.push(moved.tMs - s.tMs);
        }
        prevCmd = s.cmd;
      }
      const avg = latencies.length ? latencies.reduce((a, b) => a + b, 0) / latencies.length : 0;
      metrics.avgLatencyMs = avg;
      rows.push({
        key: 'cmdCount',
        expected: '≥ 1',
        measured: String(latencies.length),
        ok: latencies.length > 0,
      });
      rows.push({ key: 'latency', expected: '—', measured: `${fmtNum(avg, 0)} ms`, ok: true });
      break;
    }
  }

  const pass = rows.every((r) => r.ok);
  if (!pass && reasons.length === 0) {
    // Her KALDI'nın insan okunur bir sebebi olmalı.
    for (const r of rows.filter((row) => !row.ok)) {
      reasons.push(`${tr.result.criterionLabel[r.key] ?? r.key}: ${r.measured} (${r.expected})`);
    }
  }
  if (!pass && input.endReason === 'manual') reasons.push(tr.reasons.manualEarly);
  return { result: pass ? 'PASS' : 'FAIL', reasons, criteria: rows, metrics };
}
