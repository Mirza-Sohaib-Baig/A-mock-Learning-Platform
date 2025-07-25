import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { RolesService } from '../../../src/modules/roles/services/roles.service';
import { Role } from '../../../src/modules/roles/entities/role.entity';
import { Permission } from '../../../src/modules/permissions/entities/permission.entity';
import { CreateRoleDto } from '../../../src/modules/roles/dto/create-role.dto';
import { UpdateRoleDto } from '../../../src/modules/roles/dto/update-role.dto';
import { UpdateRoleStatusDto } from '../../../src/modules/roles/dto/update-role-status.dto';
import { ExportRolesCsvDto } from '../../../src/modules/roles/dto/export-roles-csv.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('RolesService', () => {
  let service: RolesService;
  let roleRepository: Repository<Role>;
  let permissionRepository: Repository<Permission>;

  const mockRoleRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
    delete: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockPermissionRepository = {
    findByIds: jest.fn(),
    find: jest.fn(),
  };

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RolesService,
        {
          provide: getRepositoryToken(Role),
          useValue: mockRoleRepository,
        },
        {
          provide: getRepositoryToken(Permission),
          useValue: mockPermissionRepository,
        },
      ],
    }).compile();

    service = module.get<RolesService>(RolesService);
    roleRepository = module.get<Repository<Role>>(getRepositoryToken(Role));
    permissionRepository = module.get<Repository<Permission>>(getRepositoryToken(Permission));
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

      const mockRole = {
        id: 'role-id',
        name: 'Test Role',
        description: 'Test description',
        status: true,
        permissions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRoleRepository.findOne.mockResolvedValue(null);
      mockRoleRepository.create.mockReturnValue(mockRole);
      mockRoleRepository.save.mockResolvedValue(mockRole);

      const result = await service.create(createRoleDto);

      expect(mockRoleRepository.findOne).toHaveBeenCalledWith({
        where: { name: 'Test Role' },
      });
      expect(mockRoleRepository.create).toHaveBeenCalledWith({
        name: 'Test Role',
        description: 'Test description',
        status: true,
      });
      expect(mockRoleRepository.save).toHaveBeenCalledWith(mockRole);
      expect(result).toEqual(expect.objectContaining({
        id: 'role-id',
        name: 'Test Role',
        description: 'Test description',
        status: true,
      }));
    });

    it('should throw ConflictException if role name already exists', async () => {
      const createRoleDto: CreateRoleDto = {
        name: 'Existing Role',
        description: 'Test description',
      };

      mockRoleRepository.findOne.mockResolvedValue({ id: 'existing-id', name: 'Existing Role' });

      await expect(service.create(createRoleDto)).rejects.toThrow(ConflictException);
    });

    it('should create role with permission IDs', async () => {
      const createRoleDto: CreateRoleDto = {
        name: 'Test Role',
        permissionIds: ['perm1', 'perm2'],
      };

      const mockPermissions = [
        { id: 'perm1', name: 'create_users' },
        { id: 'perm2', name: 'view_users' },
      ];

      const mockRole = {
        id: 'role-id',
        name: 'Test Role',
        permissions: mockPermissions,
        status: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRoleRepository.findOne.mockResolvedValue(null);
      mockRoleRepository.create.mockReturnValue(mockRole);
      mockRoleRepository.save.mockResolvedValue(mockRole);
      mockPermissionRepository.findByIds.mockResolvedValue(mockPermissions);

      const result = await service.create(createRoleDto);

      expect(mockPermissionRepository.findByIds).toHaveBeenCalledWith(['perm1', 'perm2']);
      expect(result.permissions).toBeDefined();
    });
  });

  describe('findAll', () => {
    it('should return paginated roles with default parameters', async () => {
      const mockRoles = [
        {
          id: 'role1',
          name: 'Admin',
          description: 'Admin role',
          status: true,
          permissions: [],
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ];

      mockRoleRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockRoles, 1]);

      const result = await service.findAll({});

      expect(mockRoleRepository.createQueryBuilder).toHaveBeenCalledWith('role');
      expect(mockQueryBuilder.leftJoinAndSelect).toHaveBeenCalledWith('role.permissions', 'permissions');
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(result).toEqual({
        items: expect.arrayContaining([
          expect.objectContaining({
            id: 'role1',
            name: 'Admin',
          }),
        ]),
        total: 1,
      });
    });

    it('should apply search filter', async () => {
      const mockRoles = [];
      mockRoleRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockRoles, 0]);

      await service.findAll({ search: 'admin' });

      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'role.name ILIKE :search OR role.description ILIKE :search',
        { search: '%admin%' }
      );
    });

    it('should apply status filter', async () => {
      const mockRoles = [];
      mockRoleRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockRoles, 0]);

      await service.findAll({ status: true });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('role.status = :status', { status: true });
    });

    it('should apply name filter', async () => {
      const mockRoles = [];
      mockRoleRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getManyAndCount.mockResolvedValue([mockRoles, 0]);

      await service.findAll({ name: 'Admin' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('role.name ILIKE :name', { name: '%Admin%' });
    });
  });

  describe('findOne', () => {
    it('should return a role by ID', async () => {
      const mockRole = {
        id: 'role-id',
        name: 'Test Role',
        description: 'Test description',
        status: true,
        permissions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockRoleRepository.findOne.mockResolvedValue(mockRole);

      const result = await service.findOne('role-id');

      expect(mockRoleRepository.findOne).toHaveBeenCalledWith({
        where: { id: 'role-id' },
        relations: ['permissions'],
      });
      expect(result).toEqual(expect.objectContaining({
        id: 'role-id',
        name: 'Test Role',
      }));
    });

    it('should throw NotFoundException if role not found', async () => {
      mockRoleRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a role successfully', async () => {
      const updateRoleDto: UpdateRoleDto = {
        name: 'Updated Role',
        description: 'Updated description',
      };

      const existingRole = {
        id: 'role-id',
        name: 'Old Role',
        description: 'Old description',
        status: true,
        permissions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedRole = {
        ...existingRole,
        name: 'Updated Role',
        description: 'Updated description',
      };

      mockRoleRepository.findOne
        .mockResolvedValueOnce(existingRole) // First call for finding existing role
        .mockResolvedValueOnce(null); // Second call for name conflict check
      mockRoleRepository.save.mockResolvedValue(updatedRole);

      const result = await service.update('role-id', updateRoleDto);

      expect(mockRoleRepository.save).toHaveBeenCalledWith(updatedRole);
      expect(result).toEqual(expect.objectContaining({
        id: 'role-id',
        name: 'Updated Role',
        description: 'Updated description',
      }));
    });

    it('should throw NotFoundException if role not found', async () => {
      const updateRoleDto: UpdateRoleDto = { name: 'Updated Role' };

      mockRoleRepository.findOne.mockResolvedValue(null);

      await expect(service.update('non-existent-id', updateRoleDto)).rejects.toThrow(NotFoundException);
    });

    it('should throw ConflictException if name conflicts with existing role', async () => {
      const updateRoleDto: UpdateRoleDto = { name: 'Existing Role' };

      const existingRole = {
        id: 'role-id',
        name: 'Old Role',
        permissions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const conflictingRole = {
        id: 'other-id',
        name: 'Existing Role',
      };

      mockRoleRepository.findOne
        .mockResolvedValueOnce(existingRole)
        .mockResolvedValueOnce(conflictingRole);

      await expect(service.update('role-id', updateRoleDto)).rejects.toThrow(ConflictException);
    });
  });

  describe('updateStatus', () => {
    it('should update role status successfully', async () => {
      const updateStatusDto: UpdateRoleStatusDto = { status: false };

      const existingRole = {
        id: 'role-id',
        name: 'Test Role',
        status: true,
        permissions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const updatedRole = {
        ...existingRole,
        status: false,
      };

      mockRoleRepository.findOne.mockResolvedValue(existingRole);
      mockRoleRepository.save.mockResolvedValue(updatedRole);

      const result = await service.updateStatus('role-id', updateStatusDto);

      expect(mockRoleRepository.save).toHaveBeenCalledWith(updatedRole);
      expect(result).toEqual(expect.objectContaining({
        id: 'role-id',
        status: false,
      }));
    });

    it('should throw NotFoundException if role not found', async () => {
      const updateStatusDto: UpdateRoleStatusDto = { status: false };

      mockRoleRepository.findOne.mockResolvedValue(null);

      await expect(service.updateStatus('non-existent-id', updateStatusDto)).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('should delete a role successfully', async () => {
      mockRoleRepository.delete.mockResolvedValue({ affected: 1 });

      await service.remove('role-id');

      expect(mockRoleRepository.delete).toHaveBeenCalledWith('role-id');
    });

    it('should throw NotFoundException if role not found', async () => {
      mockRoleRepository.delete.mockResolvedValue({ affected: 0 });

      await expect(service.remove('non-existent-id')).rejects.toThrow(NotFoundException);
    });
  });

  describe('exportRolesCsv', () => {
    it('should export all roles when exportAll is "all"', async () => {
      const exportDto: ExportRolesCsvDto = { exportAll: 'all' };

      const mockRoles = [
        {
          id: 'role1',
          name: 'Admin',
          description: 'Admin role',
          status: true,
          permissions: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ];

      mockRoleRepository.find.mockResolvedValue(mockRoles);

      const result = await service.exportRolesCsv(exportDto);

      expect(mockRoleRepository.find).toHaveBeenCalledWith({
        relations: ['permissions'],
        order: { createdAt: 'DESC' },
      });
      expect(result.csvContent).toContain('Role ID');
      expect(result.csvContent).toContain('Role Name');
      expect(result.csvContent).toContain('Admin');
      expect(result.filename).toMatch(/roles_export_\d{4}-\d{2}-\d{2}\.csv/);
    });

    it('should export specific roles when roleIds are provided', async () => {
      const exportDto: ExportRolesCsvDto = { roleIds: ['role1', 'role2'] };

      const mockRoles = [
        {
          id: 'role1',
          name: 'Admin',
          description: 'Admin role',
          status: true,
          permissions: [],
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ];

      mockRoleRepository.find.mockResolvedValue(mockRoles);

      const result = await service.exportRolesCsv(exportDto);

      expect(mockRoleRepository.find).toHaveBeenCalledWith({
        where: { id: In(['role1', 'role2']) },
        relations: ['permissions'],
        order: { createdAt: 'DESC' },
      });
      expect(result.csvContent).toContain('Admin');
    });

    it('should throw error when neither exportAll nor roleIds are provided', async () => {
      const exportDto: ExportRolesCsvDto = {};

      await expect(service.exportRolesCsv(exportDto)).rejects.toThrow('Either exportAll must be "all" or roleIds must be provided');
    });

    it('should format permissions correctly in CSV', async () => {
      const exportDto: ExportRolesCsvDto = { exportAll: 'all' };

      const mockPermissions = [
        {
          id: 'perm1',
          name: 'create_users',
          module: 'User',
          function: 'Account',
          action: 'Create',
          isActive: true,
        },
        {
          id: 'perm2',
          name: 'view_users',
          module: 'User',
          function: 'Account',
          action: 'View',
          isActive: true,
        },
      ];

      const mockRoles = [
        {
          id: 'role1',
          name: 'Admin',
          description: 'Admin role',
          status: true,
          permissions: mockPermissions,
          createdAt: new Date('2024-01-01'),
          updatedAt: new Date('2024-01-01'),
        },
      ];

      mockRoleRepository.find.mockResolvedValue(mockRoles);

      const result = await service.exportRolesCsv(exportDto);

      expect(result.csvContent).toContain('User.Account: Create, View');
    });
  });

  describe('processModulePermissions', () => {
    it('should process module permissions correctly', async () => {
      const modulePermissions = {
        User: {
          Account: { Create: true, View: true, Edit: false },
        },
      };

      const mockPermissions = [
        { id: 'perm1', name: 'create_account' },
        { id: 'perm2', name: 'view_account' },
      ];

      mockPermissionRepository.find.mockResolvedValue(mockPermissions);

      const result = await (service as any).processModulePermissions(modulePermissions);

      expect(mockPermissionRepository.find).toHaveBeenCalledWith({
        where: { name: In(['create_account', 'view_account']) },
      });
      expect(result).toEqual(mockPermissions);
    });

    it('should return empty array when no permissions are enabled', async () => {
      const modulePermissions = {
        User: {
          Account: { Create: false, View: false, Edit: false },
        },
      };

      const result = await (service as any).processModulePermissions(modulePermissions);

      expect(result).toEqual([]);
    });
  });

  describe('formatRoleResponse', () => {
    it('should format role response correctly', () => {
      const mockRole = {
        id: 'role-id',
        name: 'Test Role',
        description: 'Test description',
        status: true,
        permissions: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const result = (service as any).formatRoleResponse(mockRole);

      expect(result).toEqual({
        id: 'role-id',
        name: 'Test Role',
        description: 'Test description',
        status: true,
        permissions: {},
        createdAt: mockRole.createdAt,
        updatedAt: mockRole.updatedAt,
      });
    });
  });

  describe('groupPermissionsByModule', () => {
    it('should group permissions by module and function', () => {
      const mockPermissions = [
        {
          id: 'perm1',
          name: 'create_users',
          module: 'User',
          function: 'Account',
          action: 'Create',
          isActive: true,
        },
        {
          id: 'perm2',
          name: 'view_users',
          module: 'User',
          function: 'Account',
          action: 'View',
          isActive: true,
        },
      ];

      const result = (service as any).groupPermissionsByModule(mockPermissions);

      expect(result).toEqual({
        User: {
          Account: {
            Create: true,
            View: true,
            Edit: false,
          },
        },
      });
    });

    it('should return empty object when no permissions provided', () => {
      const result = (service as any).groupPermissionsByModule([]);

      expect(result).toEqual({});
    });
  });
}); 