import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RQResilienceAssessment } from '../entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from '../entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from '../entities/rq-assessment-question.entity';
import { RQAssessmentResponse } from '../entities/rq-assessment-response.entity';
import { RQAssessmentAnswer } from '../entities/rq-assessment-answer.entity';
import { CreateAssessmentDto } from '../dto/create-assessment.dto';
import { UpdateAssessmentDto } from '../dto/update-assessment.dto';
import { CreateSectionDto } from '../dto/create-section.dto';
import { UpdateSectionDto } from '../dto/update-section.dto';
import { ReorderSectionsDto } from '../dto/reorder-sections.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { UpdateQuestionDto } from '../dto/update-question.dto';
import { ReorderQuestionsDto } from '../dto/reorder-questions.dto';
import { SubmitAnswerDto } from '../dto/submit-answer.dto';
import { RQAssessmentStatus } from '../enums/assessment-status.enum';
import { RQResponseStatus } from '../enums/response-status.enum';
import { RQQuestionType } from '../enums/question-type.enum';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { RatingAnswerDto } from '../dto/rating-answer.dto';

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
  ) {}

  // ==================== Assessment CRUD ====================

  async createAssessment(
    createAssessmentDto: CreateAssessmentDto,
    createdByUserId: string,
    user?: any,
  ): Promise<RQResilienceAssessment> {
    try {
      // Get organization ID from user if they're an organization admin
      let organizationId: string | null = null;
      if (user && !TenantFilterUtils.isSuperadmin(user)) {
        const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);
        if (organizationIds.length > 0) {
          organizationId = organizationIds[0];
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
      this.logger.error(`Failed to create assessment: ${error.message}`, error.stack);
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
      const { page = 1, limit = 10, search, status, courseId } = params;

      const queryBuilder = this.assessmentRepository
        .createQueryBuilder('assessment')
        .leftJoinAndSelect('assessment.course', 'course')
        .leftJoinAndSelect('assessment.sections', 'sections')
        .leftJoinAndSelect('sections.questions', 'questions');

      // Apply organization-based tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          queryBuilder,
          user,
          'assessment.organizationId',
        );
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

      const [items, total] = await queryBuilder
        .orderBy('assessment.createdAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      return { items, total };
    } catch (error) {
      this.logger.error(`Failed to fetch assessments: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch assessments');
    }
  }

  async findAssessmentById(assessmentId: string, user?: any): Promise<RQResilienceAssessment> {
    try {
      const queryBuilder = this.assessmentRepository
        .createQueryBuilder('assessment')
        .leftJoinAndSelect('assessment.course', 'course')
        .leftJoinAndSelect('assessment.sections', 'sections')
        .leftJoinAndSelect('sections.questions', 'questions')
        .where('assessment.assessmentId = :assessmentId', { assessmentId });

      // Apply tenant filtering
      if (user) {
        TenantFilterUtils.getOrganizationQueryBuilderConditions(
          queryBuilder,
          user,
          'assessment.organizationId',
        );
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
      this.logger.error(`Failed to fetch assessment: ${error.message}`, error.stack);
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

      // Don't allow updating published assessments
      if (assessment.status === RQAssessmentStatus.PUBLISHED) {
        throw new BadRequestException('Cannot update a published assessment');
      }

      Object.assign(assessment, updateAssessmentDto);
      return await this.assessmentRepository.save(assessment);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Failed to update assessment: ${error.message}`, error.stack);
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
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Failed to delete assessment: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to delete assessment');
    }
  }

  async publishAssessment(assessmentId: string, user?: any): Promise<RQResilienceAssessment> {
    try {
      const assessment = await this.findAssessmentById(assessmentId, user);

      // Validate before publishing
      await this.validateAssessmentForPublishing(assessment);

      assessment.status = RQAssessmentStatus.PUBLISHED;
      assessment.publishedAt = new Date();

      return await this.assessmentRepository.save(assessment);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Failed to publish assessment: ${error.message}`, error.stack);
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
      throw new BadRequestException('Assessment must have at least one section');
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

  private validateRatingQuestionSettings(settings: any): void {
    if (!settings) {
      throw new BadRequestException('Rating question requires settings');
    }

    const { min, max, step } = settings;

    if (typeof min !== 'number' || typeof max !== 'number') {
      throw new BadRequestException('Rating settings must include min and max values');
    }

    if (min >= max) {
      throw new BadRequestException('Rating min value must be less than max value');
    }

    if (step && (typeof step !== 'number' || step <= 0)) {
      throw new BadRequestException('Rating step must be a positive number');
    }

    if (max - min > 100) {
      throw new BadRequestException('Rating scale range cannot exceed 100 points');
    }
  }

  private validateRatingAnswer(answerValue: any, question: RQAssessmentQuestion): void {
    if (question.questionType !== RQQuestionType.RATING) {
      return;
    }

    if (!answerValue || typeof answerValue !== 'object') {
      throw new BadRequestException('Rating answer must be an object with a value property');
    }

    const { value, comment } = answerValue;

    if (typeof value !== 'number') {
      throw new BadRequestException('Rating value must be a number');
    }

    const settings = question.settings || { min: 0, max: 10 };
    const { min = 0, max = 10, allowDecimals = false } = settings;

    if (value < min || value > max) {
      throw new BadRequestException(`Rating value must be between ${min} and ${max}`);
    }

    if (!allowDecimals && !Number.isInteger(value)) {
      throw new BadRequestException('Rating value must be an integer');
    }

    if (comment && typeof comment !== 'string') {
      throw new BadRequestException('Rating comment must be a string');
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
      this.logger.error(`Failed to create section: ${error.message}`, error.stack);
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
      this.logger.error(`Failed to update section: ${error.message}`, error.stack);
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
      this.logger.error(`Failed to delete section: ${error.message}`, error.stack);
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

      // Validate rating question settings if applicable
      if (createQuestionDto.questionType === RQQuestionType.RATING) {
        this.validateRatingQuestionSettings(createQuestionDto.settings);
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
      this.logger.error(`Failed to create question: ${error.message}`, error.stack);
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
      this.logger.error(`Failed to update question: ${error.message}`, error.stack);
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
      this.logger.error(`Failed to delete question: ${error.message}`, error.stack);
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
      this.logger.error(`Failed to reorder questions: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to reorder questions');
    }
  }

  // ==================== Learner Response Operations ====================

  async startAssessment(assessmentId: string, userId: string): Promise<RQAssessmentResponse> {
    try {
      const assessment = await this.findAssessmentById(assessmentId);

      if (assessment.status !== RQAssessmentStatus.PUBLISHED) {
        throw new BadRequestException('Assessment is not published');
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
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Failed to start assessment: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to start assessment');
    }
  }

  async saveAnswers(
    responseId: string,
    answers: SubmitAnswerDto[],
    userId: string,
  ): Promise<RQAssessmentAnswer[]> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment already submitted');
      }

      const savedAnswers: RQAssessmentAnswer[] = [];

      for (const answerDto of answers) {
        // Get the question to validate the answer
        const question = await this.questionRepository.findOne({
          where: { questionId: answerDto.questionId },
        });

        if (!question) {
          throw new NotFoundException(`Question with ID ${answerDto.questionId} not found`);
        }

        // Validate rating answer if applicable
        this.validateRatingAnswer(answerDto.answerValue, question);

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

      return savedAnswers;
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Failed to save answers: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to save answers');
    }
  }

  async submitAssessment(responseId: string, userId: string): Promise<RQAssessmentResponse> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: ['assessment', 'assessment.sections', 'assessment.sections.questions'],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment already submitted');
      }

      // Get all answers for this response
      const answers = await this.answerRepository.find({
        where: { responseId },
      });

      // Validate all required questions are answered
      for (const section of response.assessment.sections) {
        for (const question of section.questions) {
          if (question.isRequired) {
            const hasAnswer = answers.some((a) => a.questionId === question.questionId);
            if (!hasAnswer) {
              throw new BadRequestException(
                `Required question "${question.questionText}" is not answered`,
              );
            }
          }
        }
      }

      response.status = RQResponseStatus.COMPLETED;
      response.submittedAt = new Date();

      return await this.responseRepository.save(response);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(`Failed to submit assessment: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to submit assessment');
    }
  }

  async getResponse(responseId: string, userId: string): Promise<RQAssessmentResponse> {
    try {
      const response = await this.responseRepository.findOne({
        where: { responseId, userId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
          'answers',
          'answers.question',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      return response;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(`Failed to fetch response: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch response');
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
            assessmentId 
          },
        });

        if (!section) {
          throw new NotFoundException(`Section with ID ${sectionOrder.sectionId} not found`);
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
      this.logger.error(`Failed to reorder sections: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to reorder sections');
    }
  }
}

