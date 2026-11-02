import { DEFAULT_THRESHOLDS } from '@/core/config';
import type { TaskId } from '@/core/types';
import type { DemoFault } from '@/i18n/tr';

import { evaluateDemo, type RunSample } from './demoEvaluator';
import { SIM_WORLD, simulateFrame } from './scenario';

const TICK_MS = 100;

function run(
  taskId: TaskId,
  durationMs: number,
  fault: DemoFault = 'none',
  expectedDir: 'FORWARD' | 'BACKWARD' = 'FORWARD',
  linkViolations = 0,
) {
  const samples: RunSample[] = [];
  for (let t = 0; t <= durationMs; t += TICK_MS) {
    const f = simulateFrame(taskId, t, { expectedDir, fault });
    samples.push({ tMs: t, ...f });
  }
  return evaluateDemo({
    taskId,
    expectedDir,
    samples,
    durationMs,
    endReason: 'auto',
    thresholds: DEFAULT_THRESHOLDS,
    linkViolations,
    station: SIM_WORLD.station,
  });
}

describe('demo senaryoları', () => {
  it.each<[TaskId, number]>([
    ['static', 32000],
    ['guidance', 10500],
    ['charging', 9500],
    ['integrated', 27000],
    ['glove', 15000],
  ])('%s başarılı senaryoda GEÇTİ', (task, ms) => {
    const d = run(task, ms);
    expect(d.reasons).toEqual([]);
    expect(d.result).toBe('PASS');
  });

  it('statik denge otomatik bitişte 32 s’yi biraz aşsa da GEÇTİ', () => {
    // Gerçek çalışmada tick aralığı yüzünden bitiş 32,1 s gibi ölçülür.
    expect(run('static', 32100).result).toBe('PASS');
  });

  it('geri yönde yönlendirme de GEÇTİ', () => {
    expect(run('guidance', 10500, 'none', 'BACKWARD').result).toBe('PASS');
  });

  it('mesafe fazla → KALDI ve sebep', () => {
    const d = run('guidance', 10500, 'overshoot');
    expect(d.result).toBe('FAIL');
    expect(d.reasons.join()).toMatch(/Mesafe 1,35 m > 1,20 m/);
  });

  it('kutu düşer → KALDI', () => {
    const d = run('static', 32000, 'boxDrop');
    expect(d.result).toBe('FAIL');
    expect(d.reasons.join()).toMatch(/Kutu/);
  });

  it('şarj geç → KALDI', () => {
    const d = run('charging', 14000, 'overshoot');
    expect(d.result).toBe('FAIL');
    expect(d.reasons.join()).toMatch(/Şarj tespiti/);
  });

  it('2 s kopma → KALDI', () => {
    const d = run('static', 32000, 'none', 'FORWARD', 1);
    expect(d.result).toBe('FAIL');
  });

  it('süre toleransı dışında → KALDI', () => {
    const d = run('static', 20000);
    expect(d.result).toBe('FAIL');
    expect(d.reasons.join()).toMatch(/Süre 20,0 s/);
  });
});
