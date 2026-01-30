import {
  Injectable,
  NotFoundException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { UserProfile } from '../entities/user-profile.entity';
import { CareerObjective } from '../entities/career-objective.entity';
import { LearningGoal } from '../entities/learning-goal.entity';
import { EmploymentHistory } from '../entities/employment-history.entity';
import { ProfileQuestion } from '../entities/profile-question.entity';
import { ProfileQuestionAnswer } from '../entities/profile-question-answer.entity';
import {
  CreateCareerObjectiveDto,
  UpdateCareerObjectiveDto,
} from '../dto/career-objective.dto';
import {
  CreateLearningGoalDto,
  UpdateLearningGoalDto,
} from '../dto/learning-goal.dto';
import {
  CreateEmploymentHistoryDto,
  UpdateEmploymentHistoryDto,
} from '../dto/employment-history.dto';
import {
  CreateProfileQuestionAnswerDto,
  UpdateProfileQuestionAnswerDto,
} from '../dto/profile-question.dto';
import { UpdateUserProfileDto } from '../dto/update-user-profile.dto';
import { UpdateProfileVisibilityDto } from '../dto/update-profile-visibility.dto';
import { ProfileCompletionService } from './profile-completion.service';
import { User } from '../entities/user.entity';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { UploadResumeDto, ResumeResponseDto } from '../dto/resume.dto';
import {
  ProfileImageResponseDto,
  BannerImageResponseDto,
  UserImagesResponseDto,
} from '../dto/profile-image.dto';
import { Course } from '../../courses/entities/course.entity';
import { CourseProgress } from '../../learner/resources/entities/course-progress.entity';
import {
  UserCourseInteraction,
  CourseInteractionType,
} from '../../learner/courses/entities/user-course-interaction.entity';
import {
  ExamInstance,
  ExamInstanceStatus,
} from '../../exams/entities/exam-instance.entity';
import {
  AccountDataExportDto,
  BasicUserInfoDto,
  ProfileDataDto,
  CourseCompletionDto,
  CertificationDto,
  CareerObjectiveDto,
  LearningGoalDto,
  EmploymentHistoryDto,
  ExamResultDto,
} from '../dto/account-data-export.dto';
import puppeteer from 'puppeteer';

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);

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
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(CourseProgress)
    private courseProgressRepository: Repository<CourseProgress>,
    @InjectRepository(UserCourseInteraction)
    private userCourseInteractionRepository: Repository<UserCourseInteraction>,
    @InjectRepository(ExamInstance)
    private examInstanceRepository: Repository<ExamInstance>,
    private profileCompletionService: ProfileCompletionService,
    private attachmentsService: AttachmentsService,
  ) {}

  // ===== PROFILE QUESTIONS & ANSWERS =====

  /**
   * Get all active profile questions for students
   */
  async getProfileQuestions(): Promise<ProfileQuestion[]> {
    return this.profileQuestionRepository.find({
      where: { isActive: true },
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * Get user's answers to profile questions
   */
  async getUserProfileAnswers(
    userId: string,
  ): Promise<ProfileQuestionAnswer[]> {
    return this.profileQuestionAnswerRepository.find({
      where: { user: { userId } },
      relations: ['question'],
      order: { createdAt: 'ASC' },
    });
  }

  /**
   * Answer a profile question
   */
  async answerProfileQuestion(
    userId: string,
    createAnswerDto: CreateProfileQuestionAnswerDto,
  ): Promise<ProfileQuestionAnswer> {
    // Check if question exists and is active
    const question = await this.profileQuestionRepository.findOne({
      where: { id: createAnswerDto.questionId, isActive: true },
    });

    if (!question) {
      throw new NotFoundException('Profile question not found or inactive');
    }

    // Check if user already answered this question
    const existingAnswer = await this.profileQuestionAnswerRepository.findOne({
      where: {
        user: { userId },
        question: { id: createAnswerDto.questionId },
      },
    });

    if (existingAnswer) {
      // Update existing answer
      existingAnswer.answerValue = createAnswerDto.answerValue;
      existingAnswer.answerMetadata =
        createAnswerDto.answerMetadata || existingAnswer.answerMetadata;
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
    updateAnswerDto: UpdateProfileQuestionAnswerDto,
  ): Promise<ProfileQuestionAnswer> {
    const answer = await this.profileQuestionAnswerRepository.findOne({
      where: { id: answerId, user: { userId } },
      relations: ['question'],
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
   * Also handles updating email and username in the user table
   */
  async updateUserProfile(
    userId: string,
    updateProfileDto: UpdateUserProfileDto,
  ): Promise<UserProfile> {
    // Extract email and username from DTO (these go to user table, not profile table)
    const { email, username, ...profileData } = updateProfileDto;

    // Check uniqueness for email and username if provided
    if (email || username) {
      const user = await this.userRepository.findOne({
        where: { userId },
      });

      if (!user) {
        throw new NotFoundException('User not found');
      }

      // Check email uniqueness
      if (email && email !== user.email) {
        const existingEmail = await this.userRepository.findOne({
          where: { email },
        });
        if (existingEmail && existingEmail.userId !== userId) {
          throw new ConflictException('Email already in use');
        }
        user.email = email;
      }

      // Check username uniqueness
      if (username && username !== user.username) {
        const existingUsername = await this.userRepository.findOne({
          where: { username },
        });
        if (existingUsername && existingUsername.userId !== userId) {
          throw new ConflictException('Username already taken');
        }
        user.username = username;
      }

      // Save user updates if any were made
      if (email || username) {
        await this.userRepository.save(user);
      }
    }

    // Handle profile updates (everything except email/username)
    let profile = await this.userProfileRepository.findOne({
      where: { user: { userId } },
    });

    if (!profile) {
      // Create new profile if it doesn't exist
      profile = this.userProfileRepository.create({
        user: { userId },
        ...profileData,
      });
    } else {
      // Update existing profile
      Object.assign(profile, profileData);
    }

    // Save the profile
    await this.userProfileRepository.save(profile);

    // Clear timezone cache if timezone was updated
    if (profileData.timezone !== undefined) {
      const { TimezoneInterceptor } = await import(
        '../../../common/interceptors/timezone.interceptor'
      );
      TimezoneInterceptor.clearTimezoneCache(userId);
    }

    // Reload profile with user relation to include updated username/email
    const updatedProfile = await this.userProfileRepository.findOne({
      where: { user: { userId } },
      relations: ['user'],
      select: {
        user: {
          userId: true,
          email: true,
          username: true,
          firstName: true,
          lastName: true,
          imageUrl: true,
          roles: true,
          bannerUrl: true,
        },
      },
    });

    if (!updatedProfile) {
      throw new NotFoundException('Profile not found after update');
    }

    return updatedProfile;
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
          username: true,
          firstName: true,
          lastName: true,
          imageUrl: true,
          roles: true,
          bannerUrl: true,
        },
      },
    });

    if (!profile) {
      // Create default profile if it doesn't exist
      profile = this.userProfileRepository.create({
        user: { userId },
        careerStage: 'Learner',
        skillsAndInterests: [],
      });
      profile = await this.userProfileRepository.save(profile);

      // Reload with user relation after creation
      const reloadedProfile = await this.userProfileRepository.findOne({
        where: { user: { userId } },
        relations: ['user'],
        select: {
          user: {
            userId: true,
            email: true,
            username: true,
            firstName: true,
            lastName: true,
            imageUrl: true,
            roles: true,
            bannerUrl: true,
          },
        },
      });

      if (!reloadedProfile) {
        throw new NotFoundException('Profile not found after creation');
      }

      profile = reloadedProfile;
    }

    return profile;
  }

  /**
   * Update profile visibility settings
   */
  async updateProfileVisibility(
    userId: string,
    visibilityDto: UpdateProfileVisibilityDto,
  ): Promise<UserProfile> {
    let profile = await this.userProfileRepository.findOne({
      where: { user: { userId } },
    });

    if (!profile) {
      // Create new profile if it doesn't exist with visibility settings
      profile = this.userProfileRepository.create({
        user: { userId },
        careerStage: 'Learner',
        skillsAndInterests: [],
        ...visibilityDto,
      });
    } else {
      // Update existing profile with visibility settings
      Object.assign(profile, visibilityDto);
    }

    return this.userProfileRepository.save(profile);
  }

  /**
   * Get another user's profile with visibility filtering applied
   */
  async getPublicUserProfile(
    targetUserId: string,
    requestingUserId?: string,
  ): Promise<UserProfile | null> {
    const profile = await this.userProfileRepository.findOne({
      where: { user: { userId: targetUserId } },
      relations: ['user'],
      select: {
        user: {
          userId: true,
          email: true,
          firstName: true,
          lastName: true,
          imageUrl: true,
          bannerUrl: true,
        },
      },
    });

    if (!profile) {
      return null;
    }

    // If requesting their own profile, return everything
    if (requestingUserId === targetUserId) {
      return profile;
    }

    // Apply visibility filtering for other users
    const filteredProfile = { ...profile };

    // Filter profile information (LinkedIn, Website, Portfolio)
    if (!profile.profileInformationVisible) {
      filteredProfile.linkedinUrl = null;
      filteredProfile.websiteUrl = null;
      filteredProfile.portfolioUrl = null;
      filteredProfile.phone = null;
    }

    // Filter bio
    if (!profile.bioVisible) {
      filteredProfile.bio = null;
    }

    // Filter skills and interests
    if (!profile.skillsInterestsVisible) {
      filteredProfile.skillsAndInterests = [];
    }

    return filteredProfile;
  }

  /**
   * Check if a user's profile section is visible to another user
   */
  async isProfileSectionVisible(
    targetUserId: string,
    section:
      | 'profileInformation'
      | 'bio'
      | 'skillsInterests'
      | 'learningGoals'
      | 'employmentHistory',
    requestingUserId?: string,
  ): Promise<boolean> {
    // Own profile is always visible
    if (requestingUserId === targetUserId) {
      return true;
    }

    const profile = await this.userProfileRepository.findOne({
      where: { user: { userId: targetUserId } },
      select: [
        'profileInformationVisible',
        'bioVisible',
        'skillsInterestsVisible',
        'learningGoalsVisible',
        'employmentHistoryVisible',
      ],
    });

    if (!profile) {
      return false;
    }

    switch (section) {
      case 'profileInformation':
        return profile.profileInformationVisible ?? true;
      case 'bio':
        return profile.bioVisible ?? true;
      case 'skillsInterests':
        return profile.skillsInterestsVisible ?? true;
      case 'learningGoals':
        return profile.learningGoalsVisible ?? true;
      case 'employmentHistory':
        return profile.employmentHistoryVisible ?? false;
      default:
        return false;
    }
  }

  // ===== CAREER OBJECTIVES =====

  /**
   * Get user's career objectives
   */
  async getCareerObjectives(userId: string): Promise<CareerObjective[]> {
    return this.careerObjectiveRepository.find({
      where: { user: { userId } },
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * Get user's career objectives with visibility filtering
   */
  async getCareerObjectivesForUser(
    targetUserId: string,
    requestingUserId?: string,
  ): Promise<CareerObjective[]> {
    // Check if learning goals are visible
    const isVisible = await this.isProfileSectionVisible(
      targetUserId,
      'learningGoals',
      requestingUserId,
    );

    if (!isVisible) {
      return [];
    }

    return this.getCareerObjectives(targetUserId);
  }

  /**
   * Create a new career objective
   */
  async createCareerObjective(
    userId: string,
    createDto: CreateCareerObjectiveDto,
  ): Promise<CareerObjective> {
    const objective = this.careerObjectiveRepository.create({
      user: { userId },
      ...createDto,
    });

    return this.careerObjectiveRepository.save(objective);
  }

  /**
   * Update a career objective
   */
  async updateCareerObjective(
    userId: string,
    objectiveId: string,
    updateDto: UpdateCareerObjectiveDto,
  ): Promise<CareerObjective> {
    const objective = await this.careerObjectiveRepository.findOne({
      where: { id: objectiveId, user: { userId } },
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
  async deleteCareerObjective(
    userId: string,
    objectiveId: string,
  ): Promise<void> {
    const result = await this.careerObjectiveRepository.delete({
      id: objectiveId,
      user: { userId },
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
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * Get user's learning goals with visibility filtering
   */
  async getLearningGoalsForUser(
    targetUserId: string,
    requestingUserId?: string,
  ): Promise<LearningGoal[]> {
    // Check if learning goals are visible
    const isVisible = await this.isProfileSectionVisible(
      targetUserId,
      'learningGoals',
      requestingUserId,
    );

    if (!isVisible) {
      return [];
    }

    return this.getLearningGoals(targetUserId);
  }

  /**
   * Create a new learning goal
   */
  async createLearningGoal(
    userId: string,
    createDto: CreateLearningGoalDto,
  ): Promise<LearningGoal> {
    const goal = this.learningGoalRepository.create({
      user: { userId },
      ...createDto,
    });

    return this.learningGoalRepository.save(goal);
  }

  /**
   * Update a learning goal
   */
  async updateLearningGoal(
    userId: string,
    goalId: string,
    updateDto: UpdateLearningGoalDto,
  ): Promise<LearningGoal> {
    const goal = await this.learningGoalRepository.findOne({
      where: { id: goalId, user: { userId } },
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
      user: { userId },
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
      order: { sortOrder: 'ASC' },
    });
  }

  /**
   * Get user's employment history with visibility filtering
   */
  async getEmploymentHistoryForUser(
    targetUserId: string,
    requestingUserId?: string,
  ): Promise<EmploymentHistory[]> {
    // Check if employment history is visible
    const isVisible = await this.isProfileSectionVisible(
      targetUserId,
      'employmentHistory',
      requestingUserId,
    );

    if (!isVisible) {
      return [];
    }

    return this.getEmploymentHistory(targetUserId);
  }

  /**
   * Create a new employment history entry
   */
  async createEmploymentHistory(
    userId: string,
    createDto: CreateEmploymentHistoryDto,
  ): Promise<EmploymentHistory> {
    const employment = new EmploymentHistory();

    employment.user = { userId } as User;
    employment.jobTitle = createDto.jobTitle;
    employment.companyName = createDto.companyName;
    employment.employmentType = createDto.employmentType;
    employment.workMode = createDto.workMode;
    employment.startDate = new Date(createDto.startDate);

    // Handle endDate - set to null if isCurrent and no endDate, otherwise convert to Date
    if (
      createDto.isCurrent &&
      (!createDto.endDate || createDto.endDate.trim() === '')
    ) {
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
    updateDto: UpdateEmploymentHistoryDto,
  ): Promise<EmploymentHistory> {
    const employment = await this.employmentHistoryRepository.findOne({
      where: { id: employmentId, user: { userId } },
    });

    if (!employment) {
      throw new NotFoundException('Employment history not found');
    }

    // Create a processed update object with converted dates
    const processedUpdate: any = { ...updateDto };

    // Handle endDate - set to null if isCurrent and no endDate, otherwise convert to Date
    if (
      updateDto.isCurrent &&
      (!updateDto.endDate || updateDto.endDate.trim() === '')
    ) {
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
  async deleteEmploymentHistory(
    userId: string,
    employmentId: string,
  ): Promise<void> {
    const result = await this.employmentHistoryRepository.delete({
      id: employmentId,
      user: { userId },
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

    return this.profileCompletionService.calculateProfileCompletion(
      questions,
      userAnswers,
    );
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

    const completionData =
      this.profileCompletionService.calculateProfileCompletion(
        questions,
        userAnswers,
      );

    return {
      profile,
      profileCompletion: completionData,
      careerObjectives,
      learningGoals,
      employmentHistory,
      // certificates, // Removed as per edit hint
      questionsStatus: this.profileCompletionService.getProfileQuestionsStatus(
        questions,
        userAnswers,
      ),
    };
  }

  // ===== RESUME MANAGEMENT =====

  /**
   * Upload a resume for the user
   */
  async uploadResume(
    userId: string,
    file: Express.Multer.File,
    uploadDto: UploadResumeDto,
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
      downloadUrl: `/api/${attachment.filePath}`,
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
    const attachments = await this.attachmentsService.getAttachments(
      'User',
      userId,
      'resume',
    );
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
      downloadUrl: `/${profile.resumePath}`,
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
    const attachments = await this.attachmentsService.getAttachments(
      'User',
      userId,
      'resume',
    );
    const resumeAttachment = attachments[0];

    if (resumeAttachment) {
      // Delete the attachment (this will also delete the file)
      await this.attachmentsService.deleteAttachment(
        resumeAttachment.attachmentId,
      );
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
    file: Express.Multer.File,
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
      displayUrl: `/api/${attachment.filePath}`,
    };
  }

  /**
   * Get user's current profile image information
   */
  async getProfileImage(
    userId: string,
  ): Promise<ProfileImageResponseDto | null> {
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user || !user.imageUrl) {
      return null;
    }

    // Get attachment details from the file path
    const attachments = await this.attachmentsService.getAttachments(
      'User',
      userId,
      'avatar',
    );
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
      displayUrl: `/api/${user.imageUrl}`,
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
    const attachments = await this.attachmentsService.getAttachments(
      'User',
      userId,
      'avatar',
    );
    const profileImageAttachment = attachments[0];

    if (profileImageAttachment) {
      // Delete the attachment (this will also delete the file)
      await this.attachmentsService.deleteAttachment(
        profileImageAttachment.attachmentId,
      );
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
    file: Express.Multer.File,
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
      displayUrl: `/api/${attachment.filePath}`,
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
    const attachments = await this.attachmentsService.getAttachments(
      'User',
      userId,
      'banner',
    );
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
      displayUrl: `/api/${user.bannerUrl}`,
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
    const attachments = await this.attachmentsService.getAttachments(
      'User',
      userId,
      'banner',
    );
    const bannerImageAttachment = attachments[0];

    if (bannerImageAttachment) {
      // Delete the attachment (this will also delete the file)
      await this.attachmentsService.deleteAttachment(
        bannerImageAttachment.attachmentId,
      );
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

  // ===== ACCOUNT DATA EXPORT =====

  /**
   * Download user's account data as PDF
   */
  async downloadAccountData(userId: string): Promise<Buffer> {
    // Gather all user data
    const accountData = await this.gatherUserAccountData(userId);

    // Generate PDF
    const pdfBuffer = await this.generateAccountDataPDF(accountData);

    return pdfBuffer;
  }

  /**
   * Gather all user account data for export
   */
  private async gatherUserAccountData(
    userId: string,
  ): Promise<AccountDataExportDto> {
    const [
      user,
      profile,
      careerObjectives,
      learningGoals,
      employmentHistory,
      courses,
      examResults,
      profileCompletion,
    ] = await Promise.all([
      this.getUserBasicInfo(userId),
      this.getOrCreateUserProfile(userId),
      this.getCareerObjectives(userId),
      this.getLearningGoals(userId),
      this.getEmploymentHistory(userId),
      this.getUserCoursesData(userId),
      this.getUserExamResults(userId),
      this.getProfileCompletion(userId),
    ]);

    // Transform data to DTOs
    const userInfo: BasicUserInfoDto = {
      userId: user.userId,
      username: user.username,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      dateCreated: user.dateCreated,
      status: user.status,
      roles: user.roles?.map((role) => role.name) || [],
    };

    const profileData: ProfileDataDto = {
      bio: profile.bio,
      linkedinUrl: profile.linkedinUrl,
      websiteUrl: profile.websiteUrl,
      portfolioUrl: profile.portfolioUrl,
      phone: profile.phone,
      skillsAndInterests: profile.skillsAndInterests,
      careerStage: profile.careerStage,
      completionPercentage: profileCompletion.completionPercentage || 0,
    };

    const careerObjectivesData: CareerObjectiveDto[] = careerObjectives.map(
      (obj) => ({
        title: obj.title,
        description: obj.description,
        progressPercentage: obj.progressPercentage,
        isCompleted: obj.isCompleted,
        createdAt: obj.createdAt,
      }),
    );

    const learningGoalsData: LearningGoalDto[] = learningGoals.map((goal) => ({
      title: goal.title,
      description: goal.description,
      targetDate: goal.targetDate,
      isCompleted: goal.isCompleted,
      createdAt: goal.createdAt,
    }));

    const employmentHistoryData: EmploymentHistoryDto[] = employmentHistory.map(
      (emp) => ({
        companyName: emp.companyName,
        jobTitle: emp.jobTitle,
        startDate: emp.startDate,
        endDate: emp.endDate || undefined,
        description: emp.description || undefined,
        isCurrent: emp.isCurrent,
      }),
    );

    const totalCoursesCompleted = courses.filter(
      (course) => course.isCompleted,
    ).length;

    return {
      userInfo,
      profile: profileData,
      courses,
      certifications: [], // Skip certifications for now
      careerObjectives: careerObjectivesData,
      learningGoals: learningGoalsData,
      employmentHistory: employmentHistoryData,
      examResults,
      exportedAt: new Date(),
      totalLearningHours: this.calculateTotalLearningHours(courses),
      totalCoursesCompleted,
      totalCertificationsEarned: 0, // Skip certifications for now
    };
  }

  /**
   * Get user's basic info with roles
   */
  private async getUserBasicInfo(userId: string) {
    const user = await this.userRepository.findOne({
      where: { userId },
      relations: ['roles'],
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  /**
   * Get user's courses enrollment and progress data
   */
  private async getUserCoursesData(
    userId: string,
  ): Promise<CourseCompletionDto[]> {
    // Get enrolled courses
    const enrolledCourses = await this.userCourseInteractionRepository.find({
      where: {
        userId,
        interactionType: CourseInteractionType.ENROLL,
        isActive: true,
      },
      relations: ['course'],
    });

    // Get course progress for enrolled courses
    const courseIds = enrolledCourses.map(
      (interaction) => interaction.courseId,
    );
    const courseProgresses =
      courseIds.length > 0
        ? await this.courseProgressRepository.find({
            where: {
              userId,
              courseId: In(courseIds),
            },
            relations: ['course'],
          })
        : [];

    // Get completion interactions
    const completedInteractions =
      await this.userCourseInteractionRepository.find({
        where: {
          userId,
          interactionType: CourseInteractionType.COMPLETE,
          isActive: true,
        },
      });

    const completedCourseIds = new Set(
      completedInteractions.map((interaction) => interaction.courseId),
    );

    // Merge data
    const coursesData: CourseCompletionDto[] = [];

    for (const enrollment of enrolledCourses) {
      const progress = courseProgresses.find(
        (p) => p.courseId === enrollment.courseId,
      );
      const isCompleted = completedCourseIds.has(enrollment.courseId);
      const completedInteraction = completedInteractions.find(
        (c) => c.courseId === enrollment.courseId,
      );

      coursesData.push({
        courseId: enrollment.courseId,
        title: enrollment.course?.title || 'Unknown Course',
        description: enrollment.course?.description || '',
        level: enrollment.course?.level || '',
        enrolledAt: enrollment.createdAt,
        progressPercentage: this.calculateProgressPercentage(
          progress?.progressDetails,
        ),
        lastAccessed: progress?.lastAccessed || undefined,
        isCompleted,
        completedAt: completedInteraction?.createdAt || undefined,
      });
    }

    return coursesData;
  }

  /**
   * Get user's exam results
   */
  private async getUserExamResults(userId: string): Promise<ExamResultDto[]> {
    const examInstances = await this.examInstanceRepository.find({
      where: {
        userId,
        status: ExamInstanceStatus.GRADED,
      },
      relations: ['exam', 'exam.course'],
      order: { submittedAt: 'DESC' },
    });

    return examInstances.map((instance) => ({
      examTitle: instance.exam?.title || 'Unknown Exam',
      courseTitle: instance.exam?.course?.title || 'Unknown Course',
      score: instance.score || 0,
      percentage: Number(instance.percentage) || 0,
      passed: instance.passed || false,
      dateTaken: instance.submittedAt || instance.createdAt,
    }));
  }

  /**
   * Calculate progress percentage from progress details
   */
  private calculateProgressPercentage(progressDetails: any): number {
    if (!progressDetails || typeof progressDetails !== 'object') {
      return 0;
    }

    // This is a simplified calculation - adjust based on your progress structure
    if (progressDetails.percentage) {
      return progressDetails.percentage;
    }

    if (progressDetails.completed && progressDetails.total) {
      return Math.round(
        (progressDetails.completed / progressDetails.total) * 100,
      );
    }

    return 0;
  }

  /**
   * Calculate total learning hours from courses
   */
  private calculateTotalLearningHours(courses: CourseCompletionDto[]): number {
    // This is a placeholder - implement based on your course duration tracking
    return courses.filter((course) => course.isCompleted).length * 10; // Assume 10 hours per course
  }

  /**
   * Generate PDF from account data
   */
  private async generateAccountDataPDF(
    accountData: AccountDataExportDto,
  ): Promise<Buffer> {
    const htmlContent = this.generateAccountDataHTML(accountData);
    const fs = require('fs');

    let launchOptions: any = {
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-gpu',
      ],
    };

    // Try to find Chrome/Chromium executable
    let executablePath: string | null = null;
    try {
      const bundledPath = puppeteer.executablePath();
      if (bundledPath && fs.existsSync(bundledPath)) {
        executablePath = bundledPath;
      }
    } catch (error) {
      // Bundled Chromium not found, will try system Chrome
    }

    if (!executablePath) {
      const possiblePaths = [
        process.env.CHROME_PATH,
        // Linux paths (Azure/Linux servers)
        '/usr/bin/google-chrome',
        '/usr/bin/google-chrome-stable',
        '/usr/bin/chromium-browser',
        '/usr/bin/chromium',
        '/snap/bin/chromium',
        '/usr/local/bin/google-chrome',
        '/usr/local/bin/chromium',
        '/opt/google/chrome/chrome',
        // Windows paths (local dev)
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        process.env.PROGRAMFILES
          ? `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe`
          : null,
        process.env['PROGRAMFILES(X86)']
          ? `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`
          : null,
      ].filter(Boolean);

      this.logger.log(
        `Puppeteer CHROME_PATH env: ${process.env.CHROME_PATH || '(not set)'}`,
      );

      for (const path of possiblePaths) {
        if (path && fs.existsSync(path)) {
          executablePath = path;
          break;
        }
      }

      if (!executablePath) {
        this.logger.warn(
          `Chrome not found in any known path. Checked: ${possiblePaths.join(', ')}`,
        );
      }
    }

    if (executablePath && fs.existsSync(executablePath)) {
      launchOptions.executablePath = executablePath;
      this.logger.log(`Using Chrome executable: ${executablePath}`);
    }

    let browser;
    try {
      browser = await puppeteer.launch(launchOptions);
    } catch (launchError: any) {
      this.logger.error(
        `Puppeteer launch failed: ${launchError?.message || launchError}`,
      );
      this.logger.error(`Launch options: ${JSON.stringify(launchOptions)}`);
      if (
        launchError.message &&
        (launchError.message.includes('Browser was not found') ||
         launchError.message.includes('Could not find Chrome') ||
         launchError.message.includes('Could not find'))
      ) {
        // If executable path was specified but not found, try without it
        // Let Puppeteer download Chromium automatically or use system Chrome
        delete launchOptions.executablePath;
        browser = await puppeteer.launch(launchOptions);
      } else {
        throw launchError;
      }
    }

    try {
      const page = await browser.newPage();
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      const pdfBuffer = await page.pdf({
        format: 'A4',
        margin: {
          top: '20px',
          right: '20px',
          bottom: '20px',
          left: '20px',
        },
        printBackground: true,
      });

      return Buffer.from(pdfBuffer);
    } finally {
      await browser.close();
    }
  }

  /**
   * Generate HTML content for the account data PDF
   */
  private generateAccountDataHTML(data: AccountDataExportDto): string {
    const formatDate = (date: Date | null | undefined) => {
      return date
        ? new Date(date).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })
        : 'N/A';
    };

    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <title>Account Data Export - ${data.userInfo.firstName} ${data.userInfo.lastName}</title>
        <style>
            body {
                font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
                line-height: 1.6;
                color: #333;
                max-width: 800px;
                margin: 0 auto;
                padding: 20px;
            }
            .header {
                text-align: center;
                border-bottom: 3px solid #4A90E2;
                padding-bottom: 20px;
                margin-bottom: 30px;
            }
            .header h1 {
                color: #4A90E2;
                margin: 0;
                font-size: 32px;
            }
            .header p {
                color: #666;
                margin: 10px 0 0 0;
                font-size: 14px;
            }
            .section {
                margin-bottom: 30px;
                break-inside: avoid;
            }
            .section h2 {
                color: #4A90E2;
                border-bottom: 2px solid #E3F2FD;
                padding-bottom: 8px;
                margin-bottom: 15px;
                font-size: 20px;
            }
            .info-grid {
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
                margin-bottom: 20px;
            }
            .info-item {
                padding: 10px;
                background-color: #F8F9FA;
                border-radius: 5px;
                border-left: 4px solid #4A90E2;
            }
            .info-item strong {
                color: #4A90E2;
            }
            .progress-bar {
                width: 100%;
                height: 20px;
                background-color: #E0E0E0;
                border-radius: 10px;
                overflow: hidden;
                margin-top: 5px;
            }
            .progress-fill {
                height: 100%;
                background-color: #4CAF50;
                text-align: center;
                line-height: 20px;
                color: white;
                font-size: 12px;
                font-weight: bold;
            }
            .course-item, .goal-item, .employment-item, .exam-item {
                background-color: #F8F9FA;
                border: 1px solid #E0E0E0;
                border-radius: 8px;
                padding: 15px;
                margin-bottom: 15px;
            }
            .course-title, .goal-title, .employment-title, .exam-title {
                font-weight: bold;
                color: #4A90E2;
                margin-bottom: 8px;
            }
            .status-badge {
                display: inline-block;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 12px;
                font-weight: bold;
                color: white;
            }
            .completed { background-color: #4CAF50; }
            .in-progress { background-color: #FF9800; }
            .passed { background-color: #4CAF50; }
            .failed { background-color: #F44336; }
            .summary-stats {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 15px;
                margin: 20px 0;
            }
            .stat-card {
                background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                color: white;
                padding: 20px;
                border-radius: 10px;
                text-align: center;
            }
            .stat-number {
                font-size: 32px;
                font-weight: bold;
                margin-bottom: 5px;
            }
            .stat-label {
                font-size: 14px;
                opacity: 0.9;
            }
        </style>
    </head>
    <body>
        <div class="header">
            <h1>Learning Portfolio</h1>
            <p><strong>${data.userInfo.firstName} ${data.userInfo.lastName}</strong></p>
            <p>Generated on ${formatDate(data.exportedAt)}</p>
        </div>

        <!-- Summary Statistics -->
        <div class="section">
            <h2>📊 Learning Summary</h2>
            <div class="summary-stats">
                <div class="stat-card">
                    <div class="stat-number">${data.totalCoursesCompleted}</div>
                    <div class="stat-label">Courses Completed</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${data.totalLearningHours || 0}</div>
                    <div class="stat-label">Learning Hours</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${data.profile.completionPercentage}%</div>
                    <div class="stat-label">Profile Complete</div>
                </div>
                <div class="stat-card">
                    <div class="stat-number">${data.examResults.filter((exam) => exam.passed).length}</div>
                    <div class="stat-label">Exams Passed</div>
                </div>
            </div>
        </div>

        <!-- Basic Information -->
        <div class="section">
            <h2>👤 Profile Information</h2>
            <div class="info-grid">
                <div class="info-item">
                    <strong>Username:</strong> ${data.userInfo.username}
                </div>
                <div class="info-item">
                    <strong>Email:</strong> ${data.userInfo.email}
                </div>
                <div class="info-item">
                    <strong>Career Stage:</strong> ${data.profile.careerStage || 'Not specified'}
                </div>
                <div class="info-item">
                    <strong>Member Since:</strong> ${formatDate(data.userInfo.dateCreated)}
                </div>
            </div>
            
            ${
              data.profile.bio
                ? `
            <div class="info-item">
                <strong>Bio:</strong><br>
                ${data.profile.bio}
            </div>
            `
                : ''
            }
            
            ${
              data.profile.skillsAndInterests &&
              data.profile.skillsAndInterests.length > 0
                ? `
            <div class="info-item">
                <strong>Skills & Interests:</strong><br>
                ${data.profile.skillsAndInterests.join(', ')}
            </div>
            `
                : ''
            }
        </div>

        <!-- Courses -->
        ${
          data.courses && data.courses.length > 0
            ? `
        <div class="section">
            <h2>📚 Course Progress</h2>
            ${data.courses
              .map(
                (course) => `
                <div class="course-item">
                    <div class="course-title">${course.title}</div>
                    <div style="margin-bottom: 10px;">
                        <span class="status-badge ${course.isCompleted ? 'completed' : 'in-progress'}">
                            ${course.isCompleted ? 'Completed' : 'In Progress'}
                        </span>
                        ${course.level ? `<span style="margin-left: 10px; color: #666;">Level: ${course.level}</span>` : ''}
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${course.progressPercentage}%">
                            ${course.progressPercentage}%
                        </div>
                    </div>
                    <div style="margin-top: 8px; font-size: 14px; color: #666;">
                        Enrolled: ${formatDate(course.enrolledAt)}
                        ${course.completedAt ? ` | Completed: ${formatDate(course.completedAt)}` : ''}
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>
        `
            : ''
        }

        <!-- Career Objectives -->
        ${
          data.careerObjectives && data.careerObjectives.length > 0
            ? `
        <div class="section">
            <h2>🎯 Career Objectives</h2>
            ${data.careerObjectives
              .map(
                (objective) => `
                <div class="goal-item">
                    <div class="goal-title">${objective.title}</div>
                    ${objective.description ? `<p style="margin: 8px 0; color: #666;">${objective.description}</p>` : ''}
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${objective.progressPercentage}%">
                            ${objective.progressPercentage}%
                        </div>
                    </div>
                    <div style="margin-top: 8px; font-size: 14px; color: #666;">
                        Created: ${formatDate(objective.createdAt)}
                        <span class="status-badge ${objective.isCompleted ? 'completed' : 'in-progress'}" style="margin-left: 10px;">
                            ${objective.isCompleted ? 'Completed' : 'In Progress'}
                        </span>
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>
        `
            : ''
        }

        <!-- Learning Goals -->
        ${
          data.learningGoals && data.learningGoals.length > 0
            ? `
        <div class="section">
            <h2>📖 Learning Goals</h2>
            ${data.learningGoals
              .map(
                (goal) => `
                <div class="goal-item">
                    <div class="goal-title">${goal.title}</div>
                    ${goal.description ? `<p style="margin: 8px 0; color: #666;">${goal.description}</p>` : ''}
                    <div style="margin-top: 8px; font-size: 14px; color: #666;">
                        Created: ${formatDate(goal.createdAt)}
                        ${goal.targetDate ? ` | Target: ${formatDate(goal.targetDate)}` : ''}
                        <span class="status-badge ${goal.isCompleted ? 'completed' : 'in-progress'}" style="margin-left: 10px;">
                            ${goal.isCompleted ? 'Completed' : 'In Progress'}
                        </span>
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>
        `
            : ''
        }

        <!-- Employment History -->
        ${
          data.employmentHistory && data.employmentHistory.length > 0
            ? `
        <div class="section">
            <h2>💼 Employment History</h2>
            ${data.employmentHistory
              .map(
                (job) => `
                <div class="employment-item">
                    <div class="employment-title">${job.jobTitle} at ${job.companyName}</div>
                    <div style="margin: 8px 0; color: #666;">
                        ${formatDate(job.startDate)} - ${job.isCurrent ? 'Present' : formatDate(job.endDate)}
                        ${job.isCurrent ? '<span class="status-badge in-progress" style="margin-left: 10px;">Current</span>' : ''}
                    </div>
                    ${job.description ? `<p style="margin: 8px 0; color: #666;">${job.description}</p>` : ''}
                </div>
            `,
              )
              .join('')}
        </div>
        `
            : ''
        }

        <!-- Exam Results -->
        ${
          data.examResults && data.examResults.length > 0
            ? `
        <div class="section">
            <h2>🏆 Exam Results</h2>
            ${data.examResults
              .map(
                (exam) => `
                <div class="exam-item">
                    <div class="exam-title">${exam.examTitle}</div>
                    <div style="margin: 8px 0; color: #666;">Course: ${exam.courseTitle}</div>
                    <div style="margin: 8px 0;">
                        <span style="font-weight: bold;">Score: ${exam.score} (${exam.percentage}%)</span>
                        <span class="status-badge ${exam.passed ? 'passed' : 'failed'}" style="margin-left: 10px;">
                            ${exam.passed ? 'Passed' : 'Failed'}
                        </span>
                    </div>
                    <div style="font-size: 14px; color: #666;">
                        Date Taken: ${formatDate(exam.dateTaken)}
                    </div>
                </div>
            `,
              )
              .join('')}
        </div>
        `
            : ''
        }

        <!-- Footer -->
        <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #E0E0E0; text-align: center; color: #666; font-size: 12px;">
            <p>This document was generated on ${formatDate(data.exportedAt)} from your Stellar LMS account.</p>
        </div>
    </body>
    </html>
    `;
  }
}
 