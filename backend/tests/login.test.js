import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockJwtSign = jest.fn();
const mockValidationResult = jest.fn();

const mockUserFindOne = jest.fn();

// Mock external modules used by authController before importing it.
await jest.unstable_mockModule('jsonwebtoken', () => ({
  default: {
    sign: mockJwtSign,
  },
}));

await jest.unstable_mockModule('express-validator', () => ({
  validationResult: mockValidationResult,
}));

await jest.unstable_mockModule('../src/models/User.js', () => ({
  default: {
    findOne: mockUserFindOne,
  },
}));

await jest.unstable_mockModule('../src/models/FoodLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/WaterLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/ActivityLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/ProgressLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/SleepMoodLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/Consultation.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/Message.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/HealthGoal.js', () => ({
  HealthGoal: {
    deleteMany: jest.fn(),
  },
}));
await jest.unstable_mockModule('../src/config/cloudinary.js', () => ({
  uploadToCloudinary: jest.fn(),
  deleteFromCloudinary: jest.fn(),
}));

const { login } = await import('../src/controllers/authController.js');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('login controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockJwtSign.mockReturnValue('mock-token');
    mockValidationResult.mockReturnValue({
      isEmpty: () => true,
      array: () => [],
    });
  });

  it('returns 400 when validation errors exist', async () => {
    mockValidationResult.mockReturnValue({
      isEmpty: () => false,
      array: () => [{ msg: 'Password is required' }],
    });

    const req = { body: {} };
    const res = createRes();
    const next = jest.fn();

    await login(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      errors: [{ msg: 'Password is required' }],
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when user is not found', async () => {
    const select = jest.fn().mockResolvedValue(null);
    mockUserFindOne.mockReturnValue({ select });

    const req = {
      body: {
        email: 'missing@example.com',
        password: 'password123',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await login(req, res, next);

    expect(mockUserFindOne).toHaveBeenCalledWith({ email: 'missing@example.com' });
    expect(select).toHaveBeenCalledWith('+password');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid credentials' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 401 when password does not match', async () => {
    const user = {
      _id: 'user-id',
      name: 'Nina',
      email: 'nina@example.com',
      role: 'user',
      goal: 'maintenance',
      matchPassword: jest.fn().mockResolvedValue(false),
    };

    const select = jest.fn().mockResolvedValue(user);
    mockUserFindOne.mockReturnValue({ select });

    const req = {
      body: {
        email: 'nina@example.com',
        password: 'wrong-password',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await login(req, res, next);

    expect(user.matchPassword).toHaveBeenCalledWith('wrong-password');
    expect(res.status).toHaveBeenCalledWith(401);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Invalid credentials' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns token and user payload on successful login', async () => {
    const user = {
      _id: 'user-id',
      name: 'Nina',
      email: 'nina@example.com',
      role: 'user',
      goal: 'maintenance',
      matchPassword: jest.fn().mockResolvedValue(true),
    };

    const select = jest.fn().mockResolvedValue(user);
    mockUserFindOne.mockReturnValue({ select });

    const req = {
      body: {
        email: 'nina@example.com',
        password: 'password123',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await login(req, res, next);

    expect(mockJwtSign).toHaveBeenCalledWith(
      { id: 'user-id' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    expect(res.json).toHaveBeenCalledWith({
      success: true,
      token: 'mock-token',
      user: {
        _id: 'user-id',
        name: 'Nina',
        email: 'nina@example.com',
        role: 'user',
        goal: 'maintenance',
      },
    });

    expect(next).not.toHaveBeenCalled();
  });

  it('passes unexpected errors to next', async () => {
    const unexpectedError = new Error('db down');
    mockUserFindOne.mockImplementation(() => {
      throw unexpectedError;
    });

    const req = {
      body: {
        email: 'nina@example.com',
        password: 'password123',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await login(req, res, next);

    expect(next).toHaveBeenCalledWith(unexpectedError);
    expect(res.status).not.toHaveBeenCalled();
  });
});
