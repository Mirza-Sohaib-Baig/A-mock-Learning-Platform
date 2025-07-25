import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Exam, ExamStatus, ExamType } from '../entities/exam.entity';
import { ExamQuestion, QuestionType, DifficultyLevel } from '../entities/exam-question.entity';
import { ExamRubric } from '../entities/exam-rubric.entity';
import { CreateExamDto } from '../dto/create-exam.dto';
import { UpdateExamDto } from '../dto/update-exam.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { CreateRubricDto } from '../dto/create-rubric.dto';
import { PublishExamDto } from '../dto/publish-exam.dto';

@Injectable()
export class ExamsService {
  private readonly logger = new Logger(ExamsService.name);

  constructor(
    @InjectRepository(Exam)
    private readonly examRepository: Repository<Exam>,
    @InjectRepository(ExamQuestion)
    private readonly questionRepository: Repository<ExamQuestion>,
    @InjectRepository(ExamRubric)
    private readonly rubricRepository: Repository<ExamRubric>,
  ) {}

  // Exam CRUD Operations
  async create(createExamDto: CreateExamDto, instructorId: string): Promise<Exam> {
    try {
      // Check if exam title already exists
      const existingExam = await this.examRepository.findOne({
        where: { title: createExamDto.title },
      });

      if (existingExam) {
        throw new ConflictException('Exam with this title already exists');
      }

      // Validate exam type specific requirements
      this.validateExamTypeRequirements(createExamDto);

      const exam = this.examRepository.create({
        ...createExamDto,
        instructorId,
        examDate: new Date(createExamDto.examDate),
      });

      return await this.examRepository.save(exam);
    } catch (error) {
      this.logger.error(`Failed to create exam: ${error.message}`, error.stack);
      if (error instanceof ConflictException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create exam');
    }
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    status?: ExamStatus;
    examType?: ExamType;
    courseId?: string;
    instructorId?: string;
  }): Promise<{ items: Exam[]; total: number }> {
    try {
      const { page = 1, limit = 10, search = '', status, examType, courseId, instructorId } = params;
      const skip = (page - 1) * limit;

      const queryBuilder = this.examRepository
        .createQueryBuilder('exam');

      if (search) {
        queryBuilder.where(
          'exam.title ILIKE :search OR exam.description ILIKE :search',
          { search: `%${search}%` }
        );
      }

      if (status) {
        queryBuilder.andWhere('exam.status = :status', { status });
      }

      if (examType) {
        queryBuilder.andWhere('exam.examType = :examType', { examType });
      }

      if (courseId) {
        queryBuilder.andWhere('exam.courseId = :courseId', { courseId });
      }

      if (instructorId) {
        queryBuilder.andWhere('exam.instructorId = :instructorId', { instructorId });
      }

      const [items, total] = await queryBuilder
        .skip(skip)
        .take(limit)
        .orderBy('exam.createdAt', 'DESC')
        .getManyAndCount();

      return { items, total };
    } catch (error) {
      this.logger.error(`Failed to fetch exams: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch exams');
    }
  }

  async findOne(examId: string): Promise<Exam> {
    try {
      const exam = await this.examRepository.findOne({
        where: { examId },
        relations: ['questions', 'rubrics'],
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      return exam;
    } catch (error) {
      this.logger.error(`Failed to fetch exam: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to fetch exam');
    }
  }

  async update(examId: string, updateExamDto: UpdateExamDto): Promise<Exam> {
    try {
      const exam = await this.findOne(examId);

      // Check if exam is published and prevent updates
      if (exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot update a published exam');
      }

      // Check for title conflict if title is being updated
      if (updateExamDto.title && updateExamDto.title !== exam.title) {
        const existingExam = await this.examRepository.findOne({
          where: { title: updateExamDto.title },
        });

        if (existingExam) {
          throw new ConflictException('Exam with this title already exists');
        }
      }

      // Validate exam type specific requirements if exam type is being updated
      if (updateExamDto.examType) {
        this.validateExamTypeRequirements({ ...exam, ...updateExamDto });
      }

      Object.assign(exam, updateExamDto);
      
      if (updateExamDto.examDate) {
        exam.examDate = new Date(updateExamDto.examDate);
      }

      return await this.examRepository.save(exam);
    } catch (error) {
      this.logger.error(`Failed to update exam: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException || error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update exam');
    }
  }

  async remove(examId: string): Promise<void> {
    try {
      const exam = await this.findOne(examId);

      // For now, allow deletion of any exam since we're not tracking student attempts
      await this.examRepository.remove(exam);
    } catch (error) {
      this.logger.error(`Failed to delete exam: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete exam');
    }
  }

  // Question Management
  async addQuestion(examId: string, createQuestionDto: CreateQuestionDto): Promise<ExamQuestion> {
    try {
      const exam = await this.findOne(examId);

      if (exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot add questions to a published exam');
      }

      // Validate question based on exam type
      this.validateQuestionForExamType(exam.examType, createQuestionDto);

      const question = this.questionRepository.create({
        ...createQuestionDto,
        examId,
        // Set default difficulty level for Proctored and Practice Assignment exams
        difficultyLevel: createQuestionDto.difficultyLevel || DifficultyLevel.MEDIUM,
      });

      return await this.questionRepository.save(question);
    } catch (error) {
      this.logger.error(`Failed to add question: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to add question');
    }
  }

  async updateQuestion(questionId: string, updateQuestionDto: Partial<CreateQuestionDto>): Promise<ExamQuestion> {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['exam'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${questionId} not found`);
      }

      if (question.exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot update questions in a published exam');
      }

      // Validate question based on exam type if question type is being updated
      if (updateQuestionDto.questionType) {
        this.validateQuestionForExamType(question.exam.examType, { ...question, ...updateQuestionDto });
      }

      Object.assign(question, updateQuestionDto);
      return await this.questionRepository.save(question);
    } catch (error) {
      this.logger.error(`Failed to update question: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update question');
    }
  }

  async removeQuestion(questionId: string): Promise<void> {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['exam'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${questionId} not found`);
      }

      if (question.exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot remove questions from a published exam');
      }

      await this.questionRepository.remove(question);
    } catch (error) {
      this.logger.error(`Failed to remove question: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to remove question');
    }
  }

  // Rubric Management (Only for Practicum exams)
  async addRubric(examId: string, createRubricDto: CreateRubricDto): Promise<ExamRubric> {
    try {
      const exam = await this.findOne(examId);

      // Only allow rubrics for Practicum exams
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('Rubrics are only allowed for Practicum exams');
      }

      if (exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot add rubrics to a published exam');
      }

      const rubric = this.rubricRepository.create({
        ...createRubricDto,
        examId,
      });

      return await this.rubricRepository.save(rubric);
    } catch (error) {
      this.logger.error(`Failed to add rubric: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to add rubric');
    }
  }

  async updateRubric(rubricId: string, updateRubricDto: Partial<CreateRubricDto>): Promise<ExamRubric> {
    try {
      const rubric = await this.rubricRepository.findOne({
        where: { rubricId },
        relations: ['exam'],
      });

      if (!rubric) {
        throw new NotFoundException(`Rubric with ID ${rubricId} not found`);
      }

      if (rubric.exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('Rubrics are only allowed for Practicum exams');
      }

      if (rubric.exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot update rubrics in a published exam');
      }

      Object.assign(rubric, updateRubricDto);
      return await this.rubricRepository.save(rubric);
    } catch (error) {
      this.logger.error(`Failed to update rubric: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update rubric');
    }
  }

  async removeRubric(rubricId: string): Promise<void> {
    try {
      const rubric = await this.rubricRepository.findOne({
        where: { rubricId },
        relations: ['exam'],
      });

      if (!rubric) {
        throw new NotFoundException(`Rubric with ID ${rubricId} not found`);
      }

      if (rubric.exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('Rubrics are only allowed for Practicum exams');
      }

      if (rubric.exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot remove rubrics from a published exam');
      }

      await this.rubricRepository.remove(rubric);
    } catch (error) {
      this.logger.error(`Failed to remove rubric: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to remove rubric');
    }
  }

  // Publishing and Scheduling
  async publishExam(examId: string, publishExamDto: PublishExamDto): Promise<Exam> {
    try {
      const exam = await this.findOne(examId);

      // Validate exam has questions
      const questionCount = await this.questionRepository.count({
        where: { examId },
      });

      if (questionCount === 0) {
        throw new BadRequestException('Cannot publish exam without questions');
      }

      // Validate exam type specific requirements for publishing
      this.validateExamForPublishing(exam);

      // Update exam status
      exam.status = publishExamDto.status;
      exam.isActive = publishExamDto.isActive ?? true;

      if (publishExamDto.status === ExamStatus.PUBLISHED) {
        exam.publishedAt = new Date();
      } else if (publishExamDto.status === ExamStatus.SCHEDULED && publishExamDto.scheduledFor) {
        exam.scheduledFor = new Date(publishExamDto.scheduledFor);
      }

      return await this.examRepository.save(exam);
    } catch (error) {
      this.logger.error(`Failed to publish exam: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to publish exam');
    }
  }

  // Helper methods for validation
  private validateExamTypeRequirements(examData: any): void {
    // Add any exam type specific validation here
    // For now, all exam types have the same basic requirements
  }

  private validateQuestionForExamType(examType: ExamType, questionData: any): void {
    // For Proctored and Practice Assignment exams, ensure difficulty level is set
    if ((examType === ExamType.PROCTORED || examType === ExamType.PRACTICE_ASSIGNMENT) && 
        !questionData.difficultyLevel) {
      throw new BadRequestException('Difficulty level is required for Proctored and Practice Assignment exams');
    }

    // Validate question types based on exam type
    if (examType === ExamType.PROCTORED || examType === ExamType.PRACTICE_ASSIGNMENT) {
      // Proctored and Practice Assignment exams typically use MCQ, True/False, etc.
      const allowedTypes = [
        QuestionType.MULTIPLE_CHOICE,
        QuestionType.TRUE_FALSE,
        QuestionType.SHORT_ANSWER,
        QuestionType.FILL_IN_THE_BLANK,
        QuestionType.NUMERICAL,
      ];
      
      if (!allowedTypes.includes(questionData.questionType)) {
        throw new BadRequestException(`Question type ${questionData.questionType} is not allowed for ${examType} exams`);
      }
    }
  }

  private validateExamForPublishing(exam: Exam): void {
    // For Practicum exams, ensure they have rubrics
    if (exam.examType === ExamType.PRACTICUM) {
      const rubricCount = exam.rubrics?.length || 0;
      if (rubricCount === 0) {
        throw new BadRequestException('Practicum exams must have at least one rubric before publishing');
      }
    }

    // For Proctored and Practice Assignment exams, ensure questions have difficulty levels
    if (exam.examType === ExamType.PROCTORED || exam.examType === ExamType.PRACTICE_ASSIGNMENT) {
      const questionsWithoutDifficulty = exam.questions?.filter(q => !q.difficultyLevel) || [];
      if (questionsWithoutDifficulty.length > 0) {
        throw new BadRequestException('All questions must have difficulty levels for Proctored and Practice Assignment exams');
      }
    }
  }
} 