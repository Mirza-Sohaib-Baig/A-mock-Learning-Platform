import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { readFile } from 'fs/promises';
import { join } from 'path';
import { RQResilienceAssessment } from '../entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from '../entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from '../entities/rq-assessment-question.entity';
import { RQAssessmentResponse } from '../entities/rq-assessment-response.entity';
import { RQAssessmentAnswer } from '../entities/rq-assessment-answer.entity';
import { RQAssessmentOrganization } from '../entities/rq-assessment-organization.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { User } from '../../users/entities/user.entity';
import { CreateAssessmentDto } from '../dto/create-assessment.dto';
import { UpdateAssessmentDto } from '../dto/update-assessment.dto';
import { CreateSectionDto } from '../dto/create-section.dto';
import { UpdateSectionDto } from '../dto/update-section.dto';
import { ReorderSectionsDto } from '../dto/reorder-sections.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { UpdateQuestionDto } from '../dto/update-question.dto';
import { ReorderQuestionsDto } from '../dto/reorder-questions.dto';
import { SubmitAnswerDto } from '../dto/submit-answer.dto';
import { SetCareerStageDto } from '../dto/set-career-stage.dto';
import {
  AssessmentResultsDto,
  DomainScoreDto,
} from '../dto/assessment-results.dto';
import { RQAssessmentStatus } from '../enums/assessment-status.enum';
import { RQResponseStatus } from '../enums/response-status.enum';
import { RQQuestionType } from '../enums/question-type.enum';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class RQResilienceService {
  private readonly logger = new Logger(RQResilienceService.name);

  constructor(
    @InjectRepository(RQResilienceAssessment)
    private readonly assessmentRepository: Repository<RQResilienceAssessment>,
    @InjectRepository(RQAssessmentSection)
    private readonly sectionRepository: Repository<RQAssessmentSection>,
    @InjectRepository(RQAssessmentQuestion)
    private readonly questionRepository: Repository<RQAssessmentQuestion>,
    @InjectRepository(RQAssessmentResponse)
    private readonly responseRepository: Repository<RQAssessmentResponse>,
    @InjectRepository(RQAssessmentAnswer)
    private readonly answerRepository: Repository<RQAssessmentAnswer>,
    @InjectRepository(RQAssessmentOrganization)
    private readonly assessmentOrganizationRepository: Repository<RQAssessmentOrganization>,
    @InjectRepository(Organization)
    private readonly organizationRepository: Repository<Organization>,
    @InjectRepository(CourseEnrollment)
    private readonly courseEnrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  // ==================== Assessment CRUD ====================

  async createAssessment(
    createAssessmentDto: CreateAssessmentDto,
    createdByUserId: string,
    user?: any,
  ): Promise<RQResilienceAssessment> {
    try {
      // Handle organizationId assignment
      let organizationId: string | null = null;
      const isSuperAdmin = user ? TenantFilterUtils.isSuperadmin(user) : false;

      if (isSuperAdmin) {
        // Super admin: Accept organizationId from DTO (from dropdown selection)
        if (createAssessmentDto.organizationId) {
          organizationId = createAssessmentDto.organizationId;
        }
        // If not provided, leave it null (optional for super admin)
      } else {
        // Regular users: Extract from user's organizations
        if (user) {
          const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);
          if (organizationIds.length > 0) {
            organizationId = organizationIds[0];
          }
        }
      }

      const assessment = this.assessmentRepository.create({
        ...createAssessmentDto,
        createdBy: createdByUserId,
        organizationId,
        status: RQAssessmentStatus.DRAFT,
      });

      return await this.assessmentRepository.save(assessment);
    } catch (error) {
      this.logger.error(
        `Failed to create assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to create assessment');
    }
  }

  async findAllAssessments(
    params: {
      page?: number;
      limit?: number;
      search?: string;
      status?: string;
      courseId?: string;
    },
    user?: any,
  ): Promise<{ items: RQResilienceAssessment[]; total: number }> {
    try {
      // Ensure page and limit are numbers
      const page = params.page ? Number(params.page) : 1;
      const limit = params.limit ? Number(params.limit) : 10;
      const { search, status, courseId } = params;

      const queryBuilder = this.assessmentRepository
        .createQueryBuilder('assessment')
        .leftJoinAndSelect('assessment.course', 'course')
        .leftJoinAndSelect('assessment.sections', 'sections')
        .leftJoinAndSelect('sections.questions', 'questions')
        .leftJoinAndSelect('assessment.organization', 'organization')
        .leftJoinAndSelect(
          'assessment.assessmentOrganizations',
          'assessmentOrganizations',
        )
        .leftJoinAndSelect(
          'assessmentOrganizations.organization',
          'assessmentOrg',
        );

      // Apply organization-based tenant filtering (check both single orgId and many-to-many)
      if (user) {
        try {
          if (TenantFilterUtils.isSuperadmin(user)) {
            // Superadmin sees everything - no filter needed
          } else if (TenantFilterUtils.isLearner(user)) {
            // Learners see everything - no filter needed
          } else {
            const userOrganizationIds =
              TenantFilterUtils.getUserOrganizationIds(user);
            if (userOrganizationIds.length === 0) {
              // No access for users without org
              queryBuilder.andWhere('1 = 0');
            } else {
              // Check both single organizationId and many-to-many relationship
              const validOrgIds = userOrganizationIds.filter(
                (id) => id != null,
              );
              queryBuilder.andWhere(
                '(assessment.organizationId IN (:...organizationIds) OR assessmentOrganizations.organizationId IN (:...organizationIds))',
                { organizationIds: validOrgIds },
              );
            }
          }
        } catch (filterError) {
          this.logger.warn(
            `Error applying organization filter: ${filterError.message}`,
          );
          // If filter fails, restrict to no organization (safer default)
          if (
            !TenantFilterUtils.isSuperadmin(user) &&
            !TenantFilterUtils.isLearner(user)
          ) {
            queryBuilder.andWhere('1 = 0');
          }
        }
      }

      if (search) {
        queryBuilder.andWhere(
          '(assessment.title ILIKE :search OR assessment.description ILIKE :search)',
          { search: `%${search}%` },
        );
      }

      if (status) {
        queryBuilder.andWhere('assessment.status = :status', { status });
      }

      if (courseId) {
        queryBuilder.andWhere('assessment.courseId = :courseId', { courseId });
      }

      // Log the SQL query for debugging
      try {
        const sql = queryBuilder.getSql();
        this.logger.debug(`Assessment query SQL: ${sql}`);
      } catch (sqlError) {
        this.logger.warn(`Could not get SQL: ${sqlError.message}`);
      }

      const [items, total] = await queryBuilder
        .orderBy('assessment.createdAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return { items, total };
    } catch (error) {
      this.logger.error(
        `Failed to fetch assessments: ${error.message}`,
        error.stack,
      );
      this.logger.error(`Error details: ${JSON.stringify(error)}`);
      // Re-throw with more details if it's a known error type
      if (error instanceof Error) {
        throw new InternalServerErrorException(
          `Failed to fetch assessments: ${error.message}`,
        );
      }
      throw new InternalServerErrorException('Failed to fetch assessments');
    }
  }

  async findAssessmentById(
    assessmentId: string,
    user?: any,
  ): Promise<RQResilienceAssessment> {
    try {
      const queryBuilder = this.assessmentRepository
        .createQueryBuilder('assessment')
        .leftJoinAndSelect('assessment.course', 'course')
        .leftJoinAndSelect('assessment.sections', 'sections')
        .leftJoinAndSelect('sections.questions', 'questions')
        .leftJoinAndSelect(
          'assessment.assessmentOrganizations',
          'assessmentOrganizations',
        )
        .leftJoinAndSelect(
          'assessmentOrganizations.organization',
          'assessmentOrg',
        )
        .where('assessment.assessmentId = :assessmentId', { assessmentId });

      // Apply tenant filtering (check both single orgId and many-to-many)
      if (user) {
        try {
          if (TenantFilterUtils.isSuperadmin(user)) {
            // Superadmin sees everything - no filter needed
          } else if (TenantFilterUtils.isLearner(user)) {
            // Learners see everything - no filter needed
          } else {
            const userOrganizationIds =
              TenantFilterUtils.getUserOrganizationIds(user);
            if (userOrganizationIds.length === 0) {
              // No access for users without org
              queryBuilder.andWhere('1 = 0');
            } else {
              // Check both single organizationId and many-to-many relationship
              const validOrgIds = userOrganizationIds.filter(
                (id) => id != null,
              );
              queryBuilder.andWhere(
                '(assessment.organizationId IN (:...organizationIds) OR assessmentOrganizations.organizationId IN (:...organizationIds))',
                { organizationIds: validOrgIds },
              );
            }
          }
        } catch (filterError) {
          this.logger.warn(
            `Error applying organization filter: ${filterError.message}`,
          );
          // If filter fails, restrict to no organization (safer default)
          if (
            !TenantFilterUtils.isSuperadmin(user) &&
            !TenantFilterUtils.isLearner(user)
          ) {
            queryBuilder.andWhere('1 = 0');
          }
        }
      }

      const assessment = await queryBuilder
        .orderBy('sections.order', 'ASC')
        .addOrderBy('questions.order', 'ASC')
        .getOne();

      if (!assessment) {
        throw new NotFoundException('Assessment not found');
      }

      return assessment;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to fetch assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch assessment');
    }
  }

  async updateAssessment(
    assessmentId: string,
    updateAssessmentDto: UpdateAssessmentDto,
    user?: any,
  ): Promise<RQResilienceAssessment> {
    try {
      const assessment = await this.findAssessmentById(assessmentId, user);

      // Allow updating organization assignments even for published assessments
      // But restrict other fields for published assessments
      const isPublished = assessment.status === RQAssessmentStatus.PUBLISHED;

      if (isPublished) {
        // Check if any fields besides organization assignments are being updated
        const otherFields = { ...updateAssessmentDto };
        delete otherFields.organizationId;
        delete otherFields.organizationIds;

        // Remove undefined/null values to check only actual updates
        const actualUpdates = Object.keys(otherFields).filter(
          (key) => otherFields[key] !== undefined && otherFields[key] !== null,
        );

        if (actualUpdates.length > 0) {
          throw new BadRequestException(
            'Cannot update published assessment fields other than organization assignments',
          );
        }
      }

      // Handle multiple organizations (organizationIds array)
      // Only superadmin can assign/update organization assignments
      if (updateAssessmentDto.organizationIds !== undefined) {
        if (!TenantFilterUtils.isSuperadmin(user)) {
          throw new ForbiddenException(
            'Only superadmin can assign or update RRI organization assignments',
          );
        }

        // Validate all organizations exist
        const organizationIdsToAssign = Array.isArray(
          updateAssessmentDto.organizationIds,
        )
          ? updateAssessmentDto.organizationIds
          : [updateAssessmentDto.organizationIds];

        // Remove duplicates and ensure they're strings
        const uniqueOrgIds = [...new Set(organizationIdsToAssign)] as string[];

        // Validate all organizations exist
        const organizations = await this.organizationRepository.find({
          where: uniqueOrgIds.map((id) => ({ organizationId: id })),
        });

        if (organizations.length !== uniqueOrgIds.length) {
          const foundIds = organizations.map((org) => org.organizationId);
          const missingIds = uniqueOrgIds.filter(
            (id) => !foundIds.includes(id),
          );
          throw new NotFoundException(
            `Organizations not found: ${missingIds.join(', ')}`,
          );
        }

        // Get existing organization assignments
        const existingAssignments =
          await this.assessmentOrganizationRepository.find({
            where: { assessmentId },
          });
        const existingOrgIds = existingAssignments.map((a) => a.organizationId);

        // Find organizations to remove (exist but not in new list)
        const orgIdsToRemove = existingOrgIds.filter(
          (orgId) => !uniqueOrgIds.includes(orgId),
        );
        if (orgIdsToRemove.length > 0) {
          await this.assessmentOrganizationRepository.delete({
            assessmentId,
            organizationId: In(orgIdsToRemove),
          });
        }

        // Find organizations to add (in new list but don't exist)
        const orgIdsToAdd = uniqueOrgIds.filter(
          (orgId) => !existingOrgIds.includes(orgId),
        );
        if (orgIdsToAdd.length > 0) {
          const newAssignments = orgIdsToAdd.map((orgId) =>
            this.assessmentOrganizationRepository.create({
              assessmentId,
              organizationId: orgId,
            }),
          );
          await this.assessmentOrganizationRepository.save(newAssignments);
        }

        // Remove organizationIds from updateDto to avoid trying to save it as a field
        delete updateAssessmentDto.organizationIds;
      }

      // Handle single organization (organizationId) for backward compatibility
      // Only superadmin can assign/update organization assignments
      if (updateAssessmentDto.organizationId !== undefined) {
        if (!TenantFilterUtils.isSuperadmin(user)) {
          throw new ForbiddenException(
            'Only superadmin can assign or update RRI organization assignments',
          );
        }

        // Validate organization exists
        if (updateAssessmentDto.organizationId) {
          const organization = await this.organizationRepository.findOne({
            where: { organizationId: updateAssessmentDto.organizationId },
          });
          if (!organization) {
            throw new NotFoundException('Organization not found');
          }
        }

        // Also update the many-to-many relationship for backward compatibility
        // Remove existing assignments
        await this.assessmentOrganizationRepository.delete({ assessmentId });

        // Create new assignment if organizationId is provided
        if (updateAssessmentDto.organizationId) {
          const newAssignment = this.assessmentOrganizationRepository.create({
            assessmentId,
            organizationId: updateAssessmentDto.organizationId,
          });
          await this.assessmentOrganizationRepository.save(newAssignment);
        }
      }

      Object.assign(assessment, updateAssessmentDto);
      return await this.assessmentRepository.save(assessment);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to update assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to update assessment');
    }
  }

  async deleteAssessment(assessmentId: string, user?: any): Promise<void> {
    try {
      const assessment = await this.findAssessmentById(assessmentId, user);

      // Don't allow deleting published assessments
      if (assessment.status === RQAssessmentStatus.PUBLISHED) {
        throw new BadRequestException('Cannot delete a published assessment');
      }

      await this.assessmentRepository.remove(assessment);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to delete assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to delete assessment');
    }
  }

  async publishAssessment(
    assessmentId: string,
    user?: any,
  ): Promise<RQResilienceAssessment> {
    try {
      const assessment = await this.findAssessmentById(assessmentId, user);

      // Validate before publishing
      await this.validateAssessmentForPublishing(assessment);

      assessment.status = RQAssessmentStatus.PUBLISHED;
      assessment.publishedAt = new Date();

      return await this.assessmentRepository.save(assessment);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to publish assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to publish assessment');
    }
  }

  private async validateAssessmentForPublishing(
    assessment: RQResilienceAssessment,
  ): Promise<void> {
    // Check required fields
    if (!assessment.title || !assessment.title.trim()) {
      throw new BadRequestException('Assessment title is required');
    }

    if (!assessment.description || !assessment.description.trim()) {
      throw new BadRequestException('Assessment description is required');
    }

    if (!assessment.instructions || !assessment.instructions.trim()) {
      throw new BadRequestException('Assessment instructions are required');
    }

    // Check sections
    if (!assessment.sections || assessment.sections.length === 0) {
      throw new BadRequestException(
        'Assessment must have at least one section',
      );
    }

    // Check that all sections have at least one question
    for (const section of assessment.sections) {
      if (!section.questions || section.questions.length === 0) {
        throw new BadRequestException(
          `Section "${section.title}" must have at least one question`,
        );
      }
    }
  }

  // ==================== Section CRUD ====================

  async createSection(
    assessmentId: string,
    createSectionDto: CreateSectionDto,
    user?: any,
  ): Promise<RQAssessmentSection> {
    try {
      // Verify assessment exists and user has access
      await this.findAssessmentById(assessmentId, user);

      // Get the next order number if not provided
      if (!createSectionDto.order) {
        const maxOrder = await this.sectionRepository
          .createQueryBuilder('section')
          .where('section.assessmentId = :assessmentId', { assessmentId })
          .select('MAX(section.order)', 'maxOrder')
          .getRawOne();

        createSectionDto.order = (maxOrder?.maxOrder || 0) + 1;
      }

      const section = this.sectionRepository.create({
        ...createSectionDto,
        assessmentId,
      });

      return await this.sectionRepository.save(section);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to create section: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to create section');
    }
  }

  async updateSection(
    sectionId: string,
    updateSectionDto: UpdateSectionDto,
    user?: any,
  ): Promise<RQAssessmentSection> {
    try {
      const section = await this.sectionRepository.findOne({
        where: { sectionId },
        relations: ['assessment'],
      });

      if (!section) {
        throw new NotFoundException('Section not found');
      }

      // Verify user has access to the assessment
      await this.findAssessmentById(section.assessmentId, user);

      Object.assign(section, updateSectionDto);
      return await this.sectionRepository.save(section);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to update section: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to update section');
    }
  }

  async deleteSection(sectionId: string, user?: any): Promise<void> {
    try {
      const section = await this.sectionRepository.findOne({
        where: { sectionId },
        relations: ['assessment'],
      });

      if (!section) {
        throw new NotFoundException('Section not found');
      }

      // Verify user has access to the assessment
      await this.findAssessmentById(section.assessmentId, user);

      await this.sectionRepository.remove(section);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to delete section: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to delete section');
    }
  }

  // ==================== Question CRUD ====================

  async createQuestion(
    sectionId: string,
    createQuestionDto: CreateQuestionDto,
    user?: any,
  ): Promise<RQAssessmentQuestion> {
    try {
      const section = await this.sectionRepository.findOne({
        where: { sectionId },
        relations: ['assessment'],
      });

      if (!section) {
        throw new NotFoundException('Section not found');
      }

      // Verify user has access to the assessment
      await this.findAssessmentById(section.assessmentId, user);

      // Get the next order number if not provided
      if (!createQuestionDto.order) {
        const maxOrder = await this.questionRepository
          .createQueryBuilder('question')
          .where('question.sectionId = :sectionId', { sectionId })
          .select('MAX(question.order)', 'maxOrder')
          .getRawOne();

        createQuestionDto.order = (maxOrder?.maxOrder || 0) + 1;
      }

      const question = this.questionRepository.create({
        ...createQuestionDto,
        sectionId,
      });

      return await this.questionRepository.save(question);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to create question: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to create question');
    }
  }

  async updateQuestion(
    questionId: string,
    updateQuestionDto: UpdateQuestionDto,
    user?: any,
  ): Promise<RQAssessmentQuestion> {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['section', 'section.assessment'],
      });

      if (!question) {
        throw new NotFoundException('Question not found');
      }

      // Verify user has access to the assessment
      await this.findAssessmentById(question.section.assessmentId, user);

      Object.assign(question, updateQuestionDto);
      return await this.questionRepository.save(question);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to update question: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to update question');
    }
  }

  async deleteQuestion(questionId: string, user?: any): Promise<void> {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['section', 'section.assessment'],
      });

      if (!question) {
        throw new NotFoundException('Question not found');
      }

      // Verify user has access to the assessment
      await this.findAssessmentById(question.section.assessmentId, user);

      await this.questionRepository.remove(question);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to delete question: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to delete question');
    }
  }

  async reorderQuestions(
    sectionId: string,
    reorderDto: ReorderQuestionsDto,
    user?: any,
  ): Promise<RQAssessmentQuestion[]> {
    try {
      const section = await this.sectionRepository.findOne({
        where: { sectionId },
        relations: ['assessment', 'questions'],
      });

      if (!section) {
        throw new NotFoundException('Section not found');
      }

      // Verify user has access to the assessment
      await this.findAssessmentById(section.assessmentId, user);

      // Update order for each question
      const updatedQuestions: RQAssessmentQuestion[] = [];
      for (let i = 0; i < reorderDto.questionIds.length; i++) {
        const question = await this.questionRepository.findOne({
          where: { questionId: reorderDto.questionIds[i], sectionId },
        });

        if (question) {
          question.order = i + 1;
          updatedQuestions.push(await this.questionRepository.save(question));
        }
      }

      return updatedQuestions;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to reorder questions: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to reorder questions');
    }
  }

  // ==================== Learner Response Operations ====================

  async startAssessment(
    assessmentId: string,
    userId: string,
  ): Promise<RQAssessmentResponse> {
    try {
      const assessment = await this.findAssessmentById(assessmentId);

      if (assessment.status !== RQAssessmentStatus.PUBLISHED) {
        throw new BadRequestException('Assessment is not published');
      }

      // Check if user already has a completed response
      const completedResponse = await this.responseRepository.findOne({
        where: {
          assessmentId,
          userId,
          status: RQResponseStatus.COMPLETED,
        },
      });

      if (completedResponse) {
        throw new BadRequestException(
          'Assessment already completed. You cannot start it again.',
        );
      }

      // Check if user already has an in-progress response
      const existingResponse = await this.responseRepository.findOne({
        where: {
          assessmentId,
          userId,
          status: RQResponseStatus.IN_PROGRESS,
        },
      });

      if (existingResponse) {
        return existingResponse;
      }

      const response = this.responseRepository.create({
        assessmentId,
        userId,
        status: RQResponseStatus.IN_PROGRESS,
      });

      return await this.responseRepository.save(response);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to start assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to start assessment');
    }
  }

  async saveAnswers(
    responseId: string,
    answers: SubmitAnswerDto[],
    userId: string,
    currentQuestionIndex?: number,
  ): Promise<RQAssessmentAnswer[]> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment already submitted');
      }

      const savedAnswers: RQAssessmentAnswer[] = [];

      for (const answerDto of answers) {
        // Check if answer already exists
        let answer = await this.answerRepository.findOne({
          where: {
            responseId,
            questionId: answerDto.questionId,
          },
        });

        if (answer) {
          // Update existing answer
          answer.answerValue = answerDto.answerValue;
        } else {
          // Create new answer
          answer = this.answerRepository.create({
            responseId,
            questionId: answerDto.questionId,
            answerValue: answerDto.answerValue,
          });
        }

        savedAnswers.push(await this.answerRepository.save(answer));
      }

      // Update current question index if provided
      if (currentQuestionIndex !== undefined) {
        response.currentQuestionIndex = currentQuestionIndex;
        await this.responseRepository.save(response);
      }

      return savedAnswers;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to save answers: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to save answers');
    }
  }

  async setCareerStage(
    responseId: string,
    userId: string,
    setCareerStageDto: SetCareerStageDto,
  ): Promise<RQAssessmentResponse> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException(
          'Cannot change career stage after submission',
        );
      }

      response.careerStage = setCareerStageDto.careerStage;
      return await this.responseRepository.save(response);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to set career stage: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to set career stage');
    }
  }

  /**
   * Section definitions mapping
   * Maps section titles to their definitions
   */
  private readonly SECTION_DEFINITIONS: Record<string, string> = {
    'Voice & Contribution': 'The confidence to speak up and share ideas',
    'Clarity & Expectations': 'Understanding roles, goals, and direction.',
    'Trust & Accountability':
      'Reliability and follow-through in relationships and teams.',
    'Support & Belonging': 'Valuing differences and fostering belonging.',
    'Emotional Regulation':
      'Managing emotions effectively under pressure and stress.',
    'Problem-Solving & Initiative':
      'Constructive decision-making and persistence through obstacles.',
    'Adaptability & Support':
      'Flexibility under pressure and seeking help when needed.',
    'Growth Mindset & Learning':
      'Openness to feedback and learning from mistakes.',
  };

  /**
   * Classification details mapping
   * Maps section names and classification levels to detailed feedback
   */
  private readonly CLASSIFICATION_DETAILS: Record<
    string,
    Record<
      string,
      {
        definition: string;
        your_result: string;
        how_others_may_see_you: string;
        quick_tip: string;
      }
    >
  > = {
    'Voice & Contribution': {
      Low: {
        definition: 'The confidence to speak up and share ideas.',
        your_result:
          'You may hesitate to contribute, especially in unfamiliar or high-stakes situations.',
        how_others_may_see_you: 'Quiet, cautious, or disengaged.',
        quick_tip: 'Start by sharing one small idea in group settings.',
      },
      Medium: {
        definition: 'The confidence to speak up and share ideas.',
        your_result:
          'You often contribute but may hold back depending on the context.',
        how_others_may_see_you:
          'Engaged and thoughtful, but sometimes reserved.',
        quick_tip:
          'Practice speaking up early in discussions to build momentum.',
      },
      High: {
        definition: 'The confidence to speak up and share ideas.',
        your_result:
          'You confidently voice your ideas and encourage others to do the same.',
        how_others_may_see_you:
          'Proactive, engaged, and a positive contributor.',
        quick_tip:
          'Use your confidence to draw quieter voices into the conversation.',
      },
    },
    'Clarity & Expectations': {
      Low: {
        definition: 'Understanding roles, goals, and direction.',
        your_result:
          'You may feel unsettled when goals are unclear or shifting.',
        how_others_may_see_you: 'Needing reassurance or direction.',
        quick_tip: 'Ask clarifying questions at the start of new tasks.',
      },
      Medium: {
        definition: 'Understanding roles, goals, and direction.',
        your_result:
          'You do well with clear expectations but may feel uneasy in ambiguity.',
        how_others_may_see_you:
          'Reliable when things are structured, occasionally uncertain in change.',
        quick_tip: 'Break unclear goals into smaller, actionable steps.',
      },
      High: {
        definition: 'Understanding roles, goals, and direction.',
        your_result:
          'You adjust well to changing goals and remain confident in uncertainty.',
        how_others_may_see_you: 'Dependable, proactive, and adaptable.',
        quick_tip: 'Help others by modeling calm in ambiguous situations.',
      },
    },
    'Respect & Inclusion': {
      Low: {
        definition: 'Valuing differences and fostering belonging.',
        your_result: 'You may overlook perspectives different from your own.',
        how_others_may_see_you: 'Closed off or selective in relationships.',
        quick_tip:
          'Intentionally ask for input from someone different than you.',
      },
      Medium: {
        definition: 'Valuing differences and fostering belonging.',
        your_result:
          'You generally respect others but may not always ensure inclusion.',
        how_others_may_see_you:
          'Approachable, but sometimes unaware of quieter voices.',
        quick_tip: 'Pause to ensure everyone has had a chance to contribute.',
      },
      High: {
        definition: 'Valuing differences and fostering belonging.',
        your_result:
          'You actively welcome diverse perspectives and create belonging.',
        how_others_may_see_you: 'Inclusive, approachable, and trustworthy.',
        quick_tip: 'Continue modeling inclusion by inviting others to share.',
      },
    },
    'Support & Belonging': {
      Low: {
        definition: 'Valuing differences and fostering belonging.',
        your_result: 'You may overlook perspectives different from your own.',
        how_others_may_see_you: 'Closed off or selective in relationships.',
        quick_tip:
          'Intentionally ask for input from someone different than you.',
      },
      Medium: {
        definition: 'Valuing differences and fostering belonging.',
        your_result:
          'You generally respect others but may not always ensure inclusion.',
        how_others_may_see_you:
          'Approachable, but sometimes unaware of quieter voices.',
        quick_tip: 'Pause to ensure everyone has had a chance to contribute.',
      },
      High: {
        definition: 'Valuing differences and fostering belonging.',
        your_result:
          'You actively welcome diverse perspectives and create belonging.',
        how_others_may_see_you: 'Inclusive, approachable, and trustworthy.',
        quick_tip: 'Continue modeling inclusion by inviting others to share.',
      },
    },
    'Feedback & Growth': {
      Low: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result: 'You may resist or take feedback personally.',
        how_others_may_see_you: 'Sensitive or defensive.',
        quick_tip:
          'Reframe feedback as information about the task, not yourself.',
      },
      Medium: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result:
          'You are generally open but may feel uneasy with critique.',
        how_others_may_see_you:
          'Coachable and adaptable, but occasionally sensitive.',
        quick_tip: 'Ask clarifying questions to better understand feedback.',
      },
      High: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result: 'You embrace feedback as an opportunity to improve.',
        how_others_may_see_you: 'Adaptable, reflective, and growth-oriented.',
        quick_tip: 'Share with others how feedback has helped you grow.',
      },
    },
    'Growth Mindset & Learning': {
      Low: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result: 'You may resist or take feedback personally.',
        how_others_may_see_you: 'Sensitive or defensive.',
        quick_tip:
          'Reframe feedback as information about the task, not yourself.',
      },
      Medium: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result:
          'You are generally open but may feel uneasy with critique.',
        how_others_may_see_you:
          'Coachable and adaptable, but occasionally sensitive.',
        quick_tip: 'Ask clarifying questions to better understand feedback.',
      },
      High: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result: 'You embrace feedback as an opportunity to improve.',
        how_others_may_see_you: 'Adaptable, reflective, and growth-oriented.',
        quick_tip: 'Share with others how feedback has helped you grow.',
      },
    },
    'Trust & Accountability': {
      Low: {
        definition: 'Reliability and follow-through in relationships.',
        your_result: 'You may struggle to follow through under stress.',
        how_others_may_see_you: 'Inconsistent or unreliable.',
        quick_tip: 'Use reminders or check-ins to reinforce commitments.',
      },
      Medium: {
        definition: 'Reliability and follow-through in relationships.',
        your_result:
          'You try to be dependable but sometimes slip in consistency.',
        how_others_may_see_you: 'Well-intentioned but not always steady.',
        quick_tip: 'Communicate proactively when you cannot meet expectations.',
      },
      High: {
        definition: 'Reliability and follow-through in relationships.',
        your_result: 'You consistently follow through and own your outcomes.',
        how_others_may_see_you: 'Trustworthy, dependable, and accountable.',
        quick_tip: 'Model accountability by sharing your commitments openly.',
      },
    },
    'Adaptability & Support': {
      Low: {
        definition: 'Flexibility under pressure and willingness to seek help.',
        your_result:
          'Sudden change may feel overwhelming and asking for help feels difficult.',
        how_others_may_see_you: 'Rigid or resistant to change.',
        quick_tip: 'Practice small daily changes to build flexibility.',
      },
      Medium: {
        definition: 'Flexibility under pressure and willingness to seek help.',
        your_result:
          'You adapt fairly well but take time when change is sudden.',
        how_others_may_see_you: 'Flexible, though occasionally hesitant.',
        quick_tip:
          'Identify one supportive person to lean on during transitions.',
      },
      High: {
        definition: 'Flexibility under pressure and willingness to seek help.',
        your_result:
          'You handle change with agility and seek or offer support as needed.',
        how_others_may_see_you:
          'Resourceful, supportive, and steady under pressure.',
        quick_tip: 'Share strategies that help you adjust quickly.',
      },
    },
    'Meaning & Motivation': {
      Low: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You may struggle to see meaning in daily tasks, leading to dips in motivation.',
        how_others_may_see_you: 'Disengaged or uncertain about direction.',
        quick_tip: 'Reflect on why your efforts matter to your future.',
      },
      Medium: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You find purpose at times but can lose drive under stress.',
        how_others_may_see_you:
          'Committed, though not always consistent in energy.',
        quick_tip: 'Link small tasks back to your bigger goals.',
      },
      High: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You are energized by values and purpose, sustaining motivation even in challenges.',
        how_others_may_see_you: 'Passionate, inspiring, and committed.',
        quick_tip: 'Share your "why" to encourage others.',
      },
    },
    'Emotional Regulation': {
      Low: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You may struggle to see meaning in daily tasks, leading to dips in motivation.',
        how_others_may_see_you: 'Disengaged or uncertain about direction.',
        quick_tip: 'Reflect on why your efforts matter to your future.',
      },
      Medium: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You find purpose at times but can lose drive under stress.',
        how_others_may_see_you:
          'Committed, though not always consistent in energy.',
        quick_tip: 'Link small tasks back to your bigger goals.',
      },
      High: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You are energized by values and purpose, sustaining motivation even in challenges.',
        how_others_may_see_you: 'Passionate, inspiring, and committed.',
        quick_tip: 'Share your "why" to encourage others.',
      },
    },
    'Problem Solving & Confidence': {
      Low: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You may second-guess yourself and avoid decisions under pressure.',
        how_others_may_see_you: 'Hesitant or lacking confidence.',
        quick_tip: 'Break challenges into smaller steps to build momentum.',
      },
      Medium: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You solve problems effectively but sometimes hesitate in complex situations.',
        how_others_may_see_you: 'Thoughtful, but occasionally cautious.',
        quick_tip: 'Build confidence by tracking decisions that worked well.',
      },
      High: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You approach problems with confidence and persist through obstacles.',
        how_others_may_see_you: 'Resourceful, steady, and solution-focused.',
        quick_tip: 'Teach others how you approach problem-solving.',
      },
    },
    'Problem-Solving & Initiative': {
      Low: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You may second-guess yourself and avoid decisions under pressure.',
        how_others_may_see_you: 'Hesitant or lacking confidence.',
        quick_tip: 'Break challenges into smaller steps to build momentum.',
      },
      Medium: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You solve problems effectively but sometimes hesitate in complex situations.',
        how_others_may_see_you: 'Thoughtful, but occasionally cautious.',
        quick_tip: 'Build confidence by tracking decisions that worked well.',
      },
      High: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You approach problems with confidence and persist through obstacles.',
        how_others_may_see_you: 'Resourceful, steady, and solution-focused.',
        quick_tip: 'Teach others how you approach problem-solving.',
      },
    },
  };

  /**
   * Map internal classification to user-facing classification
   * Low -> Low, Developing -> Medium, Strong -> High
   */
  private mapClassificationToUserFacing(
    classification: 'Low' | 'Developing' | 'Strong',
  ): 'Low' | 'Medium' | 'High' {
    switch (classification) {
      case 'Low':
        return 'Low';
      case 'Developing':
        return 'Medium';
      case 'Strong':
        return 'High';
      default:
        return 'Medium';
    }
  }

  /**
   * Get classification details for a section
   */
  private getClassificationDetails(
    sectionTitle: string,
    classification: 'Low' | 'Developing' | 'Strong',
  ): {
    definition: string;
    your_result: string;
    how_others_may_see_you: string;
    quick_tip: string;
  } | null {
    const userFacingClassification =
      this.mapClassificationToUserFacing(classification);
    const sectionDetails = this.CLASSIFICATION_DETAILS[sectionTitle];

    if (!sectionDetails) {
      return null;
    }

    const classificationDetails = sectionDetails[userFacingClassification];

    if (!classificationDetails) {
      return null;
    }

    return classificationDetails;
  }

  /**
   * Calculate domain scores and overall resilience index
   * Supports both Likert Scale (1-5) and Rating (1-10 or custom) question types
   */
  private calculateScores(
    sections: RQAssessmentSection[],
    answers: RQAssessmentAnswer[],
  ): {
    domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    >;
    overallResilienceIndex: number;
  } {
    const domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    > = {};

    // Calculate score for each domain (section)
    for (const section of sections) {
      const sectionAnswers = answers.filter((a) =>
        section.questions.some((q) => q.questionId === a.questionId),
      );

      if (sectionAnswers.length === 0) {
        continue;
      }

      // Extract numeric values from answers, handling different question types
      const values: number[] = [];
      const questionScales: number[] = []; // Track max scale for each question

      for (const answer of sectionAnswers) {
        let value: number;
        if (typeof answer.answerValue === 'number') {
          value = answer.answerValue;
        } else if (
          typeof answer.answerValue === 'object' &&
          answer.answerValue.value !== undefined
        ) {
          value = Number(answer.answerValue.value);
        } else if (typeof answer.answerValue === 'string') {
          value = Number(answer.answerValue);
        } else {
          continue; // Skip invalid answers
        }

        // Find the question to determine scale and reverse scoring
        const question = section.questions.find(
          (q) => q.questionId === answer.questionId,
        );
        if (!question) {
          continue;
        }

        // Determine max scale value based on question type
        let maxScaleValue: number;
        if (question.questionType === RQQuestionType.LIKERT_SCALE) {
          maxScaleValue = 5; // Likert scale is typically 1-5
        } else if (question.questionType === RQQuestionType.RATING) {
          // For rating, check options for max value, default to 10
          maxScaleValue = question.options?.max || 10;
        } else {
          // For other types, skip
          continue;
        }

        // Validate value is within the scale range
        if (value >= 1 && value <= maxScaleValue) {
          // Check if question is reverse scored
          if (question.settings && question.settings.reverseScored) {
            value = maxScaleValue + 1 - value; // Reverse the score (1 becomes max, max becomes 1)
          }
          values.push(value);
          questionScales.push(maxScaleValue); // Track this question's scale
        }
      }

      if (values.length === 0) {
        continue;
      }

      // Calculate raw score (average)
      const rawScore =
        values.reduce((sum, val) => sum + val, 0) / values.length;

      // Use the most common scale value for percentage calculation
      // If all questions have the same scale, use that; otherwise use average
      const maxScaleValue =
        questionScales.length > 0
          ? Math.max(...questionScales) // Use max scale if mixed, or just the scale if all same
          : 5; // Fallback default

      // Calculate percentage: (Raw Score ÷ maxScaleValue) × 100
      const percentage = (rawScore / maxScaleValue) * 100;

      // Classify: 0-40%: Low, 41-70%: Developing, 71-100%: Strong
      let classification: 'Low' | 'Developing' | 'Strong';
      if (percentage <= 40) {
        classification = 'Low';
      } else if (percentage <= 70) {
        classification = 'Developing';
      } else {
        classification = 'Strong';
      }

      // Get definition for this section, fallback to section description if not in mapping
      const definition =
        this.SECTION_DEFINITIONS[section.title] || section.description || '';

      // Get classification details (your_result, how_others_may_see_you, quick_tip)
      const classificationDetails = this.getClassificationDetails(
        section.title,
        classification,
      );

      domainScores[section.title] = {
        rawScore: Math.round(rawScore * 100) / 100, // Round to 2 decimal places
        percentage: Math.round(percentage * 100) / 100,
        classification,
        definition: classificationDetails?.definition || definition,
        your_result: classificationDetails?.your_result,
        how_others_may_see_you: classificationDetails?.how_others_may_see_you,
        quick_tip: classificationDetails?.quick_tip,
      };
    }

    // Calculate overall resilience index (mean of all domain percentages)
    const percentages = Object.values(domainScores).map((ds) => ds.percentage);
    const overallResilienceIndex =
      percentages.length > 0
        ? percentages.reduce((sum, p) => sum + p, 0) / percentages.length
        : 0;

    return {
      domainScores,
      overallResilienceIndex: Math.round(overallResilienceIndex * 100) / 100,
    };
  }

  async submitAssessment(
    responseId: string,
    userId: string,
  ): Promise<{
    domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    >;
    overallResilienceIndex: number;
  }> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment already submitted');
      }

      // Validate career stage is set
      if (!response.careerStage) {
        throw new BadRequestException(
          'Career stage must be selected before submission',
        );
      }

      // Get all answers for this response
      const answers = await this.answerRepository.find({
        where: { responseId },
      });

      // Validate all required questions are answered
      for (const section of response.assessment.sections) {
        for (const question of section.questions) {
          if (question.isRequired) {
            const hasAnswer = answers.some(
              (a) => a.questionId === question.questionId,
            );
            if (!hasAnswer) {
              throw new BadRequestException(
                `Required question "${question.questionText}" is not answered`,
              );
            }
          }
        }
      }

      // Calculate scores
      const { domainScores, overallResilienceIndex } = this.calculateScores(
        response.assessment.sections,
        answers,
      );

      // Update response with scores
      response.status = RQResponseStatus.COMPLETED;
      response.submittedAt = new Date();
      response.domainScores = domainScores;
      response.overallResilienceIndex = overallResilienceIndex;

      // Save the response but return only the scores
      await this.responseRepository.save(response);

      // Return only domain scores and overall resilience index
      return {
        domainScores,
        overallResilienceIndex,
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to submit assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to submit assessment');
    }
  }

  async getResponse(responseId: string, userId: string): Promise<any> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
          'assessment.assessmentOrganizations',
          'assessment.assessmentOrganizations.organization',
          'answers',
          'answers.question',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Build section-level scores with section information
      // If domainScores exist (assessment is completed), format them with section details
      const sectionScores: Array<{
        sectionId: string;
        sectionName: string;
        sectionOrder: number;
        rawScore: number; // Average of 10 responses in that section
        percentage: number; // (Raw Score ÷ 10) × 100
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
      }> = [];

      if (
        response.domainScores &&
        response.status === RQResponseStatus.COMPLETED
      ) {
        // Get sections sorted by order
        const sortedSections = response.assessment.sections.sort(
          (a, b) => a.order - b.order,
        );

        // Build section scores array with section metadata
        for (const section of sortedSections) {
          const domainScore = response.domainScores[section.title];
          if (domainScore) {
            sectionScores.push({
              sectionId: section.sectionId,
              sectionName: section.title,
              sectionOrder: section.order,
              rawScore: domainScore.rawScore,
              percentage: domainScore.percentage,
              classification: domainScore.classification,
              definition: domainScore.definition || section.description || '',
            });
          }
        }
      }

      // Return response with section scores
      return {
        ...response,
        sectionScores: sectionScores,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to fetch response: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch response');
    }
  }

  /**
   * Check if a user has completed an assessment
   * Returns the completed response if found, null otherwise
   */
  async getUserResponseForAssessment(
    assessmentId: string,
    userId: string,
  ): Promise<RQAssessmentResponse | null> {
    try {
      const response = await this.responseRepository.findOne({
        where: {
          assessmentId,
          userId,
        },
        relations: ['assessment', 'answers'],
        order: {
          createdAt: 'DESC', // Get the most recent response
        },
      });

      return response || null;
    } catch (error) {
      this.logger.error(
        `Failed to get user response for assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to get user response');
    }
  }

  // ==================== Learner Endpoints ====================

  /**
   * Helper method to check if user has access to an assessment
   * User has access if:
   * 1. They are a superadmin, OR
   * 2. The assessment's organization matches user's organization(s), OR
   * 3. The assessment is linked to a course the user is enrolled in, OR
   * 4. The assessment is assigned to an organization, and the user is enrolled in a course belonging to that organization (cascading access)
   */
  private async hasAccessToAssessment(
    assessment: RQResilienceAssessment,
    userId: string,
    user?: any,
  ): Promise<boolean> {
    if (!user) {
      return false;
    }

    // Superadmins have access to everything
    if (TenantFilterUtils.isSuperadmin(user)) {
      return true;
    }

    // Check organization-based access (direct user organization membership)
    const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);
    if (organizationIds.length > 0) {
      const validOrgIds = organizationIds.filter((id) => id != null);

      // Check single organizationId
      if (
        assessment.organizationId &&
        validOrgIds.includes(assessment.organizationId)
      ) {
        return true;
      }

      // Check many-to-many organization assignments
      if (
        assessment.assessmentOrganizations &&
        assessment.assessmentOrganizations.length > 0
      ) {
        const assessmentOrgIds = assessment.assessmentOrganizations.map(
          (ao) => ao.organizationId,
        );
        if (assessmentOrgIds.some((orgId) => validOrgIds.includes(orgId))) {
          return true;
        }
      }
    }

    // Check course enrollment-based access (direct course link)
    if (assessment.courseId) {
      const enrollment = await this.courseEnrollmentRepository.findOne({
        where: {
          userId,
          courseId: assessment.courseId,
          enrollmentStatus: In([
            EnrollmentStatus.ENROLLED,
            EnrollmentStatus.COMPLETED,
          ]),
        },
      });
      if (enrollment) {
        return true;
      }
    }

    // Cascading organization access: If assessment is assigned to an organization,
    // and user is enrolled in a course belonging to that organization, grant access
    const userEnrollments = await this.courseEnrollmentRepository.find({
      where: {
        userId,
        enrollmentStatus: In([
          EnrollmentStatus.ENROLLED,
          EnrollmentStatus.COMPLETED,
        ]),
      },
      relations: ['course'],
    });

    const enrolledCourseOrgIds = userEnrollments
      .map((e) => e.course?.organizationId)
      .filter((id) => id != null);

    if (enrolledCourseOrgIds.length > 0) {
      // Check if assessment is assigned to any of the organizations that the enrolled courses belong to
      if (
        assessment.organizationId &&
        enrolledCourseOrgIds.includes(assessment.organizationId)
      ) {
        return true;
      }

      // Check many-to-many organization assignments
      if (
        assessment.assessmentOrganizations &&
        assessment.assessmentOrganizations.length > 0
      ) {
        const assessmentOrgIds = assessment.assessmentOrganizations.map(
          (ao) => ao.organizationId,
        );
        if (
          assessmentOrgIds.some((orgId) => enrolledCourseOrgIds.includes(orgId))
        ) {
          return true;
        }
      }
    }

    return false;
  }

  /**
   * Get available assessments for learners (published assessments)
   * Filters by user's organization(s) or shows all if user is a superadmin
   */
  async getAvailableAssessmentsForLearner(
    userId: string,
    user?: any,
  ): Promise<RQResilienceAssessment[]> {
    try {
      const queryBuilder = this.assessmentRepository
        .createQueryBuilder('assessment')
        .leftJoinAndSelect('assessment.sections', 'sections')
        .leftJoinAndSelect(
          'assessment.assessmentOrganizations',
          'assessmentOrganizations',
        )
        .leftJoinAndSelect('assessment.course', 'course')
        .where('assessment.status = :status', {
          status: RQAssessmentStatus.PUBLISHED,
        })
        .andWhere('assessment.isActive = :isActive', { isActive: true });

      // Apply organization-based tenant filtering (check both single orgId and many-to-many)
      // Learners see assessments from their organization(s) OR courses they're enrolled in, superadmins see all
      if (user) {
        if (!TenantFilterUtils.isSuperadmin(user)) {
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(user);

          // Get courses the user is enrolled in (with their organization info)
          const userEnrollments = await this.courseEnrollmentRepository.find({
            where: {
              userId,
              enrollmentStatus: In([
                EnrollmentStatus.ENROLLED,
                EnrollmentStatus.COMPLETED,
              ]),
            },
            relations: ['course'],
          });
          const enrolledCourseIds = userEnrollments.map((e) => e.courseId);

          // Get organization IDs from enrolled courses (for cascading access)
          const enrolledCourseOrgIds = userEnrollments
            .map((e) => e.course?.organizationId)
            .filter((id) => id != null);

          // Build conditions: organization match OR course enrollment match OR cascading organization match
          const conditions: string[] = [];
          const params: any = {};

          // Organization-based access (direct user organization membership)
          if (organizationIds.length > 0) {
            const validOrgIds = organizationIds.filter((id) => id != null);
            if (validOrgIds.length > 0) {
              conditions.push(
                '(assessment.organizationId IN (:...organizationIds) OR assessmentOrganizations.organizationId IN (:...organizationIds))',
              );
              params.organizationIds = validOrgIds;
            }
          }

          // Course enrollment-based access (direct course link)
          if (enrolledCourseIds.length > 0) {
            conditions.push('assessment.courseId IN (:...enrolledCourseIds)');
            params.enrolledCourseIds = enrolledCourseIds;
          }

          // Cascading organization access: If assessment is assigned to an organization,
          // and student is enrolled in a course belonging to that organization, grant access
          if (enrolledCourseOrgIds.length > 0) {
            const uniqueCourseOrgIds = [...new Set(enrolledCourseOrgIds)];
            conditions.push(
              '(assessment.organizationId IN (:...courseOrgIds) OR assessmentOrganizations.organizationId IN (:...courseOrgIds))',
            );
            params.courseOrgIds = uniqueCourseOrgIds;
          }

          // If user has no organization and no course enrollments, return empty array
          if (conditions.length === 0) {
            return [];
          }

          // Combine conditions with OR
          queryBuilder.andWhere(`(${conditions.join(' OR ')})`, params);
        }
        // Superadmins see all assessments (no additional filter)
      } else {
        // If no user context, return empty array for security
        return [];
      }

      const assessments = await queryBuilder
        .orderBy('assessment.createdAt', 'DESC')
        .getMany();

      // For each assessment, check if user has a response
      const assessmentsWithStatus = await Promise.all(
        assessments.map(async (assessment) => {
          const response = await this.responseRepository.findOne({
            where: {
              assessmentId: assessment.assessmentId,
              userId,
            },
            order: { createdAt: 'DESC' },
          });

          return {
            ...assessment,
            hasResponse: !!response,
            responseStatus: response?.status || null,
            responseId: response?.responseId || null,
          };
        }),
      );

      return assessmentsWithStatus as any;
    } catch (error) {
      this.logger.error(
        `Failed to get available assessments: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get available assessments',
      );
    }
  }

  /**
   * Get assessment overview (for the "Begin" screen showing RQ model description)
   * Validates user has access to the assessment based on organization or course enrollment
   */
  async getAssessmentOverview(
    assessmentId: string,
    userId: string,
    user?: any,
  ): Promise<{
    assessmentId: string;
    title: string;
    overview: string;
    description: string;
    instructions: string;
    totalQuestions: number;
    totalDomains: number;
  }> {
    try {
      const queryBuilder = this.assessmentRepository
        .createQueryBuilder('assessment')
        .leftJoinAndSelect('assessment.sections', 'sections')
        .leftJoinAndSelect('sections.questions', 'questions')
        .leftJoinAndSelect(
          'assessment.assessmentOrganizations',
          'assessmentOrganizations',
        )
        .leftJoinAndSelect('assessment.course', 'course')
        .where('assessment.assessmentId = :assessmentId', { assessmentId })
        .andWhere('assessment.status = :status', {
          status: RQAssessmentStatus.PUBLISHED,
        });

      const assessment = await queryBuilder.getOne();

      if (!assessment) {
        throw new NotFoundException('Assessment not found or not published');
      }

      // Check if user has access (organization or course enrollment)
      const hasAccess = await this.hasAccessToAssessment(
        assessment,
        userId,
        user,
      );
      if (!hasAccess) {
        throw new NotFoundException('Assessment not found');
      }

      const totalQuestions = assessment.sections.reduce(
        (sum, section) => sum + (section.questions?.length || 0),
        0,
      );

      return {
        assessmentId: assessment.assessmentId,
        title: assessment.title,
        overview: assessment.overview || '',
        description: assessment.description || '',
        instructions: assessment.instructions || '',
        totalQuestions,
        totalDomains: assessment.sections.length,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to get assessment overview: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get assessment overview',
      );
    }
  }

  /**
   * Get questions with progress for learner
   * Validates user has access to the assessment based on organization
   */
  async getQuestionsWithProgress(
    responseId: string,
    userId: string,
    user?: any,
  ): Promise<{
    responseId: string;
    assessmentId: string;
    careerStage: string | null;
    currentQuestionIndex: number;
    totalQuestions: number;
    sections: Array<{
      sectionId: string;
      title: string;
      description: string;
      order: number;
      questions: Array<{
        questionId: string;
        questionText: string;
        questionType: string;
        order: number;
        isRequired: boolean;
        options: any;
        hasAnswered: boolean;
        answerValue: any;
        rawAnswerValue?: any;
      }>;
    }>;
  }> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
          'assessment.assessmentOrganizations',
          'answers',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Validate user has access to the assessment (organization or course enrollment)
      // Load assessment organizations if not already loaded
      if (!response.assessment.assessmentOrganizations) {
        response.assessment.assessmentOrganizations =
          await this.assessmentOrganizationRepository.find({
            where: { assessmentId: response.assessment.assessmentId },
          });
      }

      const hasAccess = await this.hasAccessToAssessment(
        response.assessment,
        userId,
        user,
      );
      if (!hasAccess) {
        throw new NotFoundException('Response not found');
      }

      // Get all answers for this response and normalize answer values
      const answersMap = new Map<
        string,
        { rawValue: any; normalizedValue: any }
      >();

      for (const answer of response.answers) {
        // Normalize answer value - extract numeric value if it's stored as an object
        let normalizedValue = answer.answerValue;

        if (answer.answerValue !== null && answer.answerValue !== undefined) {
          if (typeof answer.answerValue === 'number') {
            normalizedValue = answer.answerValue;
          } else if (typeof answer.answerValue === 'object') {
            // Check for common object formats: { value: X }, { selectedValue: X }, etc.
            if (answer.answerValue.value !== undefined) {
              normalizedValue = answer.answerValue.value;
            } else if (answer.answerValue.selectedValue !== undefined) {
              normalizedValue = answer.answerValue.selectedValue;
            } else if (answer.answerValue.rating !== undefined) {
              normalizedValue = answer.answerValue.rating;
            } else {
              // Keep the object as-is if no recognized property
              normalizedValue = answer.answerValue;
            }
          } else if (typeof answer.answerValue === 'string') {
            // Try to parse as number if it's a numeric string
            const parsed = Number(answer.answerValue);
            normalizedValue = isNaN(parsed) ? answer.answerValue : parsed;
          }
        }

        answersMap.set(answer.questionId, {
          rawValue: answer.answerValue,
          normalizedValue: normalizedValue,
        });
      }

      // Build sections with questions and answer status
      const sections = response.assessment.sections
        .sort((a, b) => a.order - b.order)
        .map((section) => ({
          sectionId: section.sectionId,
          title: section.title,
          description: section.description,
          order: section.order,
          questions: section.questions
            .sort((a, b) => a.order - b.order)
            .map((question) => {
              const answerData = answersMap.get(question.questionId);
              const hasAnswer = !!answerData;

              return {
                questionId: question.questionId,
                questionText: question.questionText,
                questionType: question.questionType,
                order: question.order,
                isRequired: question.isRequired,
                options: question.options,
                hasAnswered: hasAnswer, // Changed from hasAnswer to hasAnswered for consistency
                answerValue: hasAnswer ? answerData.normalizedValue : null,
                // Include raw value for debugging if needed
                rawAnswerValue: hasAnswer ? answerData.rawValue : null,
              };
            }),
        }));

      const totalQuestions = sections.reduce(
        (sum, section) => sum + section.questions.length,
        0,
      );

      return {
        responseId: response.responseId,
        assessmentId: response.assessmentId,
        careerStage: response.careerStage,
        currentQuestionIndex: response.currentQuestionIndex,
        totalQuestions,
        sections,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to get questions with progress: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get questions with progress',
      );
    }
  }

  /**
   * Get assessment results with domain breakdown
   * Validates user has access to the assessment based on organization
   */
  async getAssessmentResults(
    responseId: string,
    userId: string,
    user?: any,
  ): Promise<AssessmentResultsDto> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.assessmentOrganizations',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Validate user has access to the assessment (organization or course enrollment)
      // Load assessment organizations if not already loaded
      if (!response.assessment.assessmentOrganizations) {
        response.assessment.assessmentOrganizations =
          await this.assessmentOrganizationRepository.find({
            where: { assessmentId: response.assessment.assessmentId },
          });
      }

      const hasAccess = await this.hasAccessToAssessment(
        response.assessment,
        userId,
        user,
      );
      if (!hasAccess) {
        throw new NotFoundException('Response not found');
      }

      if (response.status !== RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment not yet completed');
      }

      if (!response.domainScores || !response.overallResilienceIndex) {
        throw new BadRequestException('Results not calculated');
      }

      // Build domain scores with additional metadata
      const domainScores: DomainScoreDto[] = response.assessment.sections
        .sort((a, b) => a.order - b.order)
        .reduce<DomainScoreDto[]>((acc, section) => {
          const score = response.domainScores![section.title];
          if (!score) {
            return acc;
          }

          acc.push({
            domainName: section.title,
            rawScore: score.rawScore,
            percentage: score.percentage,
            classification: score.classification,
            definition: score.definition || section.description || undefined,
            // These would typically come from a content management system or configuration
            // For now, we'll provide placeholder values
            yourResult: `Your ${section.title} score of ${score.percentage}% indicates ${score.classification.toLowerCase()} resilience in this domain.`,
            howOthersMaySeeYou: `Others may perceive you as having ${score.classification.toLowerCase()} capabilities in ${section.title}.`,
            quickTip:
              score.classification === 'Low'
                ? `Focus on developing skills in ${section.title} to improve your resilience.`
                : score.classification === 'Developing'
                  ? `Continue building on your strengths in ${section.title}.`
                  : `Maintain your strong performance in ${section.title}.`,
          });
          return acc;
        }, []);

      // Generate summary narrative
      const avgPercentage = response.overallResilienceIndex;
      let summaryNarrative = '';
      if (avgPercentage <= 40) {
        summaryNarrative = `Your overall Resilience Index of ${avgPercentage}% indicates areas for growth. Focus on developing key resilience domains to enhance your ability to navigate challenges effectively.`;
      } else if (avgPercentage <= 70) {
        summaryNarrative = `Your overall Resilience Index of ${avgPercentage}% shows developing resilience. You have a solid foundation and opportunities to strengthen specific domains.`;
      } else {
        summaryNarrative = `Your overall Resilience Index of ${avgPercentage}% demonstrates strong resilience. You have well-developed capabilities across key domains.`;
      }

      return {
        responseId: response.responseId,
        assessmentId: response.assessmentId,
        careerStage: response.careerStage || '',
        overallResilienceIndex: response.overallResilienceIndex,
        domainScores,
        summaryNarrative,
        submittedAt: response.submittedAt || response.createdAt,
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to get assessment results: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get assessment results',
      );
    }
  }

  // ==================== Section Reordering ====================

  async reorderSections(
    assessmentId: string,
    reorderSectionsDto: ReorderSectionsDto,
    user?: any,
  ): Promise<RQAssessmentSection[]> {
    try {
      // Verify assessment exists and user has access
      await this.findAssessmentById(assessmentId, user);

      const { sections } = reorderSectionsDto;

      // Update each section's order
      const updatedSections: RQAssessmentSection[] = [];

      for (const sectionOrder of sections) {
        const section = await this.sectionRepository.findOne({
          where: {
            sectionId: sectionOrder.sectionId,
            assessmentId,
          },
        });

        if (!section) {
          throw new NotFoundException(
            `Section with ID ${sectionOrder.sectionId} not found`,
          );
        }

        section.order = sectionOrder.order;
        const updatedSection = await this.sectionRepository.save(section);
        updatedSections.push(updatedSection);
      }

      // Return all sections for the assessment in their new order
      return await this.sectionRepository.find({
        where: { assessmentId },
        order: { order: 'ASC' },
        relations: ['questions'],
      });
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to reorder sections: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to reorder sections');
    }
  }

  /**
   * Get domain scores for a completed assessment
   * Returns the same format as submitAssessment response
   */
  async getAssessmentScores(
    responseId: string,
    userId: string,
    user?: any,
  ): Promise<{
    domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    >;
    overallResilienceIndex: number;
  }> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: ['assessment', 'assessment.assessmentOrganizations'],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Validate user has access to the assessment (organization or course enrollment)
      // Load assessment organizations if not already loaded
      if (!response.assessment.assessmentOrganizations) {
        response.assessment.assessmentOrganizations =
          await this.assessmentOrganizationRepository.find({
            where: { assessmentId: response.assessment.assessmentId },
          });
      }

      const hasAccess = await this.hasAccessToAssessment(
        response.assessment,
        userId,
        user,
      );
      if (!hasAccess) {
        throw new NotFoundException('Response not found');
      }

      if (response.status !== RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment not yet completed');
      }

      if (!response.domainScores || !response.overallResilienceIndex) {
        throw new BadRequestException('Results not calculated');
      }

      // Ensure definitions and classification details are included in domain scores
      // This handles cases where older submissions might not have all fields stored
      const domainScoresWithDefinitions: Record<
        string,
        {
          rawScore: number;
          percentage: number;
          classification: 'Low' | 'Developing' | 'Strong';
          definition: string;
          your_result?: string;
          how_others_may_see_you?: string;
          quick_tip?: string;
        }
      > = {};

      for (const [sectionTitle, score] of Object.entries(
        response.domainScores,
      )) {
        // Get classification details if not already stored
        const classificationDetails = score.your_result
          ? null // Already has details stored
          : this.getClassificationDetails(sectionTitle, score.classification);

        domainScoresWithDefinitions[sectionTitle] = {
          rawScore: score.rawScore,
          percentage: score.percentage,
          classification: score.classification,
          // Use stored definition if available, otherwise get from classification details or mapping
          definition:
            score.definition ||
            classificationDetails?.definition ||
            this.SECTION_DEFINITIONS[sectionTitle] ||
            '',
          // Use stored values if available, otherwise get from classification details
          your_result: score.your_result || classificationDetails?.your_result,
          how_others_may_see_you:
            score.how_others_may_see_you ||
            classificationDetails?.how_others_may_see_you,
          quick_tip: score.quick_tip || classificationDetails?.quick_tip,
        };
      }

      // Return domain scores in the same format as submitAssessment
      return {
        domainScores: domainScoresWithDefinitions,
        overallResilienceIndex: Number(response.overallResilienceIndex),
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to get assessment scores: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to get assessment scores');
    }
  }

  /**
   * Get complete assessment with questions and answers grouped by sections
   * Shows section scores and individual question responses
   */
  async getQuestionsWithAnswers(
    responseId: string,
    userId: string,
    user?: any,
  ): Promise<{
    responseId: string;
    assessmentId: string;
    assessmentTitle: string;
    status: string;
    careerStage: string | null;
    submittedAt: Date | null;
    overallResilienceIndex: number | null;
    sections: Array<{
      sectionId: string;
      sectionName: string;
      sectionDescription: string;
      sectionOrder: number;
      score: number | null;
      questions: Array<{
        questionId: string;
        questionText: string;
        questionOrder: number;
        response: number | string | null;
      }>;
    }>;
  }> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
          'assessment.assessmentOrganizations',
          'answers',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Validate user has access to the assessment
      if (!response.assessment.assessmentOrganizations) {
        response.assessment.assessmentOrganizations =
          await this.assessmentOrganizationRepository.find({
            where: { assessmentId: response.assessment.assessmentId },
          });
      }

      const hasAccess = await this.hasAccessToAssessment(
        response.assessment,
        userId,
        user,
      );
      if (!hasAccess) {
        throw new NotFoundException('Response not found');
      }

      // Create a map of answers by questionId
      const answersMap = new Map<string, any>();
      for (const answer of response.answers) {
        let normalizedValue = answer.answerValue;

        // Normalize answer value to extract the numeric/string value
        if (answer.answerValue !== null && answer.answerValue !== undefined) {
          if (typeof answer.answerValue === 'number') {
            normalizedValue = answer.answerValue;
          } else if (typeof answer.answerValue === 'object') {
            if (answer.answerValue.value !== undefined) {
              normalizedValue = answer.answerValue.value;
            } else if (answer.answerValue.selectedValue !== undefined) {
              normalizedValue = answer.answerValue.selectedValue;
            } else if (answer.answerValue.rating !== undefined) {
              normalizedValue = answer.answerValue.rating;
            }
          } else if (typeof answer.answerValue === 'string') {
            const parsed = Number(answer.answerValue);
            normalizedValue = isNaN(parsed) ? answer.answerValue : parsed;
          }
        }

        answersMap.set(answer.questionId, normalizedValue);
      }

      // Build sections with questions and answers
      const sections = response.assessment.sections
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          // Get score for this section from domain scores if available
          let sectionScore: number | null = null;
          if (response.domainScores && response.domainScores[section.title]) {
            // Use the percentage as the score (0-100 scale)
            // Or you can use rawScore (0-5 scale). Based on the image, it looks like a decimal score
            sectionScore =
              Math.round(response.domainScores[section.title].rawScore * 10) /
              10;
          }

          const questions = section.questions
            .sort((a, b) => a.order - b.order)
            .map((question) => ({
              questionId: question.questionId,
              questionText: question.questionText,
              questionOrder: question.order,
              response: answersMap.get(question.questionId) || null,
            }));

          return {
            sectionId: section.sectionId,
            sectionName: section.title,
            sectionDescription: section.description,
            sectionOrder: section.order,
            score: sectionScore,
            questions,
          };
        });

      return {
        responseId: response.responseId,
        assessmentId: response.assessmentId,
        assessmentTitle: response.assessment.title,
        status: response.status,
        careerStage: response.careerStage,
        submittedAt: response.submittedAt,
        overallResilienceIndex: response.overallResilienceIndex
          ? Number(response.overallResilienceIndex)
          : null,
        sections,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to get questions with answers: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get questions with answers',
      );
    }
  }

  /**
   * Generate PDF report for assessment response
   */
  async generatePDF(
    responseId: string,
    userId: string,
    user?: any,
  ): Promise<Buffer> {
    try {
      // Get questions with answers data
      const questionsData = await this.getQuestionsWithProgress(
        responseId,
        userId,
        user,
      );

      // Get assessment scores for section 6
      type ScoresData = {
        domainScores: Record<
          string,
          {
            rawScore: number;
            percentage: number;
            classification: 'Low' | 'Developing' | 'Strong';
            definition: string;
            your_result?: string;
            how_others_may_see_you?: string;
            quick_tip?: string;
          }
        >;
        overallResilienceIndex: number;
      };
      let scoresData: ScoresData | null = null;
      try {
        this.logger.log(
          `Fetching assessment scores for responseId: ${responseId}, userId: ${userId}`,
        );
        scoresData = await this.getAssessmentScores(responseId, userId, user);
        this.logger.log(
          `Successfully fetched scores. Domain count: ${Object.keys(scoresData.domainScores).length}`,
        );
        this.logger.log(
          `Domain names: ${Object.keys(scoresData.domainScores).join(', ')}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to fetch scores for PDF generation: ${error.message}`,
        );
        this.logger.error(`Error stack: ${error.stack}`);
        this.logger.error(`ResponseId: ${responseId}, UserId: ${userId}`);
        throw new InternalServerErrorException(
          `Failed to fetch assessment scores: ${error.message}`,
        );
      }

      // Read the HTML template
      const templatePath = join(
        process.cwd(),
        'src',
        'modules',
        'rq-resilience',
        'templates',
        'ResilienceQuotient_RQ_ProfessionalReport_Exam.html',
      );
      let htmlContent = await readFile(templatePath, 'utf-8');

      // Replace student name/email in the header
      htmlContent = await this.replaceStudentName(htmlContent, userId, user);

      // Generate dynamic HTML for all sections
      htmlContent = this.generateDynamicSections(htmlContent, questionsData);

      // Generate section 6 with scores data if available
      if (scoresData) {
        this.logger.log(
          `Generating section 6 with scores data. Domains: ${Object.keys(scoresData.domainScores).join(', ')}`,
        );
        this.logger.log(
          `Overall Resilience Index: ${scoresData.overallResilienceIndex}`,
        );
        htmlContent = this.generateSection6(htmlContent, scoresData);
        this.logger.log('Section 6 generation completed successfully');
      } else {
        this.logger.error(
          'No scores data available for section 6 generation - this should not happen for completed assessments',
        );
        throw new InternalServerErrorException(
          'Scores data is required for PDF generation',
        );
      }

      // Embed images as base64 data URIs
      this.logger.log('Embedding images in HTML...');
      htmlContent = await this.embedImagesAsBase64(htmlContent);
      this.logger.log('Images embedded successfully');

      // Generate PDF using Puppeteer
      const puppeteer = require('puppeteer');
      const fs = require('fs');
      
      // Try to find Chrome/Chromium executable
      let launchOptions: any = {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      };

      // Try to use bundled Chromium first, fallback to system Chrome if available
      let executablePath: string | null = null;
      
      try {
        const bundledPath = puppeteer.executablePath();
        if (bundledPath && fs.existsSync(bundledPath)) {
          executablePath = bundledPath;
          this.logger.log(`Using bundled Chromium at: ${bundledPath}`);
        } else if (bundledPath) {
          this.logger.warn(`Bundled Chromium path exists but file not found: ${bundledPath}. Will try system Chrome or auto-download.`);
        }
      } catch (error) {
        this.logger.warn('Bundled Chromium not found, trying system Chrome');
      }

      // If bundled Chromium not found or doesn't exist, try common Chrome paths (Windows)
      if (!executablePath) {
        const possiblePaths = [
          process.env.CHROME_PATH,
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
          process.env.PROGRAMFILES ? `${process.env.PROGRAMFILES}\\Google\\Chrome\\Application\\chrome.exe` : null,
          process.env['PROGRAMFILES(X86)'] ? `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe` : null,
        ].filter(Boolean);

        for (const path of possiblePaths) {
          if (path && fs.existsSync(path)) {
            executablePath = path;
            this.logger.log(`Using system Chrome at: ${path}`);
            break;
          }
        }
      }

      // Only set executablePath if we found a valid one that exists
      if (executablePath && fs.existsSync(executablePath)) {
        launchOptions.executablePath = executablePath;
      } else {
        // If no executable found, let Puppeteer handle it (will download Chromium if needed)
        this.logger.log('No Chrome/Chromium executable found. Puppeteer will download Chromium automatically if needed.');
      }

      let browser;
      try {
        browser = await puppeteer.launch(launchOptions);
      } catch (launchError: any) {
        // If launch fails because browser is not found, try without executablePath to trigger download
        if (launchError.message && launchError.message.includes('Browser was not found')) {
          this.logger.warn('Browser not found at specified path, attempting to download Chromium...');
          delete launchOptions.executablePath;
          browser = await puppeteer.launch(launchOptions);
        } else {
          throw launchError;
        }
      }

      try {
        const page = await browser.newPage();

        // Set a longer timeout for page content loading
        page.setDefaultNavigationTimeout(60000);

        // Use 'domcontentloaded' instead of 'networkidle0' to avoid timeout issues
        // Since we're using local HTML content, we don't need to wait for network
        await page.setContent(htmlContent, {
          waitUntil: 'domcontentloaded',
          timeout: 60000,
        });

        const pdfBuffer = await page.pdf({
          format: 'A4',
          margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' },
          printBackground: true,
          displayHeaderFooter: false,
          timeout: 60000,
        });

        return Buffer.from(pdfBuffer);
      } finally {
        await browser.close();
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to generate PDF: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to generate PDF');
    }
  }

  /**
   * Generate dynamic HTML for all sections
   * Replaces static table data with dynamic data from API for all sections
   */
  private generateDynamicSections(
    htmlContent: string,
    questionsData: {
      sections: Array<{
        sectionId: string;
        title: string;
        order: number;
        questions: Array<{
          questionText: string;
          answerValue: any;
        }>;
      }>;
    },
  ): string {
    // Process each section
    questionsData.sections.forEach((section) => {
      htmlContent = this.generateDynamicSectionTable(htmlContent, section);
    });

    return htmlContent;
  }

  /**
   * Generate dynamic table for a single section
   */
  private generateDynamicSectionTable(
    htmlContent: string,
    section: {
      sectionId: string;
      title: string;
      order: number;
      questions: Array<{
        questionText: string;
        answerValue: any;
      }>;
    },
  ): string {
    // Calculate raw score (average of all answers)
    const answeredQuestions = section.questions.filter(
      (q) => q.answerValue !== null,
    );
    const rawScore =
      answeredQuestions.length > 0
        ? (
            answeredQuestions.reduce(
              (sum, q) => sum + Number(q.answerValue || 0),
              0,
            ) / answeredQuestions.length
          ).toFixed(1)
        : '0.0';

    // Get CSS class mapping for this section
    const sectionClasses = this.getSectionClasses(section.title);
    if (!sectionClasses) {
      this.logger.warn(
        `No CSS class mapping found for section: ${section.title}`,
      );
      return htmlContent;
    }

    // Generate table rows matching the exact HTML structure
    let tableRows = '';
    section.questions.forEach((question, index) => {
      const answerValue =
        question.answerValue !== null ? question.answerValue : '';

      let rowClass: string;
      let questionCellClass: string;
      let answerCellClass: string;

      if (index === 0) {
        // First row: special classes
        rowClass = sectionClasses.firstRow.rowClass;
        questionCellClass = sectionClasses.firstRow.questionCellClass;
        answerCellClass = sectionClasses.firstRow.answerCellClass;
      } else {
        // Subsequent rows: alternating pattern
        const rowPattern = sectionClasses.rowPattern || [
          '',
          'c23',
          'c10',
          'c23',
          'c10',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
        ];
        rowClass = rowPattern[index] || (index % 2 === 1 ? 'c23' : 'c10');

        // Cell classes: alternating with c19
        // Pattern: even indices (2, 4, 6, 8) have c19 added
        const hasC19 = index % 2 === 0;
        questionCellClass = hasC19
          ? `${sectionClasses.cellClasses.question} c19`
          : sectionClasses.cellClasses.question;

        // Answer cell: alternate between main and alternate class if available
        // For Voice & Contribution: odd indices use c67, even indices use c16
        let answerBase = sectionClasses.cellClasses.answer;
        if (sectionClasses.cellClasses.answerAlternate) {
          // Alternate: odd indices use main, even indices use alternate
          answerBase =
            index % 2 === 1
              ? sectionClasses.cellClasses.answer
              : sectionClasses.cellClasses.answerAlternate;
        }
        answerCellClass = hasC19 ? `${answerBase} c19` : answerBase;
      }

      tableRows += `<tr class="${rowClass}"><td class="${questionCellClass}" colspan="1" rowspan="1"><p class="c6"><span class="c22">${index + 1}. ${this.escapeHtml(question.questionText)}</span></p></td><td class="${answerCellClass}" colspan="1" rowspan="1"><p class="c6"><span class="c15">${answerValue}</span></p></td></tr>`;
    });

    // Find and replace the table rows for this section
    // Tables don't have tbody - rows are directly under table
    // Match section title and replace table content (skip header row, replace data rows)
    // Handle both "&" and "&amp;" in titles
    const titleVariations = [
      section.title,
      section.title.replace(/&/g, '&amp;'),
      section.title.replace(/&amp;/g, '&'),
    ];

    let replaced = false;
    for (const title of titleVariations) {
      // Pattern: section title paragraph, then table, then header row, then data rows until </table>
      // Tables don't have tbody - rows are directly under table
      // We need to replace all data rows (skip the first <tr> which is the header with "Question" and "Response")
      const titlePattern = new RegExp(
        `(<p class="c6"><span class="[^"]*">${this.escapeRegex(title)}</span>[^<]*</p>.*?<table class="c42">.*?<tr[^>]*>.*?Question.*?<\/tr>\\s*)(.*?)(<\/table>)`,
        'is',
      );

      if (titlePattern.test(htmlContent)) {
        htmlContent = htmlContent.replace(titlePattern, `$1${tableRows}$3`);
        replaced = true;
        break;
      }
    }

    // Fallback: try with placeholder if it exists
    if (!replaced) {
      const placeholderPattern = /<!--\s*SECTION_TABLE_PLACEHOLDER\s*-->/;
      // Find placeholder near the section title
      const sectionTitleEscaped = this.escapeRegex(section.title);
      const placeholderWithTitlePattern = new RegExp(
        `(${sectionTitleEscaped}.*?<!--\\s*SECTION_TABLE_PLACEHOLDER\\s*--><table[^>]*>.*?<tr[^>]*>.*?Question.*?<\\/tr>\\s*)(.*?)(<\\/table>)`,
        'is',
      );

      if (placeholderWithTitlePattern.test(htmlContent)) {
        htmlContent = htmlContent.replace(
          placeholderWithTitlePattern,
          `$1${tableRows}$3`,
        );
        replaced = true;
      }
    }

    // Replace raw score for this section
    const rawScorePattern = new RegExp(
      `(${this.escapeRegex(section.title)}[^<]*Raw\\s*Score:\\s*<span class="[^"]*">)[\\d.]+(</span>)`,
      'i',
    );
    if (rawScorePattern.test(htmlContent)) {
      htmlContent = htmlContent.replace(rawScorePattern, `$1${rawScore}$2`);
    } else {
      // Fallback: simpler pattern
      const simpleRawScorePattern = new RegExp(
        `(${this.escapeRegex(section.title)}[^<]*Raw\\s*Score:\\s*)[\\d.]+`,
        'i',
      );
      if (simpleRawScorePattern.test(htmlContent)) {
        htmlContent = htmlContent.replace(
          simpleRawScorePattern,
          `$1${rawScore}`,
        );
      }
    }

    return htmlContent;
  }

  /**
   * Get CSS class mapping for a section based on its title
   */
  private getSectionClasses(sectionTitle: string): {
    firstRow: {
      rowClass: string;
      questionCellClass: string;
      answerCellClass: string;
    };
    cellClasses: { question: string; answer: string; answerAlternate?: string };
    rowPattern?: string[];
  } | null {
    const titleLower = sectionTitle.toLowerCase();

    // Voice & Contribution
    // Answer cells alternate: c67, c16, c67, c16, etc.
    if (titleLower.includes('voice') && titleLower.includes('contribution')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c104',
          answerCellClass: 'c19 c93',
        },
        cellClasses: { question: 'c51', answer: 'c67', answerAlternate: 'c16' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c10',
          'c84',
          'c10',
          'c23',
          'c10',
        ],
      };
    }

    // Clarity & Expectations
    if (titleLower.includes('clarity') && titleLower.includes('expectation')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c61',
          answerCellClass: 'c19 c71',
        },
        cellClasses: { question: 'c37', answer: 'c72' },
        rowPattern: [
          '',
          'c23',
          'c10',
          'c23',
          'c10',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
        ],
      };
    }

    // Respect & Inclusion
    if (titleLower.includes('respect') && titleLower.includes('inclusion')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c85',
          answerCellClass: 'c19 c76',
        },
        cellClasses: { question: 'c24', answer: 'c38' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
        ],
      };
    }

    // Feedback & Growth
    if (titleLower.includes('feedback') && titleLower.includes('growth')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c74',
          answerCellClass: 'c19 c80',
        },
        cellClasses: { question: 'c50', answer: 'c46' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
        ],
      };
    }

    // Trust & Accountability
    if (titleLower.includes('trust') && titleLower.includes('accountability')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c101',
          answerCellClass: 'c19 c70',
        },
        cellClasses: { question: 'c59', answer: 'c49' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
        ],
      };
    }

    // Adaptability & Support
    if (titleLower.includes('adaptability') && titleLower.includes('support')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c52',
          answerCellClass: 'c19 c65',
        },
        cellClasses: { question: 'c32', answer: 'c14' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
        ],
      };
    }

    // Meaning & Motivation
    if (titleLower.includes('meaning') && titleLower.includes('motivation')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c88',
          answerCellClass: 'c19 c79',
        },
        cellClasses: { question: 'c26', answer: 'c36' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
        ],
      };
    }

    // Problem Solving & Confidence
    if (titleLower.includes('problem') && titleLower.includes('confidence')) {
      return {
        firstRow: {
          rowClass: 'c23',
          questionCellClass: 'c19 c82',
          answerCellClass: 'c19 c58',
        },
        cellClasses: { question: 'c9', answer: 'c39' },
        rowPattern: [
          '',
          'c23',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
          'c23',
          'c10',
        ],
      };
    }

    return null;
  }

  /**
   * Escape special regex characters
   */
  private escapeRegex(text: string): string {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  /**
   * Escape HTML special characters
   */
  private escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }

  /**
   * Replace "Student Name" with actual student name or email
   * Also fixes alignment to center
   */
  private async replaceStudentName(
    htmlContent: string,
    userId: string,
    user?: any,
  ): Promise<string> {
    try {
      // Get student name or email
      let studentName = 'Student Name'; // Default fallback

      // Try to get name from user object first
      if (user && (user.firstName || user.lastName)) {
        const firstName = user.firstName || '';
        const lastName = user.lastName || '';
        studentName = `${firstName} ${lastName}`.trim();
      }

      // If no name in user object, try to fetch from database
      if ((!studentName || studentName === '') && userId) {
        try {
          const dbUser = await this.userRepository.findOne({
            where: { userId },
            select: ['firstName', 'lastName', 'email', 'username'],
          });

          if (dbUser) {
            if (dbUser.firstName || dbUser.lastName) {
              const firstName = dbUser.firstName || '';
              const lastName = dbUser.lastName || '';
              studentName = `${firstName} ${lastName}`.trim();
            }

            // If still no name, use email or username
            if (!studentName || studentName === '') {
              studentName = dbUser.email || dbUser.username || 'Student Name';
            }
          }
        } catch (dbError) {
          this.logger.warn(
            `Could not fetch user from database: ${dbError.message}`,
          );
        }
      }

      // Final fallback: use email or username from user object
      if ((!studentName || studentName === '') && user) {
        studentName = user.email || user.username || 'Student Name';
      }

      this.logger.log(`Replacing student name with: ${studentName}`);

      // Escape the name for HTML
      const escapedName = this.escapeHtml(studentName);

      // Replace the image9.png (blue button with "Student Name") with styled text
      // Find the span containing image9.png and replace the entire structure
      // The image is described as "A purple rectangle with white text"
      // Try both the original path and base64 data URI format
      let image9StartMarker = 'src="images/image9.png"';
      let image9Index = htmlContent.indexOf(image9StartMarker);

      // If not found, try base64 data URI format
      if (image9Index === -1) {
        image9StartMarker = 'src="data:image/png;base64';
        image9Index = htmlContent.indexOf(image9StartMarker);
        // Look for the alt text that identifies this image
        if (image9Index !== -1) {
          // Find the image with the specific alt text
          const altTextIndex = htmlContent.indexOf(
            'alt="A purple rectangle with white text',
            image9Index - 500,
          );
          if (altTextIndex === -1 || altTextIndex > image9Index) {
            // This might not be the right image, try finding by context
            image9Index = -1;
          }
        }
      }

      if (image9Index !== -1) {
        this.logger.log(
          `Found image9.png at index: ${image9Index} with marker: ${image9StartMarker.substring(0, 30)}...`,
        );

        // Find the start of the span containing this image (look backwards from image position)
        const spanStart = htmlContent.lastIndexOf('<span', image9Index);

        // If we found a span, find its closing tag
        if (spanStart !== -1) {
          // Find the matching closing </span> tag
          let spanEnd = htmlContent.indexOf('</span>', image9Index);
          if (spanEnd !== -1) {
            spanEnd += 7; // +7 for '</span>'

            // Verify we have a valid span
            if (spanEnd > spanStart) {
              // Create styled button with blue background and white text, matching the original style
              const styledButton = `<span style="display: inline-block; background-color: #4048c0; color: #ffffff; padding: 16px 32px; border-radius: 12px; font-weight: 700; font-size: 18pt; font-family: 'Aptos', sans-serif; text-align: center; white-space: nowrap; min-width: 200px; box-sizing: border-box;">${escapedName}</span>`;

              // Replace the entire span
              htmlContent =
                htmlContent.substring(0, spanStart) +
                styledButton +
                htmlContent.substring(spanEnd);
              this.logger.log(
                `✅ Replaced image9.png button with styled text: "${studentName}". Span start: ${spanStart}, Span end: ${spanEnd}`,
              );
            } else {
              this.logger.warn(
                `Invalid span boundaries: start ${spanStart}, end ${spanEnd}`,
              );
            }
          } else {
            this.logger.warn(
              `Could not find closing </span> tag for image9.png`,
            );
          }
        } else {
          this.logger.warn(`Could not find opening <span> tag for image9.png`);
        }
      } else {
        this.logger.warn(
          `Could not find image9.png in HTML template. Student name to use: "${studentName}"`,
        );
      }

      // Also try to replace any remaining "Student Name" text that might be in button-like elements
      // This is a fallback in case the image replacement didn't work or there's text-based "Student Name"
      const studentNameTextPattern = /Student\s+Name/gi;
      const matches = htmlContent.match(studentNameTextPattern);
      if (matches && matches.length > 0) {
        this.logger.log(
          `Found ${matches.length} additional "Student Name" text occurrences to replace with: "${studentName}"`,
        );
        htmlContent = htmlContent.replace(studentNameTextPattern, escapedName);
      }

      // Also replace "Student Name" text in the header and remove the extra non-breaking spaces
      // The template has: "Assessment Report for Student\n                    Name&nbsp;&nbsp;&nbsp;..."
      // We want: "Assessment Report for [Name]"
      const pattern1 = /(Assessment Report for )Student\s+Name(&nbsp;)+/gi;
      htmlContent = htmlContent.replace(pattern1, `$1${escapedName} `);

      // Also handle case where it's just "Student Name" with spaces (in case pattern1 doesn't match)
      const pattern2 = /Student\s+Name(&nbsp;)+/gi;
      htmlContent = htmlContent.replace(pattern2, `${escapedName} `);

      // Fix alignment - ensure the paragraph with class c91 is centered
      // Check if paragraph already has style attribute
      if (htmlContent.includes('<p class="c91">')) {
        // Add or update text-align: center
        if (htmlContent.includes('<p class="c91" style=')) {
          // Update existing style to include text-align: center
          htmlContent = htmlContent.replace(
            /<p class="c91" style="([^"]*)">/gi,
            (match, existingStyle) => {
              if (existingStyle.includes('text-align')) {
                return match.replace(
                  /text-align:\s*[^;]+;?/gi,
                  'text-align: center;',
                );
              } else {
                return `<p class="c91" style="${existingStyle} text-align: center;">`;
              }
            },
          );
        } else {
          // Add style attribute with text-align: center
          htmlContent = htmlContent.replace(
            '<p class="c91">',
            '<p class="c91" style="text-align: center;">',
          );
        }
      }

      this.logger.log(`Student name replaced successfully: ${studentName}`);
      return htmlContent;
    } catch (error: any) {
      this.logger.error(
        `Error replacing student name: ${error?.message || 'Unknown error'}`,
      );
      this.logger.error(`Error stack: ${error?.stack || 'No stack trace'}`);
      // Return original HTML if replacement fails
      return htmlContent;
    }
  }

  /**
   * Embed images as base64 data URIs in HTML
   * Replaces all src="images/imageX.png" with data URIs
   */
  private async embedImagesAsBase64(htmlContent: string): Promise<string> {
    try {
      const imagesDir = join(process.cwd(), 'src', 'assets', 'images');
      this.logger.log(`Reading images from: ${imagesDir}`);

      // Find all image references in the HTML
      const imagePattern = /src="images\/(image\d+\.png)"/gi;
      const imageMatches = [...htmlContent.matchAll(imagePattern)];

      if (imageMatches.length === 0) {
        this.logger.warn('No image references found in HTML');
        return htmlContent;
      }

      this.logger.log(`Found ${imageMatches.length} image references`);

      // Get unique image filenames
      const uniqueImages = new Set<string>();
      imageMatches.forEach((match) => {
        if (match[1]) {
          uniqueImages.add(match[1]);
        }
      });

      this.logger.log(
        `Unique images to load: ${Array.from(uniqueImages).join(', ')}`,
      );

      // Load all images as base64
      const imageBase64Map: Record<string, string> = {};

      for (const imageName of uniqueImages) {
        try {
          const imagePath = join(imagesDir, imageName);
          this.logger.log(`Loading image: ${imagePath}`);

          const imageBuffer = await readFile(imagePath);
          const base64 = imageBuffer.toString('base64');
          imageBase64Map[imageName] = `data:image/png;base64,${base64}`;

          this.logger.log(
            `Successfully loaded ${imageName} (${imageBuffer.length} bytes)`,
          );
        } catch (error) {
          this.logger.error(
            `Failed to load image ${imageName}: ${error.message}`,
          );
          this.logger.error(`Error stack: ${error.stack}`);
          // Continue with other images even if one fails
        }
      }

      // Replace all image src attributes with data URIs
      let updatedHtml = htmlContent;
      for (const [imageName, dataUri] of Object.entries(imageBase64Map)) {
        const pattern = new RegExp(
          `src="images/${imageName.replace('.', '\\.')}"`,
          'gi',
        );
        updatedHtml = updatedHtml.replace(pattern, `src="${dataUri}"`);
        this.logger.log(`Replaced ${imageName} with data URI`);
      }

      // Verify replacements
      const remainingImages = updatedHtml.match(
        /src="images\/image\d+\.png"/gi,
      );
      if (remainingImages && remainingImages.length > 0) {
        this.logger.warn(
          `Some images were not replaced: ${remainingImages.join(', ')}`,
        );
      } else {
        this.logger.log('All images successfully replaced with data URIs');
      }

      return updatedHtml;
    } catch (error) {
      this.logger.error(`Error embedding images: ${error.message}`);
      this.logger.error(`Error stack: ${error.stack}`);
      // Return original HTML if image embedding fails
      return htmlContent;
    }
  }

  /**
   * Map PDF section names to API domain names
   * PDF section name → API domain name
   */
  private mapPdfSectionToApiDomain(pdfSectionName: string): string {
    const mapping: Record<string, string> = {
      'Voice & Contribution': 'Voice & Contribution',
      'Clarity & Expectations': 'Clarity & Expectations',
      'Respect & Inclusion': 'Support & Belonging',
      'Feedback & Growth': 'Growth Mindset & Learning',
      'Trust & Accountability': 'Trust & Accountability',
      'Adaptability & Support': 'Adaptability & Support',
      'Meaning & Motivation': 'Emotional Regulation',
      'Problem Solving & Confidence': 'Problem-Solving & Initiative',
    };

    return mapping[pdfSectionName] || pdfSectionName;
  }

  /**
   * Generate section 6 HTML with scores data
   * Section 6: Impact of Your Results
   */
  private generateSection6(
    htmlContent: string,
    scoresData: {
      domainScores: Record<
        string,
        {
          rawScore: number;
          percentage: number;
          classification: 'Low' | 'Developing' | 'Strong';
          definition: string;
          your_result?: string;
          how_others_may_see_you?: string;
          quick_tip?: string;
        }
      >;
      overallResilienceIndex: number;
    },
  ): string {
    // Define the order and PDF section names for section 6
    const section6Order = [
      { pdfName: 'Voice & Contribution', number: 1, cssClass: 'c64' },
      { pdfName: 'Clarity & Expectations', number: 2, cssClass: 'c43' },
      { pdfName: 'Respect & Inclusion', number: 3, cssClass: 'c53' },
      { pdfName: 'Feedback & Growth', number: 4, cssClass: 'c34' },
      { pdfName: 'Trust & Accountability', number: 5, cssClass: 'c12' },
      { pdfName: 'Adaptability & Support', number: 6, cssClass: 'c20' },
      { pdfName: 'Meaning & Motivation', number: 7, cssClass: 'c47' },
      { pdfName: 'Problem Solving & Confidence', number: 8, cssClass: 'c60' },
    ];

    // Generate HTML for each subsection
    let section6Content = '';

    section6Order.forEach((section, index) => {
      const apiDomainName = this.mapPdfSectionToApiDomain(section.pdfName);
      const domainScore = scoresData.domainScores[apiDomainName];

      if (!domainScore) {
        this.logger.error(
          `No score data found for domain: ${apiDomainName} (PDF section: ${section.pdfName})`,
        );
        this.logger.error(
          `Available domains: ${Object.keys(scoresData.domainScores).join(', ')}`,
        );
        this.logger.error(
          `Domain mapping: ${section.pdfName} → ${apiDomainName}`,
        );
        throw new Error(
          `Missing score data for domain: ${apiDomainName} (PDF section: ${section.pdfName})`,
        );
      }

      this.logger.log(
        `Mapping ${section.pdfName} → ${apiDomainName}: ${domainScore.percentage}% (Raw: ${domainScore.rawScore}, Classification: ${domainScore.classification})`,
      );

      const percentage = Math.round(domainScore.percentage);
      const rawScore = domainScore.rawScore.toFixed(1);
      const definition = this.escapeHtml(domainScore.definition || '');
      const yourResult = this.escapeHtml(domainScore.your_result || '');
      const howOthersSeeYou = this.escapeHtml(
        domainScore.how_others_may_see_you || '',
      );
      const quickTip = this.escapeHtml(domainScore.quick_tip || '');

      // Generate HTML for this subsection
      // Pattern matches the structure in the template
      let subsectionHtml = '';

      if (index === 0) {
        // First subsection (Voice & Contribution) - has image after content
        subsectionHtml = `<p class="c6 c66"><span class="c17 ${section.cssClass}">&nbsp;${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span></p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6">
            <span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 49.33px;
                    height: 49.33px;
                "
                ><img
                    alt="A white line on a blue circle with a check mark in it

AI-generated content may be incorrect."
                    src="images/image1.png"
                    style="
                        width: 49.33px;
                        height: 49.33px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>`;
      } else if (index === 2) {
        // Third subsection (Respect & Inclusion) - has image after it
        subsectionHtml = `
        <p class="c6">
            <span class="c3 c18">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</span
            ><span class="c17 ${section.cssClass}">${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6">
            <span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 56.13px;
                    height: 56.13px;
                "
                ><img
                    alt="A blue circle with white line and arrow pointing up

AI-generated content may be incorrect."
                    src="images/image7.png"
                    style="
                        width: 56.13px;
                        height: 56.13px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>`;
      } else if (index === 3) {
        // Fourth subsection (Feedback & Growth) - no image after
        subsectionHtml = `
        <p class="c6">
            <span class="c3 c18">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</span
            ><span class="c17 ${section.cssClass}">${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6 c21"><span class="c1"></span></p>`;
      } else if (index === 4) {
        // Fifth subsection (Trust & Accountability) - has image in title
        subsectionHtml = `
        <p class="c6">
            <span class="c3 c18">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</span
            ><span class="c17 ${section.cssClass}">${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span
            ><span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 56.14px;
                    height: 56.14px;
                "
                ><img
                    alt="A logo of handshake in a purple circle

AI-generated content may be incorrect."
                    src="images/image13.png"
                    style="
                        width: 56.14px;
                        height: 56.14px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6">
            <span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 59.3px;
                    height: 59.3px;
                "
                ><img
                    alt="A purple circle with a puzzle piece and a puzzle piece missing

AI-generated content may be incorrect."
                    src="images/image11.png"
                    style="
                        width: 59.3px;
                        height: 59.3px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>`;
      } else if (index === 5) {
        // Sixth subsection (Adaptability & Support) - has image after
        subsectionHtml = `
        <p class="c6">
            <span class="c3 c18">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</span
            ><span class="c17 ${section.cssClass}">&nbsp;${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6">
            <span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 64.85px;
                    height: 64.85px;
                "
                ><img
                    alt="A person with arms up and a star above their head

AI-generated content may be incorrect."
                    src="images/image5.png"
                    style="
                        width: 64.85px;
                        height: 64.85px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>`;
      } else if (index === 6) {
        // Seventh subsection (Meaning & Motivation) - has image after
        subsectionHtml = `
        <p class="c6">
            <span class="c17 ${section.cssClass}"
                >&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; ${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%
            </span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6">
            <span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 64.8px;
                    height: 64.8px;
                "
                ><img
                    alt="A white light bulb with a check mark and a tick mark on it

AI-generated content may be incorrect."
                    src="images/image4.png"
                    style="
                        width: 64.8px;
                        height: 64.8px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>`;
      } else if (index === 1) {
        // Second subsection (Clarity & Expectations) - has image after
        subsectionHtml = `
        <p class="c6">
            <span class="c3 c18">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp;</span
            ><span class="c17 ${section.cssClass}">${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>
        <p class="c6">
            <span
                style="
                    overflow: hidden;
                    display: inline-block;
                    margin: 0px 0px;
                    border: 0px solid #000000;
                    transform: rotate(0rad) translateZ(0px);
                    -webkit-transform: rotate(0rad) translateZ(0px);
                    width: 49.33px;
                    height: 49.33px;
                "
                ><img
                    alt="A blue circle with white outline of people in hands

AI-generated content may be incorrect."
                    src="images/image10.png"
                    style="
                        width: 49.33px;
                        height: 49.33px;
                        margin-left: 0px;
                        margin-top: 0px;
                        transform: rotate(0rad) translateZ(0px);
                        -webkit-transform: rotate(0rad) translateZ(0px);
                    "
                    title=""
            /></span>
        </p>`;
      } else {
        // Eighth subsection (Problem Solving & Confidence) - no image
        subsectionHtml = `
        <p class="c6">
            <span class="c3 c18">&nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; &nbsp; </span
            ><span class="c17 ${section.cssClass}">${section.number}. ${section.pdfName.replace(/&/g, '&amp;')} &mdash; ${percentage}%</span>
        </p>
        <p class="c31"><span class="c3 c18">Raw Score: </span><span class="c3">${rawScore}</span></p>
        <p class="c6">
            <span class="c3 c18">Definition:</span
            ><span class="c3">&nbsp;${definition}<br /></span
            ><span class="c3 c18">Your Result:</span
            ><span class="c3">&nbsp;${yourResult}<br /></span
            ><span class="c3 c18">How Others May See You:</span
            ><span class="c3">&nbsp;${howOthersSeeYou}<br /></span
            ><span class="c3 c18">Quick Tip:</span
            ><span class="c1">&nbsp;${quickTip}</span>
        </p>`;
      }

      section6Content += subsectionHtml;
    });

    // Replace section 6 content
    // Find the section 6 header (with image) and replace everything until "Section 6: Your Responses"

    // Find the section 6 header - it includes the image
    const section6HeaderStart = htmlContent.indexOf('<p class="c6">');
    const section6HeaderText = 'Section 6: Impact of Your Results';
    let headerStartIndex = -1;

    // Search for the header starting from a reasonable position
    for (let i = 0; i < htmlContent.length - section6HeaderText.length; i++) {
      if (
        htmlContent.substring(i, i + section6HeaderText.length) ===
        section6HeaderText
      ) {
        // Found the text, now find the start of the paragraph
        let paraStart = i;
        while (
          paraStart > 0 &&
          htmlContent.substring(paraStart - 1, paraStart + 3) !== '<p '
        ) {
          paraStart--;
        }
        if (htmlContent.substring(paraStart, paraStart + 3) === '<p ') {
          // Find the end of this paragraph (including the image)
          let paraEnd = htmlContent.indexOf('</p>', i);
          if (paraEnd > 0) {
            paraEnd += 5; // Include </p>
            headerStartIndex = paraEnd;
            break;
          }
        }
      }
    }

    // Find the end marker
    const endMarkerText =
      '<p class="c6"><span class="c7">Section 6: Your Responses</span>';
    const endIndex = htmlContent.indexOf(endMarkerText);

    if (headerStartIndex > 0 && endIndex > headerStartIndex) {
      // Replace everything between header and end marker
      const originalLength = endIndex - headerStartIndex;
      htmlContent =
        htmlContent.substring(0, headerStartIndex) +
        section6Content +
        htmlContent.substring(endIndex);
      this.logger.log(
        `Successfully replaced section 6 content (${originalLength} chars replaced with ${section6Content.length} chars)`,
      );
      this.logger.log(
        `Section 6 content preview (first 200 chars): ${section6Content.substring(0, 200)}...`,
      );
    } else {
      // Try regex pattern as fallback
      this.logger.warn(
        `String-based replacement failed. Header index: ${headerStartIndex}, End index: ${endIndex}`,
      );
      this.logger.warn('Attempting regex-based replacement...');

      const fallbackPattern =
        /(<p class="c6">\s*<span class="c7">Section 6: Impact of Your Results<\/span[^>]*>.*?<\/span>\s*<\/p>)(.*?)(<p class="c6"><span class="c7">Section 6: Your Responses<\/span>)/is;
      const match = htmlContent.match(fallbackPattern);

      if (match) {
        htmlContent = htmlContent.replace(
          fallbackPattern,
          `$1${section6Content}$3`,
        );
        this.logger.log(
          'Successfully replaced section 6 content using regex pattern',
        );
      } else {
        // Log detailed error information
        this.logger.error('Could not find section 6 pattern in HTML template');
        this.logger.error(
          `Header start index: ${headerStartIndex}, End index: ${endIndex}`,
        );
        this.logger.error(`HTML length: ${htmlContent.length}`);
        this.logger.error(
          `Section 6 header text found at index: ${htmlContent.indexOf('Section 6: Impact of Your Results')}`,
        );
        this.logger.error(
          `Section 6 end text found at index: ${htmlContent.indexOf('Section 6: Your Responses')}`,
        );
        this.logger.error(
          `Generated section 6 content length: ${section6Content.length}`,
        );
        this.logger.error(
          `Section 6 content preview: ${section6Content.substring(0, 500)}`,
        );

        // Try to find what's actually in the HTML around those positions
        if (htmlContent.indexOf('Section 6: Impact of Your Results') > 0) {
          const headerPos = htmlContent.indexOf(
            'Section 6: Impact of Your Results',
          );
          this.logger.error(
            `HTML around header (200 chars before, 500 chars after): ${htmlContent.substring(Math.max(0, headerPos - 200), headerPos + 500)}`,
          );
        }
        if (htmlContent.indexOf('Section 6: Your Responses') > 0) {
          const endPos = htmlContent.indexOf('Section 6: Your Responses');
          this.logger.error(
            `HTML around end marker (500 chars before, 200 chars after): ${htmlContent.substring(Math.max(0, endPos - 500), endPos + 200)}`,
          );
        }

        throw new Error(
          'Failed to replace section 6 content in HTML template. Check logs for details.',
        );
      }
    }

    return htmlContent;
  }
}
