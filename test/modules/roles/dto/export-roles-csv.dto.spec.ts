import { validate } from 'class-validator';
import { ExportRolesCsvDto } from '../../../../src/modules/roles/dto/export-roles-csv.dto';

describe('ExportRolesCsvDto', () => {
  describe('validation', () => {
    it('should pass validation with roleIds', async () => {
      const dto = new ExportRolesCsvDto();
      dto.roleIds = [
        '550e8400-e29b-41d4-a716-446655440000',
        '550e8400-e29b-41d4-a716-446655440001',
        '550e8400-e29b-41d4-a716-446655440002'
      ];

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with exportAll', async () => {
      const dto = new ExportRolesCsvDto();
      dto.exportAll = 'all';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation when both roleIds and exportAll are provided (ValidateIf allows this)', async () => {
      const dto = new ExportRolesCsvDto();
      dto.roleIds = ['550e8400-e29b-41d4-a716-446655440000'];
      dto.exportAll = 'all';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation when neither roleIds nor exportAll are provided (both are optional)', async () => {
      const dto = new ExportRolesCsvDto();

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when roleIds is empty array', async () => {
      const dto = new ExportRolesCsvDto();
      dto.roleIds = [];

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });

    it('should fail validation when exportAll is not "all"', async () => {
      const dto = new ExportRolesCsvDto();
      dto.exportAll = 'something-else';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
    });
  });

  describe('structure', () => {
    it('should have roleIds property', () => {
      const dto = new ExportRolesCsvDto();
      expect(dto).toHaveProperty('roleIds');
    });

    it('should have exportAll property', () => {
      const dto = new ExportRolesCsvDto();
      expect(dto).toHaveProperty('exportAll');
    });
  });
}); 