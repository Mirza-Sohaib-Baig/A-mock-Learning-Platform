import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RolesController } from '../../../src/modules/roles/controllers/roles.controller';
import { RolesService } from '../../../src/modules/roles/services/roles.service';
import { RolesModule } from '../../../src/modules/roles/roles.module';
import { Role } from '../../../src/modules/roles/entities/role.entity';
import { Permission } from '../../../src/modules/permissions/entities/permission.entity';
import { CreateRoleDto } from '../../../src/modules/roles/dto/create-role.dto';
import { UpdateRoleDto } from '../../../src/modules/roles/dto/update-role.dto';
import { UpdateRoleStatusDto } from '../../../src/modules/roles/dto/update-role-status.dto';
import { ExportRolesCsvDto } from '../../../src/modules/roles/dto/export-roles-csv.dto';

describe('Roles Integration Tests', () => {
  let app: INestApplication;
  let rolesController: RolesController;
  let rolesService: RolesService;
  let roleRepository: Repository<Role>;
  let permissionRepository: Repository<Permission>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: 'localhost',
          port: 5432,
          username: 'test',
          password: 'test',
          database: 'test_db',
          entities: [Role, Permission],
          synchronize: true,
          logging: false,
        }),
        RolesModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    rolesController = moduleFixture.get<RolesController>(RolesController);
    rolesService = moduleFixture.get<RolesService>(RolesService);
    roleRepository = moduleFixture.get<Repository<Role>>(getRepositoryToken(Role));
    permissionRepository = moduleFixture.get<Repository<Permission>>(getRepositoryToken(Permission));
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await roleRepository.clear();
    await permissionRepository.clear();
  });

  describe('Role CRUD Operations', () => {
    it('should create, read, update, and delete a role', async () => {
      // Create a role
      const createRoleDto: CreateRoleDto = {
        name: 'Test Role',
        description: 'Test description',
      };

      const createdRole = await rolesController.create(createRoleDto);
      expect(createdRole).toBeDefined();
      expect(createdRole.name).toBe('Test Role');
      expect(createdRole.description).toBe('Test description');
      expect(createdRole.status).toBe(true);

      // Read the role
      const foundRole = await rolesController.findOne(createdRole.id);
      expect(foundRole).toBeDefined();
      expect(foundRole.id).toBe(createdRole.id);
      expect(foundRole.name).toBe('Test Role');

      // Update the role
      const updateRoleDto: UpdateRoleDto = {
        name: 'Updated Role',
        description: 'Updated description',
      };

      const updatedRole = await rolesController.update(createdRole.id, updateRoleDto);
      expect(updatedRole).toBeDefined();
      expect(updatedRole.name).toBe('Updated Role');
      expect(updatedRole.description).toBe('Updated description');

      // Delete the role
      await rolesController.remove(createdRole.id);

      // Verify deletion
      await expect(rolesController.findOne(createdRole.id)).rejects.toThrow();
    });
  });

  describe('Role Status Management', () => {
    it('should update role status', async () => {
      // Create a role
      const createRoleDto: CreateRoleDto = {
        name: 'Status Test Role',
        description: 'Test description',
      };

      const createdRole = await rolesController.create(createRoleDto);
      expect(createdRole.status).toBe(true);

      // Update status to false
      const updateStatusDto: UpdateRoleStatusDto = { status: false };
      const updatedRole = await rolesController.updateStatus(createdRole.id, updateStatusDto);
      expect(updatedRole.status).toBe(false);

      // Update status back to true
      const updateStatusDto2: UpdateRoleStatusDto = { status: true };
      const updatedRole2 = await rolesController.updateStatus(createdRole.id, updateStatusDto2);
      expect(updatedRole2.status).toBe(true);
    });
  });

  describe('Role Listing and Filtering', () => {
    beforeEach(async () => {
      // Create test roles
      const roles = [
        { name: 'Admin Role', description: 'Administrator role', status: true },
        { name: 'User Role', description: 'Regular user role', status: true },
        { name: 'Guest Role', description: 'Guest user role', status: false },
      ];

      for (const roleData of roles) {
        await rolesController.create(roleData);
      }
    });

    it('should list all roles with pagination', async () => {
      const result = await rolesController.findAll();
      expect(result.items).toHaveLength(3);
      expect(result.total).toBe(3);
    });

    it('should filter roles by search term', async () => {
      const result = await rolesController.findAll(1, 10, 'Admin');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].name).toBe('Admin Role');
    });

    it('should filter roles by status', async () => {
      const result = await rolesController.findAll(1, 10, '', 'false');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].name).toBe('Guest Role');
    });

    it('should filter roles by name', async () => {
      const result = await rolesController.findAll(1, 10, '', undefined, 'User');
      expect(result.items).toHaveLength(1);
      expect(result.items[0].name).toBe('User Role');
    });

    it('should apply pagination', async () => {
      const result = await rolesController.findAll(1, 2);
      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(3);
    });
  });

  describe('CSV Export', () => {
    beforeEach(async () => {
      // Create test roles with permissions
      const roles = [
        { name: 'Admin Role', description: 'Administrator role' },
        { name: 'User Role', description: 'Regular user role' },
      ];

      for (const roleData of roles) {
        await rolesController.create(roleData);
      }
    });

    it('should export all roles to CSV', async () => {
      const exportDto: ExportRolesCsvDto = { exportAll: 'all' };
      const mockResponse = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as any;

      await rolesController.exportCsv(exportDto, mockResponse);

      expect(mockResponse.setHeader).toHaveBeenCalledWith('Content-Type', 'text/csv');
      expect(mockResponse.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        expect.stringContaining('attachment; filename="roles_export_')
      );
      expect(mockResponse.send).toHaveBeenCalledWith(expect.stringContaining('Role ID,Role Name,Description,Status'));
    });

    it('should export specific roles to CSV', async () => {
      const allRoles = await rolesController.findAll();
      const roleIds = allRoles.items.map(role => role.id).slice(0, 1);

      const exportDto: ExportRolesCsvDto = { roleIds };
      const mockResponse = {
        setHeader: jest.fn(),
        send: jest.fn(),
      } as any;

      await rolesController.exportCsv(exportDto, mockResponse);

      expect(mockResponse.send).toHaveBeenCalledWith(expect.stringContaining('Role ID,Role Name,Description,Status'));
    });
  });

  describe('Error Handling', () => {
    it('should handle duplicate role names', async () => {
      const createRoleDto: CreateRoleDto = {
        name: 'Duplicate Role',
        description: 'Test description',
      };

      await rolesController.create(createRoleDto);

      // Try to create another role with the same name
      await expect(rolesController.create(createRoleDto)).rejects.toThrow();
    });

    it('should handle non-existent role updates', async () => {
      const updateRoleDto: UpdateRoleDto = {
        name: 'Updated Role',
      };

      await expect(rolesController.update('non-existent-id', updateRoleDto)).rejects.toThrow();
    });

    it('should handle non-existent role status updates', async () => {
      const updateStatusDto: UpdateRoleStatusDto = { status: false };

      await expect(rolesController.updateStatus('non-existent-id', updateStatusDto)).rejects.toThrow();
    });

    it('should handle non-existent role deletion', async () => {
      await expect(rolesController.remove('non-existent-id')).rejects.toThrow();
    });
  });

  describe('Role with Permissions', () => {
    let testPermissions: Permission[];

    beforeEach(async () => {
      // Create test permissions
      testPermissions = await permissionRepository.save([
        {
          name: 'create_users',
          module: 'User',
          function: 'Account',
          action: 'Create',
          isActive: true,
        },
        {
          name: 'view_users',
          module: 'User',
          function: 'Account',
          action: 'View',
          isActive: true,
        },
      ]);
    });

    it('should create role with permissions', async () => {
      const createRoleDto: CreateRoleDto = {
        name: 'Role with Permissions',
        description: 'Test role with permissions',
        permissionIds: testPermissions.map(p => p.id),
      };

      const createdRole = await rolesController.create(createRoleDto);
      expect(createdRole.permissions).toBeDefined();
      expect(Object.keys(createdRole.permissions)).toHaveLength(1);
      expect(createdRole.permissions['User']).toBeDefined();
      expect(createdRole.permissions['User']['Account']).toBeDefined();
    });

    it('should update role permissions', async () => {
      // Create role without permissions
      const createRoleDto: CreateRoleDto = {
        name: 'Role to Update',
        description: 'Test role',
      };

      const createdRole = await rolesController.create(createRoleDto);
      expect(createdRole.permissions).toEqual({});

      // Update with permissions
      const updateRoleDto: UpdateRoleDto = {
        permissionIds: testPermissions.map(p => p.id),
      };

      const updatedRole = await rolesController.update(createdRole.id, updateRoleDto);
      expect(updatedRole.permissions).toBeDefined();
      expect(Object.keys(updatedRole.permissions)).toHaveLength(1);
    });
  });
}); 