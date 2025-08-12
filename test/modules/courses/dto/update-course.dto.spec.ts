import { validate } from 'class-validator';
import { UpdateCourseDto } from '../../../../src/modules/courses/dto/update-course.dto';

describe('UpdateCourseDto', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = new UpdateCourseDto();
      dto.title = 'Updated Course';
      dto.description = 'Updated Description';
      dto.duration = 180;
      dto.level = 'Intermediate';
      dto.language = 'Spanish';
      dto.deliveryMode = 'Hybrid';
      dto.imageUrl = 'https://example.com/updated-image.jpg';
      dto.githubRepoUrl = 'https://github.com/test/updated-repo';
      dto.bucketUrl = 'https://s3.amazonaws.com/updated-bucket';
      dto.instructorId = '550e8400-e29b-41d4-a716-446655440001';
      dto.organizationId = '550e8400-e29b-41d4-a716-446655440002';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with only one field', async () => {
      const dto = new UpdateCourseDto();
      dto.title = 'Updated Course';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with empty object', async () => {
      const dto = new UpdateCourseDto();

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when instructorId is not a valid UUID', async () => {
      const dto = new UpdateCourseDto();
      dto.instructorId = 'invalid-uuid';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should fail validation when organizationId is not a valid UUID', async () => {
      const dto = new UpdateCourseDto();
      dto.organizationId = 'invalid-uuid';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should pass validation when instructorId is a valid UUID', async () => {
      const dto = new UpdateCourseDto();
      dto.instructorId = '550e8400-e29b-41d4-a716-446655440001';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation when organizationId is a valid UUID', async () => {
      const dto = new UpdateCourseDto();
      dto.organizationId = '550e8400-e29b-41d4-a716-446655440002';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when duration is not a number', async () => {
      const dto = new UpdateCourseDto();
      (dto as any).duration = 'not-a-number';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isNumber');
    });

    it('should pass validation when duration is a valid number', async () => {
      const dto = new UpdateCourseDto();
      dto.duration = 180;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with partial updates', async () => {
      const dto = new UpdateCourseDto();
      dto.title = 'Updated Title';
      dto.level = 'Advanced';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });
});
