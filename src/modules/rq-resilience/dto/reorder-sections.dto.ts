import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID, IsNumber, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class SectionOrderItem {
  @ApiProperty({
    description: 'Section ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @IsUUID()
  sectionId: string;

  @ApiProperty({
    description: 'New order position',
    example: 1,
  })
  @IsNumber()
  order: number;
}

export class ReorderSectionsDto {
  @ApiProperty({
    description: 'Array of sections with their new order',
    type: [SectionOrderItem],
    example: [
      { sectionId: '123e4567-e89b-12d3-a456-426614174000', order: 1 },
      { sectionId: '123e4567-e89b-12d3-a456-426614174001', order: 2 },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SectionOrderItem)
  sections: SectionOrderItem[];
}
