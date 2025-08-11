import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsUUID, IsOptional, IsBoolean } from 'class-validator';
import { InteractionType } from '../entities/user-resource-interaction.entity';

export class CreateResourceInteractionDto {
  @ApiProperty({
    description: 'The ID of the resource to interact with',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  resourceId: string;

  @ApiProperty({
    description: 'The type of interaction',
    enum: InteractionType,
    example: InteractionType.FAVORITE,
  })
  @IsEnum(InteractionType)
  interactionType: InteractionType;
}

export class UpdateResourceInteractionDto {
  @ApiProperty({
    description: 'Whether the interaction is active',
    example: true,
  })
  @IsBoolean()
  isActive: boolean;
}

export class ResourceInteractionResponseDto {
  @ApiProperty({
    description: 'The interaction ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  interactionId: string;

  @ApiProperty({
    description: 'The user ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  userId: string;

  @ApiProperty({
    description: 'The resource ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  resourceId: string;

  @ApiProperty({
    description: 'The type of interaction',
    enum: InteractionType,
    example: InteractionType.FAVORITE,
  })
  interactionType: InteractionType;

  @ApiProperty({
    description: 'Whether the interaction is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'When the interaction was created',
    example: '2024-01-01T00:00:00.000Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'When the interaction was last updated',
    example: '2024-01-01T00:00:00.000Z',
  })
  updatedAt: Date;
} 