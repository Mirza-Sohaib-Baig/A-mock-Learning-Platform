import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { UserProfile } from '../entities/user-profile.entity';
import { ProfileQuestion } from '../entities/profile-question.entity';
import { ProfileQuestionAnswer } from '../entities/profile-question-answer.entity';
import { CareerObjective } from '../entities/career-objective.entity';
import { LearningGoal } from '../entities/learning-goal.entity';
import { EmploymentHistory } from '../entities/employment-history.entity';
import { Certificate } from '../entities/certificate.entity';
import { ProfileCompletionService } from './profile-completion.service';
import { UpdateUserProfileDto } from '../dto/update-profile-completion.dto';
import { CreateProfileQuestionAnswerDto, UpdateProfileQuestionAnswerDto } from '../dto/profile-question.dto';
import { CreateCareerObjectiveDto, UpdateCareerObjectiveDto } from '../dto/career-objective.dto';
import { CreateLearningGoalDto, UpdateLearningGoalDto } from '../dto/learning-goal.dto';
import { CreateEmploymentHistoryDto, UpdateEmploymentHistoryDto } from '../dto/employment-history.dto';
import { CreateCertificateDto, UpdateCertificateDto } from '../dto/certificate.dto';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserProfile)
    private userProfileRepository: Repository<UserProfile>,
    @InjectRepository(ProfileQuestion)
    private profileQuestionRepository: Repository<ProfileQuestion>,
    @InjectRepository(ProfileQuestionAnswer)
    private profileQuestionAnswerRepository: Repository<ProfileQuestionAnswer>,
    @InjectRepository(CareerObjective)
    private careerObjectiveRepository: Repository<CareerObjective>,
    @InjectRepository(LearningGoal)
    private learningGoalRepository: Repository<LearningGoal>,
    @InjectRepository(EmploymentHistory)
    private employmentHistoryRepository: Repository<EmploymentHistory>,
    @InjectRepository(Certificate)
    private certificateRepository: Repository<Certificate>,
    private profileCompletionService: ProfileCompletionService,
  ) {}

  // ===== PROFILE QUESTIONS & ANSWERS =====

  /**
   * Get all active profile questions for students
   */
  async getProfileQuestions(): Promise<ProfileQuestion[]> {
    return this.profileQuestionRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' }
    });
  }

  /**
   * Get user's answers to profile questions
   */
  async getUserProfileAnswers(userId: string): Promise<ProfileQuestionAnswer[]> {
    return this.profileQuestionAnswerRepository.find({
      where: { user: { userId } },
      relations: ['question'],
      order: { answeredAt: 'ASC' }
    });
  }

  /**
   * Answer a profile question
   */
  async answerProfileQuestion(
    userId: string, 
    createAnswerDto: CreateProfileQuestionAnswerDto
  ): Promise<ProfileQuestionAnswer> {
    // Check if question exists and is active
    const question = await this.profileQuestionRepository.findOne({
      where: { id: createAnswerDto.questionId, isActive: true }
    });

    if (!question) {
      throw new NotFoundException('Profile question not found or inactive');
    }

    // Check if user already answered this question
    const existingAnswer = await this.profileQuestionAnswerRepository.findOne({
      where: { 
        user: { userId }, 
        question: { id: createAnswerDto.questionId } 
      }
    });

    if (existingAnswer) {
      // Update existing answer
      existingAnswer.answerValue = createAnswerDto.answerValue;
      existingAnswer.answerMetadata = createAnswerDto.answerMetadata || existingAnswer.answerMetadata;
      existingAnswer.updatedAt = new Date();
      return this.profileQuestionAnswerRepository.save(existingAnswer);
    }

    // Create new answer
    const answer = this.profileQuestionAnswerRepository.create({
      user: { userId },
      question: { id: createAnswerDto.questionId },
      answerValue: createAnswerDto.answerValue,
      answerMetadata: createAnswerDto.answerMetadata,
    });

    return this.profileQuestionAnswerRepository.save(answer);
  }

  /**
   * Update user's answer to a profile question
   */
  async updateProfileAnswer(
    userId: string,
    answerId: string,
    updateAnswerDto: UpdateProfileQuestionAnswerDto
  ): Promise<ProfileQuestionAnswer> {
    const answer = await this.profileQuestionAnswerRepository.findOne({
      where: { id: answerId, user: { userId } },
      relations: ['question']
    });

    if (!answer) {
      throw new NotFoundException('Profile answer not found');
    }

    Object.assign(answer, updateAnswerDto);
    answer.updatedAt = new Date();
    
    return this.profileQuestionAnswerRepository.save(answer);
  }

  // ===== BASIC PROFILE =====

  /**
   * Get user's basic profile
   */
  async getUserProfile(userId: string): Promise<UserProfile> {
    const profile = await this.userProfileRepository.findOne({
      where: { user: { userId } }
    });

    if (!profile) {
      throw new NotFoundException('User profile not found');
    }

    return profile;
  }

  /**
   * Update user's basic profile
   */
  async updateUserProfile(
    userId: string, 
    updateProfileDto: UpdateUserProfileDto
  ): Promise<UserProfile> {
    let profile = await this.userProfileRepository.findOne({
      where: { user: { userId } }
    });

    if (!profile) {
      // Create new profile if it doesn't exist
      profile = this.userProfileRepository.create({
        user: { userId },
        ...updateProfileDto
      });
    } else {
      // Update existing profile
      Object.assign(profile, updateProfileDto);
    }

    return this.userProfileRepository.save(profile);
  }

  // ===== CAREER OBJECTIVES =====

  /**
   * Get user's career objectives
   */
  async getCareerObjectives(userId: string): Promise<CareerObjective[]> {
    return this.careerObjectiveRepository.find({
      where: { user: { userId } },
      order: { sortOrder: 'ASC' }
    });
  }

  /**
   * Create a new career objective
   */
  async createCareerObjective(
    userId: string, 
    createDto: CreateCareerObjectiveDto
  ): Promise<CareerObjective> {
    const objective = this.careerObjectiveRepository.create({
      user: { userId },
      ...createDto
    });

    return this.careerObjectiveRepository.save(objective);
  }

  /**
   * Update a career objective
   */
  async updateCareerObjective(
    userId: string,
    objectiveId: string,
    updateDto: UpdateCareerObjectiveDto
  ): Promise<CareerObjective> {
    const objective = await this.careerObjectiveRepository.findOne({
      where: { id: objectiveId, user: { userId } }
    });

    if (!objective) {
      throw new NotFoundException('Career objective not found');
    }

    Object.assign(objective, updateDto);
    objective.updatedAt = new Date();
    
    return this.careerObjectiveRepository.save(objective);
  }

  /**
   * Delete a career objective
   */
  async deleteCareerObjective(userId: string, objectiveId: string): Promise<void> {
    const result = await this.careerObjectiveRepository.delete({
      id: objectiveId,
      user: { userId }
    });

    if (result.affected === 0) {
      throw new NotFoundException('Career objective not found');
    }
  }

  // ===== LEARNING GOALS =====

  /**
   * Get user's learning goals
   */
  async getLearningGoals(userId: string): Promise<LearningGoal[]> {
    return this.learningGoalRepository.find({
      where: { user: { userId } },
      order: { sortOrder: 'ASC' }
    });
  }

  /**
   * Create a new learning goal
   */
  async createLearningGoal(
    userId: string, 
    createDto: CreateLearningGoalDto
  ): Promise<LearningGoal> {
    const goal = this.learningGoalRepository.create({
      user: { userId },
      ...createDto
    });

    return this.learningGoalRepository.save(goal);
  }

  /**
   * Update a learning goal
   */
  async updateLearningGoal(
    userId: string,
    goalId: string,
    updateDto: UpdateLearningGoalDto
  ): Promise<LearningGoal> {
    const goal = await this.learningGoalRepository.findOne({
      where: { id: goalId, user: { userId } }
    });

    if (!goal) {
      throw new NotFoundException('Learning goal not found');
    }

    Object.assign(goal, updateDto);
    goal.updatedAt = new Date();
    
    return this.learningGoalRepository.save(goal);
  }

  /**
   * Delete a learning goal
   */
  async deleteLearningGoal(userId: string, goalId: string): Promise<void> {
    const result = await this.learningGoalRepository.delete({
      id: goalId,
      user: { userId }
    });

    if (result.affected === 0) {
      throw new NotFoundException('Learning goal not found');
    }
  }

  // ===== EMPLOYMENT HISTORY =====

  /**
   * Get user's employment history
   */
  async getEmploymentHistory(userId: string): Promise<EmploymentHistory[]> {
    return this.employmentHistoryRepository.find({
      where: { user: { userId } },
      order: { sortOrder: 'ASC' }
    });
  }

  /**
   * Create a new employment history entry
   */
  async createEmploymentHistory(
    userId: string, 
    createDto: CreateEmploymentHistoryDto
  ): Promise<EmploymentHistory> {
    const employment = this.employmentHistoryRepository.create({
      user: { userId },
      ...createDto
    });

    return this.employmentHistoryRepository.save(employment);
  }

  /**
   * Update an employment history entry
   */
  async updateEmploymentHistory(
    userId: string,
    employmentId: string,
    updateDto: UpdateEmploymentHistoryDto
  ): Promise<EmploymentHistory> {
    const employment = await this.employmentHistoryRepository.findOne({
      where: { id: employmentId, user: { userId } }
    });

    if (!employment) {
      throw new NotFoundException('Employment history not found');
    }

    Object.assign(employment, updateDto);
    employment.updatedAt = new Date();
    
    return this.employmentHistoryRepository.save(employment);
  }

  /**
   * Delete an employment history entry
   */
  async deleteEmploymentHistory(userId: string, employmentId: string): Promise<void> {
    const result = await this.employmentHistoryRepository.delete({
      id: employmentId,
      user: { userId }
    });

    if (result.affected === 0) {
      throw new NotFoundException('Employment history not found');
    }
  }

  // ===== CERTIFICATES =====

  /**
   * Get user's certificates
   */
  async getCertificates(userId: string): Promise<Certificate[]> {
    return this.certificateRepository.find({
      where: { user: { userId } },
      order: { sortOrder: 'ASC' }
    });
  }

  /**
   * Create a new certificate
   */
  async createCertificate(
    userId: string, 
    createDto: CreateCertificateDto
  ): Promise<Certificate> {
    const certificate = this.certificateRepository.create({
      user: { userId },
      ...createDto
    });

    return this.certificateRepository.save(certificate);
  }

  /**
   * Update a certificate
   */
  async updateCertificate(
    userId: string,
    certificateId: string,
    updateDto: UpdateCertificateDto
  ): Promise<Certificate> {
    const certificate = await this.certificateRepository.findOne({
      where: { id: certificateId, user: { userId } }
    });

    if (!certificate) {
      throw new NotFoundException('Certificate not found');
    }

    Object.assign(certificate, updateDto);
    certificate.updatedAt = new Date();
    
    return this.certificateRepository.save(certificate);
  }

  /**
   * Delete a certificate
   */
  async deleteCertificate(userId: string, certificateId: string): Promise<void> {
    const result = await this.certificateRepository.delete({
      id: certificateId,
      user: { userId }
    });

    if (result.affected === 0) {
      throw new NotFoundException('Certificate not found');
    }
  }

  // ===== PROFILE COMPLETION =====

  /**
   * Get user's profile completion data
   */
  async getProfileCompletion(userId: string) {
    const questions = await this.getProfileQuestions();
    const userAnswers = await this.getUserProfileAnswers(userId);
    
    return this.profileCompletionService.calculateProfileCompletion(questions, userAnswers);
  }

  /**
   * Get complete profile summary for student
   */
  async getCompleteProfile(userId: string) {
    const [
      profile,
      questions,
      userAnswers,
      careerObjectives,
      learningGoals,
      employmentHistory,
      certificates
    ] = await Promise.all([
      this.getUserProfile(userId),
      this.getProfileQuestions(),
      this.getUserProfileAnswers(userId),
      this.getCareerObjectives(userId),
      this.getLearningGoals(userId),
      this.getEmploymentHistory(userId),
      this.getCertificates(userId)
    ]);

    const completionData = this.profileCompletionService.calculateProfileCompletion(questions, userAnswers);

    return {
      profile,
      profileCompletion: completionData,
      careerObjectives,
      learningGoals,
      employmentHistory,
      certificates,
      questionsStatus: this.profileCompletionService.getProfileQuestionsStatus(questions, userAnswers)
    };
  }
} 