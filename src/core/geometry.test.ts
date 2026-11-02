import { distM, parallaxFactor } from './geometry';

describe('geometry', () => {
  it('paralaks katsayısı (H_cam − h_r) / H_cam', () => {
    expect(parallaxFactor(2.0, 0.4)).toBeCloseTo(0.8, 10);
    expect(parallaxFactor(1.5, 0)).toBe(1);
  });

  it('düzlemde iki nokta arası mesafe', () => {
    expect(distM({ xM: 0, yM: 0 }, { xM: 0.3, yM: 0.4 })).toBeCloseTo(0.5, 10);
  });
});
