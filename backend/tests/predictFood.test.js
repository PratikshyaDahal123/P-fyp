import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

const originalFetch = global.fetch;

const { predictFood } = await import('../src/controllers/foodRecognitionController.js');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('foodRecognitionController.predictFood', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('returns 400 when no image file is provided', async () => {
    const req = { file: null };
    const res = createRes();
    const next = jest.fn();

    await predictFood(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'No image file provided.' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 502 when ML API responds with non-ok status', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      text: jest.fn().mockResolvedValue('model timeout'),
    });

    const req = {
      file: {
        buffer: Buffer.from('fake-image-data'),
        mimetype: 'image/jpeg',
        originalname: 'food.jpg',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await predictFood(req, res, next);

    expect(global.fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/predict$/),
      expect.objectContaining({ method: 'POST' })
    );
    expect(res.status).toHaveBeenCalledWith(502);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'ML API error',
      detail: 'model timeout',
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('maps ML response to foods and totals on success', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        prediction: 'Apple',
        confidence: 97.2,
        top5: [
          { class: 'Apple', confidence: 97.2 },
          { class: 'Pear', confidence: 1.2 },
        ],
        nutrition: {
          calories: 52,
          protein: 0.3,
          carbs: 14,
          fat: 0.2,
          fiber: 2.4,
          sugar: 10.4,
        },
      }),
    });

    const req = {
      file: {
        buffer: Buffer.from('fake-image-data'),
        mimetype: 'image/png',
        originalname: 'apple.png',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await predictFood(req, res, next);

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      mlPrediction: {
        prediction: 'Apple',
        confidence: 97.2,
        top5: [
          { class: 'Apple', confidence: 97.2 },
          { class: 'Pear', confidence: 1.2 },
        ],
      },
      foods: [
        {
          name: 'Apple',
          serving: '100g (USDA average)',
          calories: 52,
          protein: 0.3,
          carbs: 14,
          fats: 0.2,
          fiber: 2.4,
          sugar: 10.4,
          confidence: 97.2,
        },
      ],
      total: {
        calories: 52,
        protein: 0.3,
        carbs: 14,
        fats: 0.2,
      },
    });

    expect(next).not.toHaveBeenCalled();
  });

  it('returns empty foods when prediction is missing', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: jest.fn().mockResolvedValue({
        prediction: null,
        confidence: 0,
        top5: [],
        nutrition: {},
      }),
    });

    const req = {
      file: {
        buffer: Buffer.from('fake-image-data'),
        mimetype: 'image/png',
        originalname: 'unknown.png',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await predictFood(req, res, next);

    const payload = res.json.mock.calls[0][0];
    expect(payload.success).toBe(true);
    expect(payload.foods).toEqual([]);
    expect(payload.total).toEqual({ calories: 0, protein: 0, carbs: 0, fats: 0 });
    expect(next).not.toHaveBeenCalled();
  });

  it('forwards unexpected errors to next', async () => {
    const err = new Error('network down');
    global.fetch = jest.fn().mockRejectedValue(err);
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    const req = {
      file: {
        buffer: Buffer.from('fake-image-data'),
        mimetype: 'image/jpeg',
        originalname: 'food.jpg',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await predictFood(req, res, next);

    expect(consoleSpy).toHaveBeenCalled();
    expect(next).toHaveBeenCalledWith(err);
    expect(res.json).not.toHaveBeenCalled();
  });
});
