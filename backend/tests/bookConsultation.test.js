import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockConsultationFindOne = jest.fn();
const mockConsultationCreate = jest.fn();
const mockUserFindOne = jest.fn();
const mockNotificationCreate = jest.fn();
const mockGetActiveUsers = jest.fn();

await jest.unstable_mockModule('../src/models/Consultation.js', () => ({
  default: {
    findOne: mockConsultationFindOne,
    create: mockConsultationCreate,
  },
}));

await jest.unstable_mockModule('../src/models/User.js', () => ({
  default: {
    findOne: mockUserFindOne,
  },
}));

await jest.unstable_mockModule('../src/models/Notification.js', () => ({
  default: {
    create: mockNotificationCreate,
  },
}));

await jest.unstable_mockModule('../src/config/socketServer.js', () => ({
  getActiveUsers: mockGetActiveUsers,
}));

const { bookConsultation } = await import('../src/controllers/consultationController.js');

const createRes = () => {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('consultationController.bookConsultation', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('returns 404 when dietitian is missing or not approved', async () => {
    mockUserFindOne.mockResolvedValue(null);

    const req = {
      body: {
        dietitianId: 'dietitian-1',
        date: '2026-04-25',
        startTime: '10:00',
        endTime: '10:30',
      },
      user: { _id: 'user-1', name: 'Client One' },
      app: { get: jest.fn() },
    };
    const res = createRes();
    const next = jest.fn();

    await bookConsultation(req, res, next);

    expect(mockUserFindOne).toHaveBeenCalledWith({
      _id: 'dietitian-1',
      role: 'dietitian',
      isActive: true,
      'dietitianProfile.isApproved': true,
    });
    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'Dietitian not found or not approved' });
    expect(next).not.toHaveBeenCalled();
  });

  it('returns 409 when consultation slot is already booked', async () => {
    mockUserFindOne.mockResolvedValue({ _id: 'dietitian-1', dietitianProfile: { consultationFee: 500 } });
    mockConsultationFindOne.mockResolvedValue({ _id: 'existing-consultation' });

    const req = {
      body: {
        dietitianId: 'dietitian-1',
        date: '2026-04-25',
        startTime: '10:00',
        endTime: '10:30',
      },
      user: { _id: 'user-1', name: 'Client One' },
      app: { get: jest.fn() },
    };
    const res = createRes();
    const next = jest.fn();

    await bookConsultation(req, res, next);

    expect(mockConsultationFindOne).toHaveBeenCalledWith({
      dietitian: 'dietitian-1',
      date: '2026-04-25',
      startTime: '10:00',
      status: { $in: ['pending', 'confirmed'] },
    });
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith({ success: false, message: 'This time slot is already booked' });
    expect(mockConsultationCreate).not.toHaveBeenCalled();
    expect(next).not.toHaveBeenCalled();
  });

  it('creates consultation, notification, and emits socket event on success', async () => {
    mockUserFindOne.mockResolvedValue({
      _id: 'dietitian-1',
      dietitianProfile: { consultationFee: 750 },
    });
    mockConsultationFindOne.mockResolvedValue(null);
    mockConsultationCreate.mockResolvedValue({ _id: 'consult-1', status: 'pending' });
    mockNotificationCreate.mockResolvedValue({ _id: 'notif-1', user: 'dietitian-1' });

    const to = jest.fn().mockReturnValue({ emit: jest.fn() });
    const io = { to };
    const appGet = jest.fn().mockReturnValue(io);

    const activeUsers = new Map([['dietitian-1', 'socket-123']]);
    mockGetActiveUsers.mockReturnValue(activeUsers);

    const req = {
      body: {
        dietitianId: 'dietitian-1',
        date: '2026-04-25',
        startTime: '10:00',
        endTime: '10:30',
        reason: 'Need nutrition guidance',
      },
      user: { _id: 'user-1', name: 'Client One' },
      app: { get: appGet },
    };
    const res = createRes();
    const next = jest.fn();

    await bookConsultation(req, res, next);

    expect(mockConsultationCreate).toHaveBeenCalledWith({
      user: 'user-1',
      dietitian: 'dietitian-1',
      date: '2026-04-25',
      startTime: '10:00',
      endTime: '10:30',
      type: 'chat',
      reason: 'Need nutrition guidance',
      fee: 750,
    });

    expect(mockNotificationCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        user: 'dietitian-1',
        type: 'consultation',
        title: 'New Consultation Booking',
      })
    );

    expect(appGet).toHaveBeenCalledWith('io');
    expect(mockGetActiveUsers).toHaveBeenCalled();
    expect(to).toHaveBeenCalledWith('socket-123');

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: { _id: 'consult-1', status: 'pending' },
    });
    expect(next).not.toHaveBeenCalled();
  });

  it('passes unexpected errors to next', async () => {
    const error = new Error('db failure');
    mockUserFindOne.mockRejectedValue(error);

    const req = {
      body: {
        dietitianId: 'dietitian-1',
        date: '2026-04-25',
        startTime: '10:00',
        endTime: '10:30',
      },
      user: { _id: 'user-1' },
      app: { get: jest.fn() },
    };
    const res = createRes();
    const next = jest.fn();

    await bookConsultation(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.status).not.toHaveBeenCalled();
  });
});
