import { validate } from 'class-validator';
import { CreateRoleDto } from '../../../../src/modules/roles/dto/create-role.dto';

describe('CreateRoleDto', () => {
  describe('validation', () => {
    it('should pass validation with required fields', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'Test Role';
      dto.description = 'Test description';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with optional permissionIds', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'Test Role';
      dto.description = 'Test description';
      dto.permissionIds = [
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001'
      ];

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when name is not provided', async () => {
      const dto = new CreateRoleDto();
      dto.description = 'Test description';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when name is empty string', async () => {
      const dto = new CreateRoleDto();
      dto.name = '';
      dto.description = 'Test description';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when name is too short', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'A';
      dto.description = 'Test description';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when name is too long', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'A'.repeat(101);
      dto.description = 'Test description';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when description is too long', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'Test Role';
      dto.description = 'A'.repeat(501);

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should pass validation when description is optional', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'Test Role';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when permissionIds contains invalid UUIDs', async () => {
      const dto = new CreateRoleDto();
      dto.name = 'Test Role';
      dto.permissionIds = ['invalid-uuid', '550e8400-e29b-41d4-a716-446655440000'];

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('structure', () => {
    it('should have name property', () => {
      const dto = new CreateRoleDto();
      expect(dto).toHaveProperty('name');
    });

    it('should have description property', () => {
      const dto = new CreateRoleDto();
      expect(dto).toHaveProperty('description');
    });

    it('should have permissionIds property', () => {
      const dto = new CreateRoleDto();
      expect(dto).toHaveProperty('permissionIds');
    });
  });
}); 