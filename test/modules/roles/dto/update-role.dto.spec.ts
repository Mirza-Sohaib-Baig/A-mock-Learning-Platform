import { validate } from 'class-validator';
import { UpdateRoleDto } from '../../../../src/modules/roles/dto/update-role.dto';

describe('UpdateRoleDto', () => {
  describe('validation', () => {
    it('should pass validation with all fields', async () => {
      const dto = new UpdateRoleDto();
      dto.name = 'Updated Role';
      dto.description = 'Updated description';
      dto.permissionIds = [
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001'
      ];

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with only name', async () => {
      const dto = new UpdateRoleDto();
      dto.name = 'Updated Role';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with only description', async () => {
      const dto = new UpdateRoleDto();
      dto.description = 'Updated description';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with only permissionIds', async () => {
      const dto = new UpdateRoleDto();
      dto.permissionIds = [
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001'
      ];

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when name is empty string', async () => {
      const dto = new UpdateRoleDto();
      dto.name = '';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when name is too short', async () => {
      const dto = new UpdateRoleDto();
      dto.name = 'A';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when name is too long', async () => {
      const dto = new UpdateRoleDto();
      dto.name = 'A'.repeat(101);

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when description is too long', async () => {
      const dto = new UpdateRoleDto();
      dto.description = 'A'.repeat(501);

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when permissionIds contains invalid UUIDs', async () => {
      const dto = new UpdateRoleDto();
      dto.permissionIds = ['invalid-uuid', '550e8400-e29b-41d4-a716-446655440000'];

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should pass validation with empty object', async () => {
      const dto = new UpdateRoleDto();

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });

  describe('structure', () => {
    it('should have name property', () => {
      const dto = new UpdateRoleDto();
      expect(dto).toHaveProperty('name');
    });

    it('should have description property', () => {
      const dto = new UpdateRoleDto();
      expect(dto).toHaveProperty('description');
    });

    it('should have permissionIds property', () => {
      const dto = new UpdateRoleDto();
      expect(dto).toHaveProperty('permissionIds');
    });
  });
}); 