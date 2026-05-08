import { describe, expect, it, jest } from '@jest/globals';

await jest.unstable_mockModule('../src/models/User.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/Consultation.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/Notification.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/config/socketServer.js', () => ({
  getActiveUsers: jest.fn(() => new Map()),
}));

const { isDietitianProfileComplete } = await import('../src/controllers/dietitianController.js');

describe('dietitianController.isDietitianProfileComplete', () => {
  it('returns true when all required profile fields are valid', () => {
    const profile = {
      qualifications: ['RD', 'MSc Nutrition'],
      specializations: ['weight_loss', 'diabetes'],
      bio: 'Experienced clinical dietitian.',
      experience: 5,
      consultationFee: 1500,
    };

    expect(isDietitianProfileComplete(profile)).toBe(true);
  });

  it('accepts qualifications as a non-empty string', () => {
    const profile = {
      qualifications: 'RD, MSc Nutrition',
      specializations: ['sports_nutrition'],
      bio: 'Sports dietitian.',
      experience: 3,
      consultationFee: 1200,
    };

    expect(isDietitianProfileComplete(profile)).toBe(true);
  });

  it('returns false when qualifications are missing/empty', () => {
    const base = {
      specializations: ['general'],
      bio: 'Valid bio',
      experience: 2,
      consultationFee: 1000,
    };

    expect(isDietitianProfileComplete({ ...base, qualifications: [] })).toBe(false);
    expect(isDietitianProfileComplete({ ...base, qualifications: '   ' })).toBe(false);
  });

  it('returns false when specializations are missing or empty', () => {
    const profile = {
      qualifications: ['RD'],
      bio: 'Valid bio',
      experience: 2,
      consultationFee: 1000,
    };

    expect(isDietitianProfileComplete({ ...profile, specializations: [] })).toBe(false);
    expect(isDietitianProfileComplete({ ...profile, specializations: null })).toBe(false);
  });

  it('returns false when bio is blank', () => {
    const profile = {
      qualifications: ['RD'],
      specializations: ['general'],
      bio: '   ',
      experience: 2,
      consultationFee: 1000,
    };

    expect(isDietitianProfileComplete(profile)).toBe(false);
  });

  it('returns false when experience is not greater than zero', () => {
    const profile = {
      qualifications: ['RD'],
      specializations: ['general'],
      bio: 'Valid bio',
      consultationFee: 1000,
    };

    expect(isDietitianProfileComplete({ ...profile, experience: 0 })).toBe(false);
    expect(isDietitianProfileComplete({ ...profile, experience: '0' })).toBe(false);
  });

  it('returns false when consultation fee is not greater than zero', () => {
    const profile = {
      qualifications: ['RD'],
      specializations: ['general'],
      bio: 'Valid bio',
      experience: 4,
    };

    expect(isDietitianProfileComplete({ ...profile, consultationFee: 0 })).toBe(false);
    expect(isDietitianProfileComplete({ ...profile, consultationFee: '0' })).toBe(false);
  });

  it('returns false for default empty profile', () => {
    expect(isDietitianProfileComplete()).toBe(false);
    expect(isDietitianProfileComplete({})).toBe(false);
  });
});
