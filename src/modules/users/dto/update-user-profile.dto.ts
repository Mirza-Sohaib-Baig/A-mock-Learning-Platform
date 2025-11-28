import { ApiProperty } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsArray,
  IsEnum,
  IsBoolean,
  IsEmail,
} from 'class-validator';

export enum CareerStage {
  Learner = 'Learner',
  Interns = 'Interns',
  JuniorDeveloper = 'Junior Developer',
  DevOpsEngineer = 'DevOps Engineer',
}

export class UpdateUserProfileDto {
  @ApiProperty({
    description: 'User email address',
    required: false,
    example: 'user@example.com',
  })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiProperty({
    description: 'Username',
    required: false,
    example: 'johndoe',
  })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiProperty({ description: 'User bio', required: false })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiProperty({ description: 'LinkedIn URL', required: false })
  @IsOptional()
  @IsString()
  linkedinUrl?: string;

  @ApiProperty({ description: 'Website URL', required: false })
  @IsOptional()
  @IsString()
  websiteUrl?: string;

  @ApiProperty({ description: 'Portfolio URL', required: false })
  @IsOptional()
  @IsString()
  portfolioUrl?: string;

  @ApiProperty({ description: 'Phone number', required: false })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ description: 'Resume file path', required: false })
  @IsOptional()
  @IsString()
  resumePath?: string;

  @ApiProperty({
    description: 'Skills and interests',
    type: [String],
    required: false,
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skillsAndInterests?: string[];

  @ApiProperty({
    description: 'Career stage',
    enum: CareerStage,
    required: false,
  })
  @IsOptional()
  @IsEnum(CareerStage)
  careerStage?: CareerStage;

  // Profile Visibility Settings
  @ApiProperty({
    description:
      'Profile information visibility (LinkedIn, Website, Portfolio)',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  profileInformationVisible?: boolean;

  @ApiProperty({ description: 'Bio section visibility', required: false })
  @IsOptional()
  @IsBoolean()
  bioVisible?: boolean;

  @ApiProperty({
    description: 'Skills and interests section visibility',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  skillsInterestsVisible?: boolean;

  @ApiProperty({
    description: 'Learning goals section visibility',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  learningGoalsVisible?: boolean;

  @ApiProperty({
    description: 'Employment history section visibility',
    required: false,
  })
  @IsOptional()
  @IsBoolean()
  employmentHistoryVisible?: boolean;

  @ApiProperty({
    description:
      'User timezone (e.g., "America/New_York", "Europe/London", "UTC")',
    required: false,
    example: 'America/New_York',
  })
  @IsOptional()
  @IsString()
  timezone?: string;
}
