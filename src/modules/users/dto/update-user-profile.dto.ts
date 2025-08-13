import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsArray, IsEnum } from 'class-validator';

export enum CareerStage {
  Learner = 'Learner',
  Interns = 'Interns',
  JuniorDeveloper = 'Junior Developer',
  DevOpsEngineer = 'DevOps Engineer'
}

export class UpdateUserProfileDto {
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

  @ApiProperty({ description: 'Skills and interests', type: [String], required: false })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skillsAndInterests?: string[];

  @ApiProperty({ description: 'Career stage', enum: CareerStage, required: false })
  @IsOptional()
  @IsEnum(CareerStage)
  careerStage?: CareerStage;
} 