import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsBoolean } from 'class-validator';

export class UpdateProfileVisibilityDto {
  @ApiProperty({
    description:
      'Profile information visibility (LinkedIn, Website, Portfolio)',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  profileInformationVisible?: boolean;

  @ApiProperty({
    description: 'Bio section visibility',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  bioVisible?: boolean;

  @ApiProperty({
    description: 'Skills and interests section visibility',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  skillsInterestsVisible?: boolean;

  @ApiProperty({
    description: 'Learning goals section visibility',
    required: false,
    default: true,
  })
  @IsOptional()
  @IsBoolean()
  learningGoalsVisible?: boolean;

  @ApiProperty({
    description: 'Employment history section visibility',
    required: false,
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  employmentHistoryVisible?: boolean;
}
