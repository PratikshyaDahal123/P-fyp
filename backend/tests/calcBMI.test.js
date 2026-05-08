import { describe, expect, it, jest } from '@jest/globals';

await jest.unstable_mockModule('../src/models/ProgressLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/User.js', () => ({ default: {} }));

const { calcBMI } = await import('../src/controllers/progressController.js');

describe('progressController.calcBMI', () => {
  it('calculates BMI and rounds to one decimal place', () => {
    expect(calcBMI(70, 175)).toBe(22.9);
  });

  it('returns null when height is zero', () => {
    expect(calcBMI(70, 0)).toBeNull();
  });

  it('returns null when height is missing', () => {
    expect(calcBMI(70)).toBeNull();
    expect(calcBMI(70, null)).toBeNull();
  });

  it('handles numeric strings through JS numeric coercion', () => {
    expect(calcBMI('71', '175')).toBe(23.2);
  });
});
