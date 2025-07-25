import { validate } from 'class-validator';
import { UpdateRoleStatusDto } from '../../../../src/modules/roles/dto/update-role-status.dto';

describe('UpdateRoleStatusDto', () => {
  describe('validation', () => {
    it('should pass validation with status true', async () => {
      const dto = new UpdateRoleStatusDto();
      dto.status = true;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with status false', async () => {
      const dto = new UpdateRoleStatusDto();
      dto.status = false;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when status is not provided', async () => {
      const dto = new UpdateRoleStatusDto();

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when status is not a boolean', async () => {
      const dto = new UpdateRoleStatusDto();
      (dto as any).status = 'not-a-boolean';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('structure', () => {
    it('should have status property', () => {
      const dto = new UpdateRoleStatusDto();
      expect(dto).toHaveProperty('status');
    });
  });
}); 