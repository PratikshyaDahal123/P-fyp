import { beforeEach, describe, expect, it, jest } from '@jest/globals';

const mockUserFind = jest.fn();

await jest.unstable_mockModule('../src/models/User.js', () => ({
  default: {
    find: mockUserFind,
  },
}));

await jest.unstable_mockModule('../src/models/Consultation.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/FoodLog.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/Notification.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/DemoRequest.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/models/Subscription.js', () => ({ default: {} }));
await jest.unstable_mockModule('../src/config/socketServer.js', () => ({
  getActiveUsers: jest.fn(() => new Map()),
}));

const { getUsers } = await import('../src/controllers/adminController.js');

const createRes = () => {
  const res = {};
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

describe('adminController.getUsers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('builds query from role, isActive, and search and returns users', async () => {
    const users = [
      { _id: '1', name: 'John Doe', email: 'john@example.com' },
      { _id: '2', name: 'Johnny', email: 'johnny@example.com' },
    ];

    const sort = jest.fn().mockResolvedValue(users);
    const select = jest.fn().mockReturnValue({ sort });
    mockUserFind.mockReturnValue({ select });

    const req = {
      query: {
        role: 'user',
        isActive: 'true',
        search: 'john',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await getUsers(req, res, next);

    expect(mockUserFind).toHaveBeenCalledWith({
      role: 'user',
      isActive: true,
      name: { $regex: 'john', $options: 'i' },
    });
    expect(select).toHaveBeenCalledWith('-password');
    expect(sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(res.json).toHaveBeenCalledWith({ success: true, count: 2, data: users });
    expect(next).not.toHaveBeenCalled();
  });

  it('uses empty query when no filters are provided', async () => {
    const users = [{ _id: '3', name: 'Any User' }];

    const sort = jest.fn().mockResolvedValue(users);
    const select = jest.fn().mockReturnValue({ sort });
    mockUserFind.mockReturnValue({ select });

    const req = { query: {} };
    const res = createRes();
    const next = jest.fn();

    await getUsers(req, res, next);

    expect(mockUserFind).toHaveBeenCalledWith({});
    expect(res.json).toHaveBeenCalledWith({ success: true, count: 1, data: users });
    expect(next).not.toHaveBeenCalled();
  });

  it('converts isActive string false into boolean false', async () => {
    const sort = jest.fn().mockResolvedValue([]);
    const select = jest.fn().mockReturnValue({ sort });
    mockUserFind.mockReturnValue({ select });

    const req = {
      query: {
        isActive: 'false',
      },
    };
    const res = createRes();
    const next = jest.fn();

    await getUsers(req, res, next);

    expect(mockUserFind).toHaveBeenCalledWith({ isActive: false });
    expect(next).not.toHaveBeenCalled();
  });

  it('passes thrown errors to next', async () => {
    const error = new Error('database failure');
    mockUserFind.mockImplementation(() => {
      throw error;
    });

    const req = { query: { role: 'user' } };
    const res = createRes();
    const next = jest.fn();

    await getUsers(req, res, next);

    expect(next).toHaveBeenCalledWith(error);
    expect(res.json).not.toHaveBeenCalled();
  });
});
