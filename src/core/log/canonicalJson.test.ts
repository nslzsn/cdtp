import { canonicalJson } from './canonicalJson';

describe('canonicalJson', () => {
  it('anahtarları sıralar, iç içe nesnelerde de', () => {
    expect(canonicalJson({ b: 1, a: { d: 2, c: 3 } })).toBe('{"a":{"c":3,"d":2},"b":1}');
  });

  it('sayıları sabit hassasiyete yuvarlar', () => {
    expect(canonicalJson(0.1 + 0.2)).toBe('0.3');
    expect(canonicalJson(1.23456789)).toBe('1.234568');
    expect(canonicalJson(-0.0000001)).toBe('0');
  });

  it('undefined alanları atlar, null korur', () => {
    expect(canonicalJson({ a: undefined, b: null })).toBe('{"b":null}');
  });

  it('dizi sırası korunur', () => {
    expect(canonicalJson([3, 'x', true])).toBe('[3,"x",true]');
  });

  it('sonlu olmayan sayıyı reddeder', () => {
    expect(() => canonicalJson(Number.NaN)).toThrow();
    expect(() => canonicalJson(() => 1)).toThrow();
  });
});
