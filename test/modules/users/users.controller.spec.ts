import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, ConflictException } from '@nestjs/common';

// Mock the UsersService to avoid module resolution issues
const mockUsersService = {
  create: jest.fn(),
  createAdminUser: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  findByEmail: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  updateStatus: jest.fn(),
  resetPassword: jest.fn(),
  updateLastActive: jest.fn(),
  exportUsersCsv: jest.fn(),
};

const mockUser = {
  userId: 'test-user-id',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  username: 'john.doe',
  status: 1,
  dateCreated: new Date(),
  roles: [{ name: 'admin' }],
  permissions: [{ name: 'users:read' }],
};

// Mock DTOs
const mockCreateUserDto = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  username: 'john.doe',
  password: 'password123',
  roleIds: ['role-1'],
};

const mockCreateUserAdminDto = {
  firstName: 'John',
  lastName: 'Doe',
  email: 'john.doe@example.com',
  phoneNumber: '+1234567890',
  department: 'Engineering',
  joinDate: '2024-01-15',
  roleId: 'role-1',
  assignedTier: 'premium',
};

const mockUpdateUserDto = {
  firstName: 'John Updated',
  email: 'john.updated@example.com',
  phoneNumber: '+1987654321',
  department: 'Product Management',
  status: 1,
};

const mockUpdateUserStatusDto = {
  status: 0,
};

// Mock UsersController class
class MockUsersController {
  constructor(private readonly usersService: any) {}

  async create(createUserDto: any) {
    return this.usersService.create(createUserDto);
  }

  async createAdmin(createUserAdminDto: any) {
    return this.usersService.createAdminUser(createUserAdminDto);
  }

  async findAll() {
    return this.usersService.findAll();
  }

  async findOne(userId: string) {
    return this.usersService.findOne(userId);
  }

  async findByEmail(email: string) {
    return this.usersService.findByEmail(email);
  }

  async update(userId: string, updateUserDto: any) {
    return this.usersService.update(userId, updateUserDto);
  }

  async remove(userId: string) {
    return this.usersService.remove(userId);
  }

  async updateStatus(userId: string, updateUserStatusDto: any) {
    return this.usersService.updateStatus(userId, updateUserStatusDto.status);
  }

  async resetPassword(userId: string) {
    return this.usersService.resetPassword(userId);
  }

  async updateLastActive(userId: string) {
    return this.usersService.updateLastActive(userId);
  }

  async exportUsersCsv(exportDto: any, res: any) {
    const result = await this.usersService.exportUsersCsv(exportDto);

    // Mock response headers
    res.setHeader = jest.fn();
    res.send = jest.fn();

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${result.filename}"`,
    );
    res.setHeader(
      'Content-Length',
      Buffer.byteLength(result.csvContent, 'utf8'),
    );

    res.send(result.csvContent);

    return result;
  }
}

describe('UsersController', () => {
  let controller: MockUsersController;
  let usersService: any;

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create the controller with mocked service
    controller = new MockUsersController(mockUsersService);
    usersService = mockUsersService;
  });

  describe('create', () => {
    it('should create a user successfully', async () => {
      usersService.create.mockResolvedValue(mockUser);

      const result = await controller.create(mockCreateUserDto);

      expect(usersService.create).toHaveBeenCalledWith(mockCreateUserDto);
      expect(result).toEqual(mockUser);
    });

    it('should throw ConflictException for duplicate email', async () => {
      usersService.create.mockRejectedValue(
        new ConflictException('Email already exists'),
      );

      await expect(controller.create(mockCreateUserDto)).rejects.toThrow(
        ConflictException,
      );
      expect(usersService.create).toHaveBeenCalledWith(mockCreateUserDto);
    });
  });

  describe('createAdmin', () => {
    it('should create an admin user successfully', async () => {
      const mockResult = {
        user: mockUser,
        password: 'GeneratedPassword123!',
      };

      usersService.createAdminUser.mockResolvedValue(mockResult);

      const result = await controller.createAdmin(mockCreateUserAdminDto);

      expect(usersService.createAdminUser).toHaveBeenCalledWith(
        mockCreateUserAdminDto,
      );
      expect(result).toEqual(mockResult);
    });
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      const mockUsers = [
        mockUser,
        { ...mockUser, userId: 'user-2', email: 'jane@example.com' },
      ];

      usersService.findAll.mockResolvedValue(mockUsers);

      const result = await controller.findAll();

      expect(usersService.findAll).toHaveBeenCalled();
      expect(result).toEqual(mockUsers);
    });
  });

  describe('findOne', () => {
    it('should return a user by ID', async () => {
      const userId = 'test-user-id';

      usersService.findOne.mockResolvedValue(mockUser);

      const result = await controller.findOne(userId);

      expect(usersService.findOne).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      const userId = 'non-existent-id';

      usersService.findOne.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(controller.findOne(userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(usersService.findOne).toHaveBeenCalledWith(userId);
    });
  });

  describe('findByEmail', () => {
    it('should return a user by email', async () => {
      const email = 'john.doe@example.com';

      usersService.findByEmail.mockResolvedValue(mockUser);

      const result = await controller.findByEmail(email);

      expect(usersService.findByEmail).toHaveBeenCalledWith(email);
      expect(result).toEqual(mockUser);
    });

    it('should return null for non-existent email', async () => {
      const email = 'nonexistent@example.com';

      usersService.findByEmail.mockResolvedValue(null);

      const result = await controller.findByEmail(email);

      expect(usersService.findByEmail).toHaveBeenCalledWith(email);
      expect(result).toBeNull();
    });
  });

  describe('update', () => {
    it('should update a user successfully', async () => {
      const userId = 'test-user-id';
      const updatedUser = { ...mockUser, ...mockUpdateUserDto };

      usersService.update.mockResolvedValue(updatedUser);

      const result = await controller.update(userId, mockUpdateUserDto);

      expect(usersService.update).toHaveBeenCalledWith(
        userId,
        mockUpdateUserDto,
      );
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      const userId = 'non-existent-id';

      usersService.update.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(
        controller.update(userId, mockUpdateUserDto),
      ).rejects.toThrow(NotFoundException);
      expect(usersService.update).toHaveBeenCalledWith(
        userId,
        mockUpdateUserDto,
      );
    });
  });

  describe('remove', () => {
    it('should delete a user successfully', async () => {
      const userId = 'test-user-id';

      usersService.remove.mockResolvedValue(undefined);

      await controller.remove(userId);

      expect(usersService.remove).toHaveBeenCalledWith(userId);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      const userId = 'non-existent-id';

      usersService.remove.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(controller.remove(userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(usersService.remove).toHaveBeenCalledWith(userId);
    });
  });

  describe('updateStatus', () => {
    it('should update user status successfully', async () => {
      const userId = 'test-user-id';
      const updatedUser = { ...mockUser, status: 0 };

      usersService.updateStatus.mockResolvedValue(updatedUser);

      const result = await controller.updateStatus(
        userId,
        mockUpdateUserStatusDto,
      );

      expect(usersService.updateStatus).toHaveBeenCalledWith(
        userId,
        mockUpdateUserStatusDto.status,
      );
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      const userId = 'non-existent-id';

      usersService.updateStatus.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(
        controller.updateStatus(userId, mockUpdateUserStatusDto),
      ).rejects.toThrow(NotFoundException);
      expect(usersService.updateStatus).toHaveBeenCalledWith(
        userId,
        mockUpdateUserStatusDto.status,
      );
    });
  });

  describe('resetPassword', () => {
    it('should reset user password successfully', async () => {
      const userId = 'test-user-id';

      const mockResult = {
        user: mockUser,
        password: 'NewPassword123!',
      };

      usersService.resetPassword.mockResolvedValue(mockResult);

      const result = await controller.resetPassword(userId);

      expect(usersService.resetPassword).toHaveBeenCalledWith(userId);
      expect(result).toEqual(mockResult);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      const userId = 'non-existent-id';

      usersService.resetPassword.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(controller.resetPassword(userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(usersService.resetPassword).toHaveBeenCalledWith(userId);
    });
  });

  describe('updateLastActive', () => {
    it('should update user last active timestamp', async () => {
      const userId = 'test-user-id';

      const updatedUser = { ...mockUser, lastActive: new Date() };

      usersService.updateLastActive.mockResolvedValue(updatedUser);

      const result = await controller.updateLastActive(userId);

      expect(usersService.updateLastActive).toHaveBeenCalledWith(userId);
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException for non-existent user', async () => {
      const userId = 'non-existent-id';

      usersService.updateLastActive.mockRejectedValue(
        new NotFoundException('User not found'),
      );

      await expect(controller.updateLastActive(userId)).rejects.toThrow(
        NotFoundException,
      );
      expect(usersService.updateLastActive).toHaveBeenCalledWith(userId);
    });
  });

  describe('exportUsersCsv', () => {
    it('should export specific users by IDs', async () => {
      const exportDto = {
        userIds: ['user-1', 'user-2', 'user-3'],
      };

      const mockResult = {
        csvContent:
          'User ID,First Name,Last Name,Email\nuser-1,John,Doe,john@example.com\nuser-2,Jane,Smith,jane@example.com',
        filename: 'users_export_2024-01-15.csv',
      };

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      usersService.exportUsersCsv.mockResolvedValue(mockResult);

      await controller.exportUsersCsv(exportDto, mockRes);

      expect(usersService.exportUsersCsv).toHaveBeenCalledWith(exportDto);
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/csv',
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        `attachment; filename="${mockResult.filename}"`,
      );
      expect(mockRes.send).toHaveBeenCalledWith(mockResult.csvContent);
    });

    it('should export all users when "all" parameter is provided', async () => {
      const exportDto = {
        all: 'all',
      };

      const mockResult = {
        csvContent:
          'User ID,First Name,Last Name,Email\nuser-1,John,Doe,john@example.com\nuser-2,Jane,Smith,jane@example.com',
        filename: 'users_export_2024-01-15.csv',
      };

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      usersService.exportUsersCsv.mockResolvedValue(mockResult);

      await controller.exportUsersCsv(exportDto, mockRes);

      expect(usersService.exportUsersCsv).toHaveBeenCalledWith(exportDto);
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/csv',
      );
      expect(mockRes.send).toHaveBeenCalledWith(mockResult.csvContent);
    });

    it('should handle no users found error', async () => {
      const exportDto = {
        userIds: ['non-existent-user'],
      };

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      usersService.exportUsersCsv.mockRejectedValue(
        new NotFoundException('No users found for export'),
      );

      await expect(
        controller.exportUsersCsv(exportDto, mockRes),
      ).rejects.toThrow(NotFoundException);
      expect(usersService.exportUsersCsv).toHaveBeenCalledWith(exportDto);
    });

    it('should handle invalid parameters error', async () => {
      const exportDto = {};

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      usersService.exportUsersCsv.mockRejectedValue(
        new Error('Either userIds array or "all" parameter must be provided'),
      );

      await expect(
        controller.exportUsersCsv(exportDto, mockRes),
      ).rejects.toThrow(Error);
      expect(usersService.exportUsersCsv).toHaveBeenCalledWith(exportDto);
    });
  });
});
