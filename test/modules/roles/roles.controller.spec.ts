import { Test, TestingModule } from '@nestjs/testing';
import { RolesController } from '../../../src/modules/roles/controllers/roles.controller';
import { RolesService } from '../../../src/modules/roles/services/roles.service';
import { CreateRoleDto } from '../../../src/modules/roles/dto/create-role.dto';
import { UpdateRoleDto } from '../../../src/modules/roles/dto/update-role.dto';
import { UpdateRoleStatusDto } from '../../../src/modules/roles/dto/update-role-status.dto';
import { ExportRolesCsvDto } from '../../../src/modules/roles/dto/export-roles-csv.dto';
import { Response } from 'express';

describe('RolesController', () => {
  let controller: RolesController;
  let service: RolesService;

  const mockRolesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    updateStatus: jest.fn(),
    remove: jest.fn(),
    exportRolesCsv: jest.fn(),
  };

  const mockResponse = {
    setHeader: jest.fn(),
    send: jest.fn(),
  } as unknown as Response;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RolesController],
      providers: [
        {
          provide: RolesService,
          useValue: mockRolesService,
        },
      ],
    }).compile();

    controller = module.get<RolesController>(RolesController);
    service = module.get<RolesService>(RolesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a role successfully', async () => {
      const createRoleDto: CreateRoleDto = {
        name: 'Test Role',
        description: 'Test description',
      };

      const expectedResult = {
        id: 'role-id',
        name: 'Test Role',
        description: 'Test description',
        status: true,
        permissions: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRolesService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(createRoleDto);

      expect(service.create).toHaveBeenCalledWith(createRoleDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('should return paginated roles with default parameters', async () => {
      const expectedResult = {
        items: [
          {
            id: 'role1',
            name: 'Admin',
            description: 'Admin role',
            status: true,
            permissions: {},
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        ],
        total: 1,
      };

      mockRolesService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        status: undefined,
        name: undefined,
      });
      expect(result).toEqual(expectedResult);
    });

    it('should apply filters correctly', async () => {
      const expectedResult = {
        items: [],
        total: 0,
      };

      mockRolesService.findAll.mockResolvedValue(expectedResult);

      await controller.findAll(2, 20, 'admin', 'true', 'Admin');

      expect(service.findAll).toHaveBeenCalledWith({
        page: 2,
        limit: 20,
        search: 'admin',
        status: true,
        name: 'Admin',
      });
    });

    it('should handle string status parameter correctly', async () => {
      const expectedResult = {
        items: [],
        total: 0,
      };

      mockRolesService.findAll.mockResolvedValue(expectedResult);

      await controller.findAll(1, 10, '', 'false', undefined);

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        status: false,
        name: undefined,
      });
    });
  });

  describe('findOne', () => {
    it('should return a role by ID', async () => {
      const roleId = 'role-id';
      const expectedResult = {
        id: roleId,
        name: 'Test Role',
        description: 'Test description',
        status: true,
        permissions: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRolesService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne(roleId);

      expect(service.findOne).toHaveBeenCalledWith(roleId);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('update', () => {
    it('should update a role successfully', async () => {
      const roleId = 'role-id';
      const updateRoleDto: UpdateRoleDto = {
        name: 'Updated Role',
        description: 'Updated description',
      };

      const expectedResult = {
        id: roleId,
        name: 'Updated Role',
        description: 'Updated description',
        status: true,
        permissions: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRolesService.update.mockResolvedValue(expectedResult);

      const result = await controller.update(roleId, updateRoleDto);

      expect(service.update).toHaveBeenCalledWith(roleId, updateRoleDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('updateStatus', () => {
    it('should update role status successfully', async () => {
      const roleId = 'role-id';
      const updateStatusDto: UpdateRoleStatusDto = { status: false };

      const expectedResult = {
        id: roleId,
        name: 'Test Role',
        status: false,
        permissions: {},
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRolesService.updateStatus.mockResolvedValue(expectedResult);

      const result = await controller.updateStatus(roleId, updateStatusDto);

      expect(service.updateStatus).toHaveBeenCalledWith(roleId, updateStatusDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('exportCsv', () => {
    it('should export CSV file successfully', async () => {
      const exportDto: ExportRolesCsvDto = { exportAll: 'all' };
      const csvData = {
        csvContent: 'Role ID,Role Name,Description,Status\nrole1,Admin,Admin role,Active',
        filename: 'roles_export_2024-01-01.csv',
      };

      mockRolesService.exportRolesCsv.mockResolvedValue(csvData);

      await controller.exportCsv(exportDto, mockResponse);

      expect(service.exportRolesCsv).toHaveBeenCalledWith(exportDto);
      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="roles_export_2024-01-01.csv"'
      );
      expect(mockResponse.send).toHaveBeenCalledWith(csvData.csvContent);
    });

    it('should export specific roles to CSV', async () => {
      const exportDto: ExportRolesCsvDto = { roleIds: ['role1', 'role2'] };
      const csvData = {
        csvContent: 'Role ID,Role Name,Description,Status\nrole1,Admin,Admin role,Active',
        filename: 'roles_export_2024-01-01.csv',
      };

      mockRolesService.exportRolesCsv.mockResolvedValue(csvData);

      await controller.exportCsv(exportDto, mockResponse);

      expect(service.exportRolesCsv).toHaveBeenCalledWith(exportDto);
      expect(mockResponse.send).toHaveBeenCalledWith(csvData.csvContent);
    });
  });

  describe('remove', () => {
    it('should delete a role successfully', async () => {
      const roleId = 'role-id';

      mockRolesService.remove.mockResolvedValue(undefined);

      await controller.remove(roleId);

      expect(service.remove).toHaveBeenCalledWith(roleId);
    });
  });

  describe('getMyRoles', () => {
    it('should return debug information', async () => {
      const mockRequest = {
        user: {
          email: 'test@example.com',
          roles: ['admin'],
        },
      };

      const result = await controller.getMyRoles(mockRequest);

      expect(result).toEqual({
        message: 'Current user roles from JWT token',
        roles: ['admin'],
        user: mockRequest.user,
      });
    });

    it('should handle missing user roles', async () => {
      const mockRequest = {
        user: {
          email: 'test@example.com',
        },
      };

      const result = await controller.getMyRoles(mockRequest);

      expect(result).toEqual({
        message: 'Current user roles from JWT token',
        roles: [],
        user: mockRequest.user,
      });
    });
  });
}); 