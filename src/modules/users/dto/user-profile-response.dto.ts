import { CareerObjectiveResponseDto } from './career-objective.dto';
import { LearningGoalResponseDto } from './learning-goal.dto';
import { EmploymentHistoryResponseDto } from './employment-history.dto';
import { CertificateResponseDto } from './certificate.dto';
import { ProfileCompletionData } from '../services/profile-completion.service';

export class UserProfileResponseDto {
  id: string;
  bio?: string;
  linkedinUrl?: string;
  websiteUrl?: string;
  portfolioUrl?: string;
  phone?: string;
  resumePath?: string;
  
  // Profile completion questions
  experienceLevel?: string;
  educationLevel?: string;
  learningPreference?: string;
  
  // Skills and interests (combined as one field)
  skillsAndInterests?: string[];
  
  // Career information
  careerStage: string;
  
  // Timestamps
  createdAt: Date;
  updatedAt: Date;
  
  // Profile completion data
  profileCompletion: ProfileCompletionData;
  
  // Related entities
  careerObjectives?: CareerObjectiveResponseDto[];
  learningGoals?: LearningGoalResponseDto[];
  employmentHistory?: EmploymentHistoryResponseDto[];
  certificates?: CertificateResponseDto[];
}

export class UserProfileSummaryDto {
  id: string;
  bio?: string;
  skillsAndInterests?: string[];
  careerStage: string;
  profileCompletion: ProfileCompletionData;
  careerObjectivesCount: number;
  learningGoalsCount: number;
  employmentHistoryCount: number;
  certificatesCount: number;
} 