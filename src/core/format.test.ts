import { fmtClock, fmtNum, fmtSeconds, shortHash, socFromVbat } from './format';

describe('format', () => {
  it('ondalık ayırıcı olarak virgül kullanır', () => {
    expect(fmtNum(1.04, 1)).toBe('1,0');
    expect(fmtNum(0.8, 2)).toBe('0,80');
    expect(fmtNum(Number.NaN, 1)).toBe('—');
  });

  it('yuvarlamada sıfıra düşen negatif değerde eksi göstermez', () => {
    expect(fmtNum(-0.3, 0)).toBe('0');
    expect(fmtNum(-0.04, 1)).toBe('0,0');
    expect(fmtNum(-0.6, 0)).toBe('-1');
  });

  it('sayaç biçimi dakika:saniye,onda', () => {
    expect(fmtClock(0)).toBe('00:00,0');
    expect(fmtClock(72300)).toBe('01:12,3');
    expect(fmtClock(-5)).toBe('00:00,0');
  });

  it('saniye biçimi', () => {
    expect(fmtSeconds(5300)).toBe('5,3 s');
  });

  it("vbat'tan SoC tahmini sınırlarda kırpılır", () => {
    expect(socFromVbat(12.6)).toBe(100);
    expect(socFromVbat(9.0)).toBe(0);
    expect(socFromVbat(8.0)).toBe(0);
    expect(socFromVbat(10.8)).toBe(50);
  });

  it('hash kısaltma', () => {
    expect(shortHash('abcdef')).toBe('abcdef');
    expect(shortHash('0123456789abcdef0123456789')).toBe('01234567…456789');
  });
});
