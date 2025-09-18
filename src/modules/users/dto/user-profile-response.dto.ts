import { ApiProperty } from '@nestjs/swagger';
import { CareerObjectiveResponseDto } from './career-objective.dto';
import { LearningGoalResponseDto } from './learning-goal.dto';
import { EmploymentHistoryResponseDto } from './employment-history.dto';

export class UserProfileResponseDto {
  @ApiProperty({ description: 'User profile ID' })
  id: string;

  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'User bio', required: false })
  bio?: string | null;

  @ApiProperty({ description: 'LinkedIn URL', required: false })
  linkedinUrl?: string | null;

  @ApiProperty({ description: 'Website URL', required: false })
  websiteUrl?: string | null;

  @ApiProperty({ description: 'Portfolio URL', required: false })
  portfolioUrl?: string | null;

  @ApiProperty({ description: 'Phone number', required: false })
  phone?: string | null;

  @ApiProperty({ description: 'Resume file path', required: false })
  resumePath?: string | null;

  @ApiProperty({ description: 'Career stage', required: false })
  careerStage?: string;

  @ApiProperty({ description: 'Skills and interests', type: [String] })
  skillsAndInterests: string[];

  @ApiProperty({
    description: 'Career objectives',
    type: [CareerObjectiveResponseDto],
  })
  careerObjectives?: CareerObjectiveResponseDto[];

  @ApiProperty({
    description: 'Learning goals',
    type: [LearningGoalResponseDto],
  })
  learningGoals?: LearningGoalResponseDto[];

  @ApiProperty({
    description: 'Employment history',
    type: [EmploymentHistoryResponseDto],
  })
  employmentHistory?: EmploymentHistoryResponseDto[];

  @ApiProperty({ description: 'Profile completion percentage' })
  profileCompletion: number;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at timestamp' })
  updatedAt: Date;

  // Profile Visibility Settings
  @ApiProperty({ description: 'Profile information visibility' })
  profileInformationVisible: boolean;

  @ApiProperty({ description: 'Bio section visibility' })
  bioVisible: boolean;

  @ApiProperty({ description: 'Skills and interests section visibility' })
  skillsInterestsVisible: boolean;

  @ApiProperty({ description: 'Learning goals section visibility' })
  learningGoalsVisible: boolean;

  @ApiProperty({ description: 'Employment history section visibility' })
  employmentHistoryVisible: boolean;
}

export class UserProfileSummaryDto {
  @ApiProperty({ description: 'User ID' })
  userId: string;

  @ApiProperty({ description: 'Profile completion percentage' })
  profileCompletion: number;

  @ApiProperty({ description: 'Career objectives count' })
  careerObjectivesCount: number;

  @ApiProperty({ description: 'Learning goals count' })
  learningGoalsCount: number;

  @ApiProperty({ description: 'Employment history count' })
  employmentHistoryCount: number;

  @ApiProperty({ description: 'Profile questions answered count' })
  questionsAnsweredCount: number;
}
