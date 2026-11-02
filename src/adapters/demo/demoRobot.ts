// DEMO bağlantı sürücüsü: gerçek WebSocket adaptörü (Faz 4) gelene kadar connectionStore'u
// uygulama içinden 1 Hz telemetriyle besler. Yalnızca okuma yönlü: robota hiçbir komut göndermez.

import { CONFIG } from '@/core/config';
import { socFromVbat } from '@/core/format';
import type { ConnState, Telemetry } from '@/core/types';
import { useConnection } from '@/stores/connectionStore';
import { useSettings } from '@/stores/settingsStore';
import { useTest } from '@/stores/testStore';

import { idleFrame, simulateFrame } from './scenario';

const HANDSHAKE_MS = 900;
const TELEMETRY_PERIOD_MS = 1000;
const SIM_RTT_BASE_MS = 22;
const SIM_RTT_SWING_MS = 9;
const SIM_RTT_PERIOD_MS = 7000;
const DEMO_INFO = { robotId: 'CDTP-ROBOT-01', fw: '0.1.0-sim' };

const now = () => performance.now();

let handshakeTimer: ReturnType<typeof setTimeout> | null = null;
let telTimer: ReturnType<typeof setInterval> | null = null;
let tickTimer: ReturnType<typeof setInterval> | null = null;
let seq = 0;
let bootMs = 0;
let lastPacketMs = 0;
let packetTimes: number[] = [];

function sendTelemetry(): void {
  const t = now();
  const test = useTest.getState();
  const frame =
    test.status === 'running' && test.taskId
      ? simulateFrame(test.taskId, t - test.startMonoMs, {
          expectedDir: test.expectedDir,
          fault: useSettings.getState().demoFault,
        })
      : idleFrame(t - bootMs);
  if (frame.linkDown) return;

  const tel: Telemetry = {
    type: 'tel',
    v: 1,
    seq: seq++,
    t_ms: Math.round(t - bootMs),
    tilt_deg: frame.tiltDeg,
    vbat: frame.vbat,
    soc: socFromVbat(frame.vbat),
    chg: frame.chg,
    dock: frame.dock,
    mode: frame.mode,
    cmd: frame.cmd,
  };

  const conn = useConnection.getState();
  const gapMs = lastPacketMs ? t - lastPacketMs : 0;
  lastPacketMs = t;
  packetTimes = [...packetTimes, t].filter((p) => p >= t - CONFIG.connection.hzWindowMs);
  conn.pushTelemetry(tel, t);
  conn.recordGap(gapMs);
  conn.setMetrics({
    rttMs: SIM_RTT_BASE_MS + SIM_RTT_SWING_MS * Math.sin(t / SIM_RTT_PERIOD_MS),
  });
}

function tick(): void {
  const t = now();
  const conn = useConnection.getState();
  const ageMs = t - lastPacketMs;
  const { degradedAfterMs, lostAfterMs, hzWindowMs } = CONFIG.connection;
  const next: ConnState =
    ageMs > lostAfterMs ? 'LOST' : ageMs > degradedAfterMs ? 'DEGRADED' : 'CONNECTED';

  // Kayan penceredeki paket aralıklarından frekans; paket gecikirse pencere "şimdi"ye uzar.
  const recent = packetTimes.filter((p) => p >= t - hzWindowMs);
  const firstMs = recent[0];
  const spanEndMs = ageMs > degradedAfterMs ? t : (recent[recent.length - 1] ?? t);
  const hz =
    firstMs !== undefined && recent.length >= 2
      ? ((recent.length - 1) * 1000) / (spanEndMs - firstMs)
      : 0;

  if (next === 'LOST' && conn.state !== 'LOST') conn.recordDrop();
  if (next !== conn.state) conn.setState(next);
  conn.setMetrics({ lastPacketAgeMs: ageMs, hz });

  useTest.getState().tick(t);
}

function clearTimers(): void {
  if (handshakeTimer) clearTimeout(handshakeTimer);
  if (telTimer) clearInterval(telTimer);
  if (tickTimer) clearInterval(tickTimer);
  handshakeTimer = telTimer = tickTimer = null;
}

export function connectDemo(): void {
  clearTimers();
  const conn = useConnection.getState();
  conn.reset();
  conn.setState('CONNECTING');
  handshakeTimer = setTimeout(() => {
    seq = 0;
    bootMs = now();
    lastPacketMs = bootMs;
    packetTimes = [];
    useConnection.getState().setInfo(DEMO_INFO);
    useConnection.getState().setState('CONNECTED');
    sendTelemetry();
    telTimer = setInterval(sendTelemetry, TELEMETRY_PERIOD_MS);
    tickTimer = setInterval(tick, CONFIG.ui.tickMs);
  }, HANDSHAKE_MS);
}

export function disconnectDemo(): void {
  clearTimers();
  useConnection.getState().reset();
}
