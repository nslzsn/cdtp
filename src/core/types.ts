// Çekirdek tipler. Saf TS, UI'dan bağımsız.

export type ConnState = 'DISCONNECTED' | 'CONNECTING' | 'CONNECTED' | 'DEGRADED' | 'LOST';

export type RobotMode =
  'IDLE' | 'BAL' | 'MOVE' | 'TURN' | 'RECOVER' | 'DOCKING' | 'DOCKED' | 'ESTOP';

export type GloveCmd = 'F' | 'B' | 'L' | 'R' | 'S';

export interface Telemetry {
  type: 'tel';
  v: 1;
  seq: number;
  t_ms: number;
  tilt_deg: number;
  vbat: number;
  soc?: number;
  chg: 0 | 1;
  dock?: 0 | 1;
  mode?: RobotMode;
  cmd?: GloveCmd | null;
}

export interface RobotInfo {
  fw: string;
  robotId: string;
}

export interface ConnectionMetrics {
  hz: number;
  lastPacketAgeMs: number;
  maxGapMs: number;
  lostPackets: number;
  rttMs: number | null;
  dropCount: number;
  ruleViolations: number;
}

export type MotionState = 'MOVING' | 'TURNING' | 'STATIC' | 'RECOVERING';

export type Direction = 'FORWARD' | 'BACKWARD' | 'LEFT' | 'RIGHT' | 'NONE';

export type TaskId = 'static' | 'guidance' | 'charging' | 'integrated' | 'glove';

export type IntegratedPhase = 'WAIT_5S' | 'CARRY' | 'AT_TARGET_5S' | 'APPROACH' | 'CHARGE';

/** Zemin düzleminde robot pozu (metre, derece). */
export interface Pose {
  xM: number;
  yM: number;
  yawDeg: number;
}

export interface CriterionRow {
  key: string;
  expected: string;
  measured: string;
  ok: boolean;
}

export interface Decision {
  result: 'PASS' | 'FAIL';
  reasons: string[];
  criteria: CriterionRow[];
  metrics: Record<string, number>;
}

export type EndReason = 'auto' | 'manual' | 'timeout' | 'early_fail';
