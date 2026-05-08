import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockFoodLogFind = jest.fn();

await jest.unstable_mockModule('../src/models/FoodLog.js', () => ({
  default: {
    find: mockFoodLogFind,
  },
}));

const { getSummary } = await import('../src/controllers/nutritionController.js');

const createRes = () => {
  const res = {};
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('nutritionController.getSummary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns mapped daily summary and rounded averages', async () => {
    const logs = [
      {
        date: '2026-04-01',
        dailyTotals: {
          calories: 2000,
          protein: 100,
          carbs: 250,
          fat: 70,
          fiber: 30,
        },
      },
      {
        date: '2026-04-02',
        dailyTotals: {
          calories: 1801,
          protein: 90,
          carbs: 240,
          fat: 61,
          fiber: 24,
        },
      },
    ];

    const sort = jest.fn().mockResolvedValue(logs);
    mockFoodLogFind.mockReturnValue({ sort });

    const req = {
      user: { _id: 'user-1' },
      query: { start: '2026-04-01', end: '2026-04-02' },
    };
    const res = createRes();
    const next = jest.fn();

    await getSummary(req, res, next);

    expect(mockFoodLogFind).toHaveBeenCalledWith({
      user: 'user-1',
      date: { $gte: '2026-04-01', $lte: '2026-04-02' },
    });
    expect(sort).toHaveBeenCalledWith('date');

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        daily: [
          {
            date: '2026-04-01',
            calories: 2000,
            protein: 100,
            carbs: 250,
            fat: 70,
            fiber: 30,
          },
          {
            date: '2026-04-02',
            calories: 1801,
            protein: 90,
            carbs: 240,
            fat: 61,
            fiber: 24,
          },
        ],
        averages: {
          calories: 1900.5,
          protein: 95,
          carbs: 245,
          fat: 65.5,
        },
      },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns empty daily array and null averages when no logs exist', async () => {
    const sort = jest.fn().mockResolvedValue([]);
    mockFoodLogFind.mockReturnValue({ sort });

    const req = {
      user: { _id: 'user-2' },
      query: { start: '2026-04-01', end: '2026-04-07' },
    };
    const res = createRes();
    const next = jest.fn();

    await getSummary(req, res, next);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        daily: [],
        averages: null,
      },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards errors to next', async () => {
    const error = new Error('query failed');
    mockFoodLogFind.mockImplementation(() => {
      throw error;
    });

    const req = {
      user: { _id: 'user-3' },
      query: { start: '2026-04-01', end: '2026-04-07' },
    };
    const res = createRes();
    const next = jest.fn();

    await getSummary(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });
});
