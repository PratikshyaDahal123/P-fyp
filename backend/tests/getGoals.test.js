import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockHealthGoalFind = jest.fn();

await jest.unstable_mockModule('../src/models/HealthGoal.js', () => ({
  HealthGoal: {
    find: mockHealthGoalFind,
  },
  ACHIEVEMENT_DEFINITIONS: [],
}));

await jest.unstable_mockModule('../src/models/FoodLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/WaterLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/ActivityLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/ProgressLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/SleepMoodLog.js', () => ({ default: {} }));

const { getGoals } = await import('../src/controllers/goalsController.js');

const createRes = () => {
  const res = {};
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('goalsController.getGoals', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns user goals sorted by completion then creation date', async () => {
    const goals = [
      { _id: 'g1', title: 'Lose 2kg', isCompleted: false },
      { _id: 'g2', title: 'Drink more water', isCompleted: true },
    ];

    const sort = jest.fn().mockResolvedValue(goals);
    mockHealthGoalFind.mockReturnValue({ sort });

    const req = { user: { _id: 'user-1' } };
    const res = createRes();
    const next = jest.fn();

    await getGoals(req, res, next);

    expect(mockHealthGoalFind).toHaveBeenCalledWith({ user: 'user-1' });
    expect(sort).toHaveBeenCalledWith({ isCompleted: 1, createdAt: -1 });
    expect(res.json).toHaveBeenCalledWith({ success: true, data: goals });
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards errors to next', async () => {
    const err = new Error('database unavailable');
    mockHealthGoalFind.mockImplementation(() => {
      throw err;
    });

    const req = { user: { _id: 'user-2' } };
    const res = createRes();
    const next = jest.fn();

    await getGoals(req, res, next);

    expect(next).toHaveBeenCalledWith(err);
    expect(res.json).not.toHaveBeenCalled();
  });
});
