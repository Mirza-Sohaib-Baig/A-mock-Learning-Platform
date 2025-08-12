import { validate } from 'class-validator';
import { CreateCourseDto } from '../../../../src/modules/courses/dto/create-course.dto';

describe('CreateCourseDto', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      dto.description = 'Test Description';
      dto.duration = 120;
      dto.level = 'Beginner';
      dto.language = 'English';
      dto.deliveryMode = 'Online';
      dto.imageUrl = 'https://example.com/image.jpg';
      dto.githubRepoUrl = 'https://github.com/test/repo';
      dto.bucketUrl = 'https://s3.amazonaws.com/test-bucket';
      dto.instructorId = '550e8400-e29b-41d4-a716-446655440001';
      dto.organizationId = '550e8400-e29b-41d4-a716-446655440002';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with only required fields', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when title is missing', async () => {
      const dto = new CreateCourseDto();
      dto.description = 'Test Description';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isNotEmpty');
    });

    it('should fail validation when title is empty', async () => {
      const dto = new CreateCourseDto();
      dto.title = '';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isNotEmpty');
    });

    it('should fail validation when instructorId is not a valid UUID', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      dto.instructorId = 'invalid-uuid';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should fail validation when organizationId is not a valid UUID', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      dto.organizationId = 'invalid-uuid';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should pass validation when instructorId is a valid UUID', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      dto.instructorId = '550e8400-e29b-41d4-a716-446655440001';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation when organizationId is a valid UUID', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      dto.organizationId = '550e8400-e29b-41d4-a716-446655440002';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when duration is not a number', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      (dto as any).duration = 'not-a-number';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isNumber');
    });

    it('should pass validation when duration is a valid number', async () => {
      const dto = new CreateCourseDto();
      dto.title = 'Test Course';
      dto.duration = 120;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });
});
