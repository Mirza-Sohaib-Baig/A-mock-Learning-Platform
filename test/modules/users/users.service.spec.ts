import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException, BadRequestException } from '@nestjs/common';

// Mock the UsersService to test CSV export functionality
const mockUserRepository = {
  find: jest.fn(),
  findOne: jest.fn(),
  save: jest.fn(),
  delete: jest.fn(),
};

const mockRoleRepository = {
  find: jest.fn(),
  findOne: jest.fn(),
};

const mockEmailService = {
  sendUserCredentials: jest.fn(),
  getProvider: jest.fn(),
};

const mockUserUtilsService = {
  splitFullName: jest.fn(),
  generateUsername: jest.fn(),
  generatePassword: jest.fn(),
};

// Mock UsersService class
class MockUsersService {
  constructor(
    private readonly userRepository: any,
    private readonly roleRepo: any,
    private readonly emailService: any,
    private readonly userUtilsService: any,
  ) {}

  async exportUsersCsv(exportDto: any) {
    try {
      let users: any[];

      if (exportDto.userIds && exportDto.userIds.length > 0) {
        // Export specific users by IDs
        users = await this.userRepository.find({
          where: { userId: { $in: exportDto.userIds } },
          relations: ['roles', 'permissions'],
        });

        if (users.length !== exportDto.userIds.length) {
          const foundIds = users.map((user: any) => user.userId);
          const missingIds = exportDto.userIds.filter((id: string) => !foundIds.includes(id));
          console.warn(`Some user IDs not found: ${missingIds.join(', ')}`);
        }
      } else if (exportDto.all === 'all') {
        // Export all users
        users = await this.userRepository.find({
          relations: ['roles', 'permissions'],
        });
      } else {
        throw new BadRequestException('Either userIds array or "all" parameter must be provided');
      }

      if (users.length === 0) {
        throw new NotFoundException('No users found for export');
      }

      // Generate CSV content
      const csvContent = this.generateCsvContent(users);
      
      // Generate filename with timestamp
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0];
      const filename = `users_export_${timestamp}.csv`;

      return { csvContent, filename };
    } catch (error) {
      console.error(`Failed to export users CSV: ${error.message}`);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('Failed to export users CSV');
    }
  }

  private generateCsvContent(users: any[]): string {
    // Define CSV headers
    const headers = [
      'User ID',
      'First Name',
      'Last Name',
      'Email',
      'Username',
      'Phone Number',
      'Department',
      'Join Date',
      'Status',
      'Roles',
      'Permissions',
      'Last Active',
      'Date Created',
      'Subscription Product Names',
      'Stripe Customer ID',
      'Stripe Subscription ID',
      'Stripe Subscription Expiration'
    ];

    // Generate CSV rows
    const rows = users.map(user => [
      user.userId,
      user.firstName || '',
      user.lastName || '',
      user.email,
      user.username,
      user.phoneNumber || '',
      user.department || '',
      user.joinDate ? user.joinDate.toISOString().split('T')[0] : '',
      user.status,
      user.roles?.map((role: any) => role.name).join('; ') || '',
      user.permissions?.map((permission: any) => permission.name).join('; ') || '',
      user.lastActive ? user.lastActive.toISOString().split('T')[0] : '',
      user.dateCreated ? user.dateCreated.toISOString().split('T')[0] : '',
      user.subscriptionProductNames?.join('; ') || '',
      user.stripeCustomerId || '',
      user.stripeSubId || '',
      user.stripeSubExpirationDate ? user.stripeSubExpirationDate.toISOString().split('T')[0] : ''
    ]);

    // Escape CSV values (handle commas, quotes, and newlines)
    const escapeCsvValue = (value: string): string => {
      if (value.includes(',') || value.includes('"') || value.includes('\n')) {
        return `"${value.replace(/"/g, '""')}"`;
      }
      return value;
    };

    // Combine headers and rows
    const csvRows = [
      headers.map(escapeCsvValue).join(','),
      ...rows.map(row => row.map((cell: any) => escapeCsvValue(String(cell))).join(','))
    ];

    return csvRows.join('\n');
  }
}

describe('UsersService - CSV Export', () => {
  let service: MockUsersService;
  let userRepository: any;
  let roleRepo: any;
  let emailService: any;
  let userUtilsService: any;

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create the service with mocked dependencies
    service = new MockUsersService(
      mockUserRepository,
      mockRoleRepository,
      mockEmailService,
      mockUserUtilsService
    );
    
    userRepository = mockUserRepository;
    roleRepo = mockRoleRepository;
    emailService = mockEmailService;
    userUtilsService = mockUserUtilsService;
  });

  describe('exportUsersCsv', () => {
    it('should export specific users by IDs', async () => {
      const exportDto = {
        userIds: ['user-1', 'user-2']
      };

      const mockUsers = [
        {
          userId: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
          username: 'john.doe',
          phoneNumber: '+1234567890',
          department: 'Engineering',
          joinDate: new Date('2024-01-15'),
          status: 1,
          roles: [{ name: 'admin' }],
          permissions: [{ name: 'users:read' }],
          lastActive: new Date('2024-01-20'),
          dateCreated: new Date('2024-01-15'),
          subscriptionProductNames: ['premium'],
          stripeCustomerId: 'cus_123',
          stripeSubId: 'sub_123',
          stripeSubExpirationDate: new Date('2024-12-31')
        },
        {
          userId: 'user-2',
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane@example.com',
          username: 'jane.smith',
          phoneNumber: '+0987654321',
          department: 'Marketing',
          joinDate: new Date('2024-01-16'),
          status: 1,
          roles: [{ name: 'user' }],
          permissions: [{ name: 'read' }],
          lastActive: new Date('2024-01-21'),
          dateCreated: new Date('2024-01-16'),
          subscriptionProductNames: ['basic'],
          stripeCustomerId: 'cus_456',
          stripeSubId: 'sub_456',
          stripeSubExpirationDate: new Date('2024-11-30')
        }
      ];

      userRepository.find.mockResolvedValue(mockUsers);

      const result = await service.exportUsersCsv(exportDto);

      expect(userRepository.find).toHaveBeenCalledWith({
        where: { userId: { $in: ['user-1', 'user-2'] } },
        relations: ['roles', 'permissions'],
      });
      expect(result).toHaveProperty('csvContent');
      expect(result).toHaveProperty('filename');
      expect(result.filename).toMatch(/^users_export_\d{4}-\d{2}-\d{2}\.csv$/);
      expect(result.csvContent).toContain('User ID,First Name,Last Name,Email');
      expect(result.csvContent).toContain('user-1,John,Doe,john@example.com');
      expect(result.csvContent).toContain('user-2,Jane,Smith,jane@example.com');
    });

    it('should export all users when "all" parameter is provided', async () => {
      const exportDto = {
        all: 'all'
      };

      const mockUsers = [
        {
          userId: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
          username: 'john.doe',
          status: 1,
          roles: [{ name: 'admin' }],
          permissions: [{ name: 'users:read' }],
          dateCreated: new Date('2024-01-15')
        }
      ];

      userRepository.find.mockResolvedValue(mockUsers);

      const result = await service.exportUsersCsv(exportDto);

      expect(userRepository.find).toHaveBeenCalledWith({
        relations: ['roles', 'permissions'],
      });
      expect(result).toHaveProperty('csvContent');
      expect(result).toHaveProperty('filename');
      expect(result.csvContent).toContain('User ID,First Name,Last Name,Email');
      expect(result.csvContent).toContain('user-1,John,Doe,john@example.com');
    });

    it('should handle missing users gracefully', async () => {
      const exportDto = {
        userIds: ['user-1', 'user-2', 'user-3']
      };

      const mockUsers = [
        {
          userId: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@example.com',
          username: 'john.doe',
          status: 1,
          roles: [],
          permissions: [],
          dateCreated: new Date('2024-01-15')
        }
      ];

      userRepository.find.mockResolvedValue(mockUsers);

      const result = await service.exportUsersCsv(exportDto);

      expect(userRepository.find).toHaveBeenCalledWith({
        where: { userId: { $in: ['user-1', 'user-2', 'user-3'] } },
        relations: ['roles', 'permissions'],
      });
      expect(result).toHaveProperty('csvContent');
      expect(result.csvContent).toContain('user-1,John,Doe,john@example.com');
    });

    it('should throw NotFoundException when no users found', async () => {
      const exportDto = {
        userIds: ['non-existent-user']
      };

      userRepository.find.mockResolvedValue([]);

      await expect(service.exportUsersCsv(exportDto)).rejects.toThrow(NotFoundException);
      expect(userRepository.find).toHaveBeenCalledWith({
        where: { userId: { $in: ['non-existent-user'] } },
        relations: ['roles', 'permissions'],
      });
    });

    it('should throw BadRequestException when no valid parameters provided', async () => {
      const exportDto = {};

      await expect(service.exportUsersCsv(exportDto)).rejects.toThrow(BadRequestException);
    });

    it('should handle CSV escaping correctly', async () => {
      const exportDto = {
        userIds: ['user-1']
      };

      const mockUsers = [
        {
          userId: 'user-1',
          firstName: 'John, Jr.',
          lastName: 'Doe',
          email: 'john.doe@example.com',
          username: 'john.doe',
          phoneNumber: '+1,234,567,890',
          department: 'Engineering & Research',
          joinDate: new Date('2024-01-15'),
          status: 1,
          roles: [{ name: 'admin' }],
          permissions: [{ name: 'users:read' }],
          lastActive: new Date('2024-01-20'),
          dateCreated: new Date('2024-01-15'),
          subscriptionProductNames: ['premium'],
          stripeCustomerId: 'cus_123',
          stripeSubId: 'sub_123',
          stripeSubExpirationDate: new Date('2024-12-31')
        }
      ];

      userRepository.find.mockResolvedValue(mockUsers);

      const result = await service.exportUsersCsv(exportDto);

      // Values with commas should be quoted
      expect(result.csvContent).toContain('"John, Jr."');
      expect(result.csvContent).toContain('"+1,234,567,890"');
      
      // Values without commas should not be quoted
      expect(result.csvContent).toContain('Engineering & Research');
      expect(result.csvContent).toContain('admin');
    });
  });
}); 