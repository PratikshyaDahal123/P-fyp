import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockWaterLogFindOne = jest.fn();

await jest.unstable_mockModule('../src/models/WaterLog.js', () => ({
  default: {
    findOne: mockWaterLogFindOne,
  },
}));
await jest.unstable_mockModule('../src/models/ActivityLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/FoodLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/ProgressLog.js', () => ({ default: {} }));

const { getWater } = await import('../src/controllers/lifestyleController.js');

const createRes = () => {
  const res = {};
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('lifestyleController.getWater', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns the existing water log for the requested date', async () => {
    const log = { date: '2026-04-20', totalIntake: 1200, entries: [{ amount: 300, time: '08:00' }] };
    mockWaterLogFindOne.mockResolvedValue(log);

    const req = {
      user: { _id: 'user-1' },
      query: { date: '2026-04-20' },
    };
    const res = createRes();
    const next = jest.fn();

    await getWater(req, res, next);

    expect(mockWaterLogFindOne).toHaveBeenCalledWith({ user: 'user-1', date: '2026-04-20' });
    expect(res.json).toHaveBeenCalledWith({ success: true, data: log });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns a default empty log when no record exists', async () => {
    mockWaterLogFindOne.mockResolvedValue(null);

    const req = {
      user: { _id: 'user-2' },
      query: {},
    };
    const res = createRes();
    const next = jest.fn();

    await getWater(req, res, next);

    const today = new Date().toISOString().split('T')[0];
    expect(mockWaterLogFindOne).toHaveBeenCalledWith({ user: 'user-2', date: today });
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { date: today, entries: [], totalIntake: 0 },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards query errors to next', async () => {
    const err = new Error('db failed');
    mockWaterLogFindOne.mockRejectedValue(err);

    const req = {
      user: { _id: 'user-3' },
      query: { date: '2026-04-19' },
    };
    const res = createRes();
    const next = jest.fn();

    await getWater(req, res, next);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.json).not.toHaveBeenCalled();
  });
});
