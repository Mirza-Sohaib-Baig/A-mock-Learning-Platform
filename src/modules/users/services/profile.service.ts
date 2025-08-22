import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserProfile } from '../entities/user-profile.entity';
import { CareerObjective } from '../entities/career-objective.entity';
import { LearningGoal } from '../entities/learning-goal.entity';
import { EmploymentHistory } from '../entities/employment-history.entity';
import { ProfileQuestion } from '../entities/profile-question.entity';
import { ProfileQuestionAnswer } from '../entities/profile-question-answer.entity';
import { CreateCareerObjectiveDto, UpdateCareerObjectiveDto } from '../dto/career-objective.dto';
import { CreateLearningGoalDto, UpdateLearningGoalDto } from '../dto/learning-goal.dto';
import { CreateEmploymentHistoryDto, UpdateEmploymentHistoryDto } from '../dto/employment-history.dto';
import { CreateProfileQuestionAnswerDto, UpdateProfileQuestionAnswerDto } from '../dto/profile-question.dto';
import { UpdateUserProfileDto } from '../dto/update-user-profile.dto';
import { ProfileCompletionService } from './profile-completion.service';
import { User } from '../entities/user.entity';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { UploadResumeDto, ResumeResponseDto } from '../dto/resume.dto';
import { ProfileImageResponseDto, BannerImageResponseDto, UserImagesResponseDto } from '../dto/profile-image.dto';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(UserProfile)
    private userProfileRepository: Repository<UserProfile>,
    @InjectRepository(CareerObjective)
    private careerObjectiveRepository: Repository<CareerObjective>,
    @InjectRepository(LearningGoal)
    private learningGoalRepository: Repository<LearningGoal>,
    @InjectRepository(EmploymentHistory)
    private employmentHistoryRepository: Repository<EmploymentHistory>,
    @InjectRepository(ProfileQuestion)
    private profileQuestionRepository: Repository<ProfileQuestion>,
    @InjectRepository(ProfileQuestionAnswer)
    private profileQuestionAnswerRepository: Repository<ProfileQuestionAnswer>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private profileCompletionService: ProfileCompletionService,
    private attachmentsService: AttachmentsService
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
      order: { createdAt: 'ASC' }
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
    return this.getOrCreateUserProfile(userId);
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

  /**
   * Get or create user profile if it doesn't exist
   */
  async getOrCreateUserProfile(userId: string): Promise<UserProfile> {
    let profile = await this.userProfileRepository.findOne({
      where: { user: { userId } },
      relations: ['user'],
      select: {
        user: {
          userId: true,
          email: true,
          firstName: true,
          lastName: true,
          imageUrl: true,
          roles: true,
          bannerUrl: true,
        }
      }
    });

    if (!profile) {
      // Create default profile if it doesn't exist
      profile = this.userProfileRepository.create({
        user: { userId },
        careerStage: 'Learner',
        skillsAndInterests: [],
      });
      profile = await this.userProfileRepository.save(profile);
    }

    return profile;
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
    const employment = new EmploymentHistory();
    
    employment.user = { userId } as User;
    employment.jobTitle = createDto.jobTitle;
    employment.companyName = createDto.companyName;
    employment.employmentType = createDto.employmentType;
    employment.workMode = createDto.workMode;
    employment.startDate = new Date(createDto.startDate);
    
    // Handle endDate - set to null if isCurrent and no endDate, otherwise convert to Date
    if (createDto.isCurrent && (!createDto.endDate || createDto.endDate.trim() === '')) {
      employment.endDate = null;
    } else if (createDto.endDate) {
      employment.endDate = new Date(createDto.endDate);
    }
    
    employment.isCurrent = createDto.isCurrent || false;
    employment.location = createDto.location || null;
    employment.salary = createDto.salary || null;
    employment.salaryCurrency = createDto.salaryCurrency || 'USD';
    employment.description = createDto.description || null;
    employment.responsibilities = createDto.responsibilities || null;
    employment.sortOrder = createDto.sortOrder || 1;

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

    // Create a processed update object with converted dates
    const processedUpdate: any = { ...updateDto };
    
    // Handle endDate - set to null if isCurrent and no endDate, otherwise convert to Date
    if (updateDto.isCurrent && (!updateDto.endDate || updateDto.endDate.trim() === '')) {
      processedUpdate.endDate = null;
    } else if (updateDto.endDate) {
      processedUpdate.endDate = new Date(updateDto.endDate);
    }

    // Convert startDate if provided
    if (updateDto.startDate) {
      processedUpdate.startDate = new Date(updateDto.startDate);
    }

    Object.assign(employment, processedUpdate);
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
    // Ensure user profile exists
    const profile = await this.getOrCreateUserProfile(userId);
    
    const [
      questions,
      userAnswers,
      careerObjectives,
      learningGoals,
      employmentHistory,
      // certificates
    ] = await Promise.all([
      this.getProfileQuestions(),
      this.getUserProfileAnswers(userId),
      this.getCareerObjectives(userId),
      this.getLearningGoals(userId),
      this.getEmploymentHistory(userId),
      // this.getCertificates(userId) // Removed as per edit hint
    ]);

    const completionData = this.profileCompletionService.calculateProfileCompletion(questions, userAnswers);

    return {
      profile,
      profileCompletion: completionData,
      careerObjectives,
      learningGoals,
      employmentHistory,
      // certificates, // Removed as per edit hint
      questionsStatus: this.profileCompletionService.getProfileQuestionsStatus(questions, userAnswers)
    };
  }

  // ===== RESUME MANAGEMENT =====

  /**
   * Upload a resume for the user
   */
  async uploadResume(
    userId: string, 
    file: Express.Multer.File, 
    uploadDto: UploadResumeDto
  ): Promise<ResumeResponseDto> {
    // Get or create user profile
    const profile = await this.getOrCreateUserProfile(userId);

    // Upload the resume file using attachments service
    const attachment = await this.attachmentsService.uploadAttachment({
      file,
      attachableType: 'User',
      attachableId: userId,
      field: 'resume',
      uploadedById: userId,
    });

    // Update profile with resume path
    profile.resumePath = attachment.filePath;
    await this.userProfileRepository.save(profile);

    // Return resume response
    return {
      resumePath: attachment.filePath,
      title: uploadDto.title,
      description: uploadDto.description,
      fileName: attachment.fileName,
      originalName: attachment.originalName,
      fileSize: attachment.fileSize,
      mimeType: attachment.mimeType,
      uploadedAt: attachment.createdAt,
      downloadUrl: `/api/uploads/${attachment.filePath}`,
    };
  }

  /**
   * Get user's current resume information
   */
  async getResume(userId: string): Promise<ResumeResponseDto | null> {
    const profile = await this.getOrCreateUserProfile(userId);
    
    if (!profile.resumePath) {
      return null;
    }

    // Get attachment details from the file path
    const attachments = await this.attachmentsService.getAttachments('User', userId, 'resume');
    const resumeAttachment = attachments[0]; // Should be only one resume per user

    if (!resumeAttachment) {
      return null;
    }

    return {
      resumePath: profile.resumePath,
      title: 'Resume', // Default title since we don't store it separately
      description: undefined,
      fileName: resumeAttachment.fileName,
      originalName: resumeAttachment.originalName,
      fileSize: resumeAttachment.fileSize,
      mimeType: resumeAttachment.mimeType,
      uploadedAt: resumeAttachment.createdAt,
      downloadUrl: `/api/uploads/${profile.resumePath}`,
    };
  }

  /**
   * Delete user's current resume
   */
  async deleteResume(userId: string): Promise<void> {
    const profile = await this.getOrCreateUserProfile(userId);
    
    if (!profile.resumePath) {
      throw new NotFoundException('No resume found to delete');
    }

    // Get attachment to delete the file
    const attachments = await this.attachmentsService.getAttachments('User', userId, 'resume');
    const resumeAttachment = attachments[0];

    if (resumeAttachment) {
      // Delete the attachment (this will also delete the file)
      await this.attachmentsService.deleteAttachment(resumeAttachment.attachmentId);
    }

    // Clear resume path from profile
    profile.resumePath = null;
    await this.userProfileRepository.save(profile);
  }

  // ===== PROFILE IMAGE MANAGEMENT =====

  /**
   * Helper method to get file extension from file path
   */
  private getFileExtension(filePath: string): string {
    const parts = filePath.split('.');
    return parts[parts.length - 1] || 'jpg';
  }

  /**
   * Helper method to get the actual filename from file path
   */
  private getFileNameFromPath(filePath: string): string {
    const parts = filePath.split('/');
    return parts[parts.length - 1] || 'unknown';
  }

  /**
   * Upload a profile image for the user
   */
  async uploadProfileImage(
    userId: string, 
    file: Express.Multer.File
  ): Promise<ProfileImageResponseDto> {
    // Get user entity to update imageUrl
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Upload the profile image file using attachments service
    const attachment = await this.attachmentsService.uploadAttachment({
      file,
      attachableType: 'User',
      attachableId: userId,
      field: 'avatar',
      uploadedById: userId,
    });

    // Update user's imageUrl field
    user.imageUrl = attachment.filePath;
    await this.userRepository.save(user);

    // Get image dimensions (basic implementation - you might want to use sharp library for this)
    const dimensions = { width: 400, height: 400 }; // Default dimensions

    // Return profile image response
    return {
      imageUrl: attachment.filePath,
      fileName: attachment.fileName,
      originalName: attachment.originalName,
      fileSize: attachment.fileSize,
      mimeType: attachment.mimeType,
      dimensions,
      uploadedAt: attachment.createdAt,
      displayUrl: `/api/uploads/${attachment.filePath}`,
    };
  }

  /**
   * Get user's current profile image information
   */
  async getProfileImage(userId: string): Promise<ProfileImageResponseDto | null> {
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user || !user.imageUrl) {
      return null;
    }

    // Get attachment details from the file path
    const attachments = await this.attachmentsService.getAttachments('User', userId, 'avatar');
    const profileImageAttachment = attachments[0]; // Should be only one profile image per user

    if (!profileImageAttachment) {
      return null;
    }

    // Get image dimensions (basic implementation)
    const dimensions = { width: 400, height: 400 }; // Default dimensions

    return {
      imageUrl: user.imageUrl,
      fileName: profileImageAttachment.fileName,
      originalName: profileImageAttachment.originalName,
      fileSize: profileImageAttachment.fileSize,
      mimeType: profileImageAttachment.mimeType,
      dimensions,
      uploadedAt: profileImageAttachment.createdAt,
      displayUrl: `/api/uploads/${user.imageUrl}`,
    };
  }

  /**
   * Delete user's current profile image
   */
  async deleteProfileImage(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user || !user.imageUrl) {
      throw new NotFoundException('No profile image found to delete');
    }

    // Get attachment to delete the file
    const attachments = await this.attachmentsService.getAttachments('User', userId, 'avatar');
    const profileImageAttachment = attachments[0];

    if (profileImageAttachment) {
      // Delete the attachment (this will also delete the file)
      await this.attachmentsService.deleteAttachment(profileImageAttachment.attachmentId);
    }

    // Clear imageUrl from user
    user.imageUrl = null;
    await this.userRepository.save(user);
  }

  // ===== BANNER IMAGE MANAGEMENT =====

  /**
   * Upload a banner image for the user
   */
  async uploadBannerImage(
    userId: string, 
    file: Express.Multer.File
  ): Promise<BannerImageResponseDto> {
    // Get user entity to update bannerUrl
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Upload the banner image file using attachments service
    const attachment = await this.attachmentsService.uploadAttachment({
      file,
      attachableType: 'User',
      attachableId: userId,
      field: 'banner',
      uploadedById: userId,
    });

    // Update user's bannerUrl field
    user.bannerUrl = attachment.filePath;
    await this.userRepository.save(user);

    // Get image dimensions (basic implementation - you might want to use sharp library for this)
    const dimensions = { width: 1200, height: 400 }; // Default dimensions for banner

    // Return banner image response
    return {
      bannerUrl: attachment.filePath,
      fileName: attachment.fileName,
      originalName: attachment.originalName,
      fileSize: attachment.fileSize,
      mimeType: attachment.mimeType,
      dimensions,
      uploadedAt: attachment.createdAt,
      displayUrl: `/api/uploads/${attachment.filePath}`,
    };
  }

  /**
   * Get user's current banner image information
   */
  async getBannerImage(userId: string): Promise<BannerImageResponseDto | null> {
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user || !user.bannerUrl) {
      return null;
    }

    // Get attachment details from the file path
    const attachments = await this.attachmentsService.getAttachments('User', userId, 'banner');
    const bannerImageAttachment = attachments[0]; // Should be only one banner image per user

    if (!bannerImageAttachment) {
      return null;
    }

    // Get image dimensions (basic implementation)
    const dimensions = { width: 1200, height: 400 }; // Default dimensions

    return {
      bannerUrl: user.bannerUrl,
      fileName: bannerImageAttachment.fileName,
      originalName: bannerImageAttachment.originalName,
      fileSize: bannerImageAttachment.fileSize,
      mimeType: bannerImageAttachment.mimeType,
      dimensions,
      uploadedAt: bannerImageAttachment.createdAt,
      displayUrl: `/api/uploads/${user.bannerUrl}`,
    };
  }

  /**
   * Delete user's current banner image
   */
  async deleteBannerImage(userId: string): Promise<void> {
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user || !user.bannerUrl) {
      throw new NotFoundException('No banner image found to delete');
    }

    // Get attachment to delete the file
    const attachments = await this.attachmentsService.getAttachments('User', userId, 'banner');
    const bannerImageAttachment = attachments[0];

    if (bannerImageAttachment) {
      // Delete the attachment (this will also delete the file)
      await this.attachmentsService.deleteAttachment(bannerImageAttachment.attachmentId);
    }

    // Clear bannerUrl from user
    user.bannerUrl = null;
    await this.userRepository.save(user);
  }

  /**
   * Get all user images (profile and banner)
   */
  async getUserImages(userId: string): Promise<UserImagesResponseDto> {
    const profileImage = await this.getProfileImage(userId);
    const bannerImage = await this.getBannerImage(userId);

    return {
      profileImage: profileImage || undefined,
      bannerImage: bannerImage || undefined,
    };
  }
} 