import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockJwtSign = jest.fn();
const mockValidationResult = jest.fn();

const mockUserFindOne = jest.fn();
const mockUserCreate = jest.fn();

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
    create: mockUserCreate,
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

const { register } = await import('../src/controllers/authController.js');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('register controller', () => {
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
      array: () => [{ msg: 'Email is invalid' }],
    });

    const req = { body: {} };
    const res = createRes();
    const next = jest.fn();

    await register(req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      errors: [{ msg: 'Email is invalid' }],
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 400 when email is already registered', async () => {
    mockUserFindOne.mockResolvedValue({ _id: 'existing-user-id' });

    const req = {
      body: {
        name: 'Jane',
        email: 'jane@example.com',
        password: 'password123',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await register(req, res, next);

    expect(mockUserFindOne).toHaveBeenCalledWith({ email: 'jane@example.com' });
    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Email already registered',
    });
    expect(mockUserCreate).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('forces admin role to user and returns token on successful registration', async () => {
    mockUserFindOne.mockResolvedValue(null);
    mockUserCreate.mockResolvedValue({
      _id: 'new-user-id',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user',
      goal: 'maintenance',
    });

    const req = {
      body: {
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
        role: 'admin',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await register(req, res, next);

    expect(mockUserCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123',
        role: 'user',
      })
    );

    expect(mockJwtSign).toHaveBeenCalledWith(
      { id: 'new-user-id' },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      token: 'mock-token',
      user: {
        _id: 'new-user-id',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'user',
        goal: 'maintenance',
      },
    });

    expect(next).not.toHaveBeenCalled();
  });

  it('passes errors to next on unexpected failure', async () => {
    const unexpectedError = new Error('db down');
    mockUserFindOne.mockRejectedValue(unexpectedError);

    const req = {
      body: {
        name: 'Bob',
        email: 'bob@example.com',
        password: 'password123',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await register(req, res, next);

    expect(next).toHaveBeenCalledWith(unexpectedError);
    expect(res.status).not.toHaveBeenCalled();
  });
});
