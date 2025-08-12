import { IsEnum, IsOptional, IsString, IsArray, IsUrl, IsPhoneNumber } from 'class-validator';

export enum ExperienceLevel {
  BEGINNER = 'Beginner (0-2 years)',
  INTERMEDIATE = 'Intermediate (3-5 years)',
  ADVANCED = 'Advanced (5+years)',
  EXPERT = 'Expert (10+ years)',
}

export enum EducationLevel {
  HIGH_SCHOOL = 'High School',
  ASSOCIATE = 'Associate\'s Degree',
  BACHELOR = 'Bachelor\'s Degree',
  MASTER = 'Master\'s Degree',
}

export enum LearningPreference {
  VISUAL = 'Visual (videos, diagrams)',
  AUDITORY = 'Auditory (audio, podcasts)',
  KINESTHETIC = 'Kinesthetic (hands-on, physical)',
  TEXT_BASED = 'Text-based (articles, books)',
}

export class UpdateProfileCompletionDto {
  @IsOptional()
  @IsEnum(ExperienceLevel)
  experienceLevel?: ExperienceLevel;

  @IsOptional()
  @IsEnum(EducationLevel)
  educationLevel?: EducationLevel;

  @IsOptional()
  @IsEnum(LearningPreference)
  learningPreference?: LearningPreference;
}

export class UpdateUserProfileDto {
  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsUrl()
  linkedinUrl?: string;

  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @IsOptional()
  @IsUrl()
  portfolioUrl?: string;

  @IsOptional()
  @IsPhoneNumber()
  phone?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  skillsAndInterests?: string[];

  @IsOptional()
  @IsString()
  careerStage?: string;
} 