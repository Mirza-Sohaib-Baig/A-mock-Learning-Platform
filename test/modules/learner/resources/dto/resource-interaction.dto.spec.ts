import { validate } from 'class-validator';
import { CreateResourceInteractionDto } from '../../../../../src/modules/learner/resources/dto/resource-interaction.dto';
import { InteractionType } from '../../../../../src/modules/learner/resources/entities/user-resource-interaction.entity';

describe('CreateResourceInteractionDto', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';
      dto.interactionType = InteractionType.LIKE;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when resourceId is missing', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.interactionType = InteractionType.LIKE;

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should fail validation when resourceId is not a valid UUID', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = 'invalid-uuid';
      dto.interactionType = InteractionType.LIKE;

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should fail validation when interactionType is missing', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isEnum');
    });

    it('should fail validation when interactionType is not a valid enum value', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';
      dto.interactionType = 'invalid_type' as any;

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isEnum');
    });

    it('should pass validation with DISLIKE interaction type', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';
      dto.interactionType = InteractionType.DISLIKE;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with FAVORITE interaction type', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';
      dto.interactionType = InteractionType.FAVORITE;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });

  describe('data types', () => {
    it('should accept string resourceId', () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';
      dto.interactionType = InteractionType.LIKE;

      expect(typeof dto.resourceId).toBe('string');
      expect(dto.resourceId).toBe('550e8400-e29b-41d4-a716-446655440000');
    });

    it('should accept InteractionType enum values', () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '550e8400-e29b-41d4-a716-446655440000';
      dto.interactionType = InteractionType.LIKE;

      expect(dto.interactionType).toBe(InteractionType.LIKE);
      expect(Object.values(InteractionType)).toContain(dto.interactionType);
    });
  });

  describe('edge cases', () => {
    it('should handle empty string resourceId', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = '';
      dto.interactionType = InteractionType.LIKE;

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints).toHaveProperty('isUuid');
    });

    it('should handle null values', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = null as any;
      dto.interactionType = null as any;

      const errors = await validate(dto);
      expect(errors).toHaveLength(2);
    });

    it('should handle undefined values', async () => {
      const dto = new CreateResourceInteractionDto();
      dto.resourceId = undefined as any;
      dto.interactionType = undefined as any;

      const errors = await validate(dto);
      expect(errors).toHaveLength(2);
    });
  });
});
