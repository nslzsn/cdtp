import { estimateMotion, isRecovering, wrapDeg, type PoseSample } from './motion';

function series(fn: (tMs: number) => { xM: number; yM: number; yawDeg: number }): PoseSample[] {
  const out: PoseSample[] = [];
  for (let t = 0; t <= 1000; t += 100) out.push({ tMs: t, pose: fn(t) });
  return out;
}

describe('wrapDeg', () => {
  it('(-180, 180] aralığına sarar', () => {
    expect(wrapDeg(190)).toBe(-170);
    expect(wrapDeg(-190)).toBe(170);
    expect(wrapDeg(180)).toBe(180);
    expect(wrapDeg(-180)).toBe(180);
  });
});

describe('estimateMotion', () => {
  it('hareketsiz robot statik dengededir', () => {
    const r = estimateMotion(
      series(() => ({ xM: 0.5, yM: 0.3, yawDeg: 0 })),
      false,
    );
    expect(r.state).toBe('STATIC');
    expect(r.direction).toBe('NONE');
  });

  it('yaw=0 iken +x hareketi ileridir', () => {
    const r = estimateMotion(
      series((t) => ({ xM: t / 5000, yM: 0, yawDeg: 0 })),
      false,
    );
    expect(r.state).toBe('MOVING');
    expect(r.direction).toBe('FORWARD');
    expect(r.speedCmS).toBeCloseTo(20, 5);
  });

  it('yaw=0 iken -x hareketi geridir', () => {
    const r = estimateMotion(
      series((t) => ({ xM: -t / 5000, yM: 0, yawDeg: 0 })),
      false,
    );
    expect(r.direction).toBe('BACKWARD');
  });

  it('yaw=90 iken +y hareketi ileridir', () => {
    const r = estimateMotion(
      series((t) => ({ xM: 0, yM: t / 5000, yawDeg: 90 })),
      false,
    );
    expect(r.direction).toBe('FORWARD');
  });

  it('yaw artışı sola, azalışı sağa dönüştür', () => {
    const left = estimateMotion(
      series((t) => ({ xM: 0, yM: 0, yawDeg: t / 20 })),
      false,
    );
    expect(left.state).toBe('TURNING');
    expect(left.direction).toBe('LEFT');
    const right = estimateMotion(
      series((t) => ({ xM: 0, yM: 0, yawDeg: -t / 20 })),
      false,
    );
    expect(right.direction).toBe('RIGHT');
  });

  it('toparlanma bayrağı önceliklidir', () => {
    const r = estimateMotion(
      series((t) => ({ xM: t / 5000, yM: 0, yawDeg: 0 })),
      true,
    );
    expect(r.state).toBe('RECOVERING');
  });

  it('boş seri statik döner', () => {
    expect(estimateMotion([], false).state).toBe('STATIC');
  });
});

describe('isRecovering', () => {
  it('eşik aşıldı ve henüz oturmadıysa true', () => {
    const h = [
      { tMs: 0, tiltDeg: 1 },
      { tMs: 1000, tiltDeg: 8 },
      { tMs: 2000, tiltDeg: 4 },
    ];
    expect(isRecovering(h, 2000)).toBe(true);
  });

  it('oturduysa false', () => {
    const h = [
      { tMs: 1000, tiltDeg: 8 },
      { tMs: 2000, tiltDeg: 1 },
    ];
    expect(isRecovering(h, 2000)).toBe(false);
  });

  it('pencere dışındaki eski sıçrama sayılmaz', () => {
    const h = [
      { tMs: 0, tiltDeg: 8 },
      { tMs: 11000, tiltDeg: 4 },
    ];
    expect(isRecovering(h, 11000)).toBe(false);
  });
});
