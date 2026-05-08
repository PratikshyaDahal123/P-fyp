import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockSleepMoodFindOne = jest.fn();

await jest.unstable_mockModule('../src/models/SleepMoodLog.js', () => ({
  default: {
    findOne: mockSleepMoodFindOne,
  },
}));

const { getSleepMood } = await import('../src/controllers/sleepMoodController.js');

const createRes = () => {
  const res = {};
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('sleepMoodController.getSleepMood', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('returns existing sleep/mood log for the requested date', async () => {
    const log = {
      date: '2026-04-20',
      sleep: { bedtime: '22:00', wakeTime: '06:00', duration: 8, quality: 4 },
      moods: [{ score: 4, label: 'Good' }],
      avgMood: 4,
    };
    mockSleepMoodFindOne.mockResolvedValue(log);

    const req = {
      user: { _id: 'user-1' },
      query: { date: '2026-04-20' },
    };
    const res = createRes();
    const next = jest.fn();

    await getSleepMood(req, res, next);

    expect(mockSleepMoodFindOne).toHaveBeenCalledWith({ user: 'user-1', date: '2026-04-20' });
    expect(res.json).toHaveBeenCalledWith({ success: true, data: log });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns fallback data when no log exists', async () => {
    mockSleepMoodFindOne.mockResolvedValue(null);

    const req = {
      user: { _id: 'user-2' },
      query: { date: '2026-04-19' },
    };
    const res = createRes();
    const next = jest.fn();

    await getSleepMood(req, res, next);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { date: '2026-04-19', sleep: null, moods: [], avgMood: 0 },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('uses today date when query.date is missing', async () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-04-21T08:30:00.000Z'));
    mockSleepMoodFindOne.mockResolvedValue(null);

    const req = {
      user: { _id: 'user-3' },
      query: {},
    };
    const res = createRes();
    const next = jest.fn();

    await getSleepMood(req, res, next);

    expect(mockSleepMoodFindOne).toHaveBeenCalledWith({ user: 'user-3', date: '2026-04-21' });
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { date: '2026-04-21', sleep: null, moods: [], avgMood: 0 },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards thrown errors to next', async () => {
    const error = new Error('db failed');
    mockSleepMoodFindOne.mockRejectedValue(error);

    const req = {
      user: { _id: 'user-4' },
      query: { date: '2026-04-20' },
    };
    const res = createRes();
    const next = jest.fn();

    await getSleepMood(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });
});
