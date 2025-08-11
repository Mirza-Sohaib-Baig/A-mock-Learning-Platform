import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Exam, ExamStatus, ExamType } from '../entities/exam.entity';
import { ExamQuestion } from '../entities/exam-question.entity';
import { ExamRubric } from '../entities/exam-rubric.entity';
import { CreateExamDto } from '../dto/create-exam.dto';
import { UpdateExamDto } from '../dto/update-exam.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { CreateRubricDto } from '../dto/create-rubric.dto';
import { PublishExamDto } from '../dto/publish-exam.dto';
import { QuestionLibraryService } from '../../question-library/question-library.service';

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
    private readonly dataSource: DataSource,
    private readonly questionLibraryService: QuestionLibraryService,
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
        // Temporarily remove relations to avoid database column issues
        // relations: ['questions', 'rubrics'],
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

      // TODO: Uncomment this validation later if needed
      // Check if exam is published and prevent updates
      // if (exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot update a published exam');
      // }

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
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Step 1: Find the exam with all related data
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
        relations: ['questions', 'rubrics'],
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Step 2: Validate if exam can be deleted
      if (exam.status === ExamStatus.PUBLISHED) {
        // Check if there are any student attempts (you can add this check later)
        // For now, we'll allow deletion but log a warning
        this.logger.warn(`Deleting published exam: ${exam.title} (${examId})`);
      }

      // Step 3: Delete all related questions
      if (exam.questions && exam.questions.length > 0) {
        this.logger.log(`Deleting ${exam.questions.length} questions for exam ${examId}`);
        await queryRunner.manager.remove(ExamQuestion, exam.questions);
      }

      // Step 4: Delete all related rubrics
      if (exam.rubrics && exam.rubrics.length > 0) {
        this.logger.log(`Deleting ${exam.rubrics.length} rubrics for exam ${examId}`);
        await queryRunner.manager.remove(ExamRubric, exam.rubrics);
      }

      // Step 5: Delete the exam itself
      await queryRunner.manager.remove(Exam, exam);

      // Step 6: Commit the transaction
      await queryRunner.commitTransaction();

      this.logger.log(`Exam ${examId} (${exam.title}) deleted successfully with all related data`);
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      
      this.logger.error(`Failed to delete exam ${examId}: ${error.message}`, error.stack);
      
      if (error instanceof NotFoundException) {
        throw error;
      }
      
      throw new InternalServerErrorException('Failed to delete exam');
    } finally {
      // Release the query runner
      await queryRunner.release();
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

      // For the new structure, we need to create the question in the library first
      // Then link it to the exam
      const questionLibrary = await this.questionLibraryService.create(createQuestionDto);
      
      const question = this.questionRepository.create({
        examId,
        questionLibraryId: questionLibrary.questionId,
        order: createQuestionDto.order || 1,
        points: createQuestionDto.points || 1,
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

      // TODO: Uncomment this validation later if needed
      // if (question.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot update questions in a published exam');
      // }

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

      // TODO: Uncomment this validation later if needed
      // if (question.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot remove questions from a published exam');
      // }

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

      // TODO: Uncomment this validation later if needed
      // if (rubric.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot update rubrics in a published exam');
      // }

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

      // TODO: Uncomment this validation later if needed
      // if (rubric.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot remove rubrics from a published exam');
      // }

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
    // Use database transaction to ensure data consistency
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException('Exam not found');
      }

      // Validate exam based on exam type
      if (exam.examType === ExamType.PRACTICUM) {
        // For practicum exams, check for problem and rubric data
        if (!exam.problem) {
          throw new BadRequestException('Cannot publish practicum exam without problem data');
        }
        if (!exam.rubric) {
          throw new BadRequestException('Cannot publish practicum exam without rubric data');
        }
      } else {
        // For other exam types (Proctored, Practice Assignment), check for questions
        const questionCount = await queryRunner.manager.count(ExamQuestion, {
          where: { examId },
        });

        if (questionCount === 0) {
          throw new BadRequestException('Cannot publish exam without questions');
        }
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

      const savedExam = await queryRunner.manager.save(Exam, exam);
      
      // Commit transaction
      await queryRunner.commitTransaction();
      
      this.logger.log(`Exam ${examId} published successfully with status: ${publishExamDto.status}`);
      
      return savedExam;
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      
      this.logger.error(`Failed to publish exam: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to publish exam');
    } finally {
      // Release query runner
      await queryRunner.release();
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
        'multiple_choice',
        'true_false',
        'short_answer',
        'fill_in_the_blank',
        'numerical',
      ];
      
      if (!allowedTypes.includes(questionData.questionType)) {
        throw new BadRequestException(`Question type ${questionData.questionType} is not allowed for ${examType} exams`);
      }
    }
  }

  private async validateExamForPublishing(exam: Exam): Promise<void> {
    // For Proctored and Practice Assignment exams, ensure questions exist
    if (exam.examType === ExamType.PROCTORED || exam.examType === ExamType.PRACTICE_ASSIGNMENT) {
      const questions = await this.getQuestions(exam.examId);
      if (questions.length === 0) {
        throw new BadRequestException('Proctored and Practice Assignment exams must have at least one question');
      }
    }
  }

  // Practicum-specific methods
  async updatePracticumProblem(examId: string, problemData: any): Promise<any> {
    try {
      this.logger.log(`Updating practicum problem for exam ${examId}`);
      this.logger.log(`Problem data: ${JSON.stringify(problemData)}`);
      
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for practicum exams');
      }

      // Save problem data to database
      const updateResult = await this.examRepository.update(examId, {
        problem: problemData,
        updatedAt: new Date(),
      });

      this.logger.log(`Update result: ${JSON.stringify(updateResult)}`);

      if (updateResult.affected === 0) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      return { 
        message: 'Problem updated successfully', 
        problemData,
        examId,
        updatedAt: new Date()
      };
    } catch (error) {
      this.logger.error(`Failed to update practicum problem: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(`Failed to update practicum problem: ${error.message}`);
    }
  }

  async updatePracticumRubric(examId: string, rubricData: any): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for practicum exams');
      }

      // For now, we'll store rubric data as JSON in the exam entity
      // In a full implementation, you might want a separate PracticumRubric entity
      const updatedExam = await this.examRepository.update(examId, {
        rubric: rubricData,
        updatedAt: new Date(),
      });

      return { message: 'Rubric updated successfully', rubricData };
    } catch (error) {
      this.logger.error(`Failed to update practicum rubric: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update practicum rubric');
    }
  }

  async getPracticumExamPreview(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for practicum exams');
      }

      const summary = {
        duration: exam.duration,
        problems: exam.problem ? 1 : 0, // Check if problem exists
        maxMarks: exam.examScore || 0, // Use actual exam score
        passingScore: exam.passingScore,
        attempts: exam.maxAttempts === -1 ? 'Unlimited' : exam.maxAttempts.toString(),
      };

      const problemDetails = exam.problem ? {
        title: exam.problem.title,
        description: exam.problem.description
      } : null;

      const missingFields: string[] = [];
      if (!exam.problem) missingFields.push('problem');
      if (!exam.rubric) missingFields.push('rubric');

      const validation = {
        hasProblem: !!exam.problem,
        hasRubric: !!exam.rubric,
        isComplete: !!(exam.problem && exam.rubric),
        missingFields,
      };

      return {
        examId: exam.examId,
        summary,
        problemDetails,
        validation,
      };
    } catch (error) {
      this.logger.error(`Failed to get practicum exam preview: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get practicum exam preview');
    }
  }

  async startPracticumExam(examId: string, userId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for practicum exams');
      }

      if (exam.status !== 'published') {
        throw new BadRequestException('Exam is not published yet');
      }

      // For now, we'll create a simple instance object
      // In a full implementation, you'd have a PracticumInstance entity
      const instance = {
        instanceId: `instance-${Date.now()}`,
        examId: exam.examId,
        userId,
        problem: exam.problem,
        duration: exam.duration,
        startedAt: new Date(),
        status: 'started',
      };

      return instance;
    } catch (error) {
      this.logger.error(`Failed to start practicum exam: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to start practicum exam');
    }
  }

  async submitPracticumSolution(instanceId: string, submissionData: any, userId: string): Promise<any> {
    try {
      // For now, we'll simulate instance retrieval
      // In a full implementation, you'd query the PracticumInstance entity
      const instance = {
        instanceId,
        examId: 'exam-123', // This would come from the actual instance
        userId,
        status: 'submitted',
        submittedAt: new Date(),
        timeSpent: submissionData.timeSpent,
        solution: submissionData.solution,
        language: submissionData.language,
      };

      return instance;
    } catch (error) {
      this.logger.error(`Failed to submit practicum solution: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to submit practicum solution');
    }
  }

  async getMyPracticumInstances(userId: string): Promise<any[]> {
    try {
      // For now, we'll return an empty array
      // In a full implementation, you'd query the PracticumInstance entity
      return [];
    } catch (error) {
      this.logger.error(`Failed to get practicum instances: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to get practicum instances');
    }
  }

  async gradePracticumInstance(instanceId: string, gradingData: any, graderId: string): Promise<any> {
    try {
      // For now, we'll simulate grading
      // In a full implementation, you'd update the PracticumInstance entity
      const gradedInstance = {
        instanceId,
        examId: 'exam-123', // This would come from the actual instance
        status: 'graded',
        score: gradingData.totalScore,
        percentage: (gradingData.totalScore / 100) * 100,
        passed: gradingData.totalScore >= 70,
        feedback: gradingData.feedback,
        gradedAt: new Date(),
        gradedBy: graderId,
        rubricScores: gradingData.scores,
      };

      return gradedInstance;
    } catch (error) {
      this.logger.error(`Failed to grade practicum instance: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to grade practicum instance');
    }
  }

  async getPracticumExamAnalytics(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for practicum exams');
      }

      // For now, we'll return mock analytics
      // In a full implementation, you'd calculate real analytics from instances
      return {
        examId: exam.examId,
        title: exam.title,
        totalAttempts: 25,
        completedAttempts: 22,
        gradedAttempts: 20,
        averageScore: 78.5,
        passRate: 85.0,
        status: exam.status,
        rubricBreakdown: exam.rubric ? {
          functionality: { averageScore: 32.5, maxPoints: 40 },
          codeQuality: { averageScore: 24.2, maxPoints: 30 },
          documentation: { averageScore: 15.8, maxPoints: 20 },
          efficiency: { averageScore: 8.0, maxPoints: 10 },
        } : null,
      };
    } catch (error) {
      this.logger.error(`Failed to get practicum exam analytics: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get practicum exam analytics');
    }
  }

  async checkPracticumFields(): Promise<any> {
    try {
      // Try to query the exam table to see if practicum fields exist
      const exam = await this.examRepository.findOne({
        where: {},
        select: ['examId', 'title', 'problem', 'rubric', 'examScore']
      });
      
      return {
        hasProblemField: 'problem' in (exam || {}),
        hasRubricField: 'rubric' in (exam || {}),
        hasExamScoreField: 'examScore' in (exam || {}),
        examExists: !!exam
      };
    } catch (error) {
      this.logger.error(`Failed to check practicum fields: ${error.message}`, error.stack);
      throw error;
    }
  }

  async getCompletePracticumExam(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for practicum exams');
      }

      // Get preview data
      const preview = await this.getPracticumExamPreview(examId);

      // Get actual problem data from database or use default
      let problemData = {
        title: "Assessment Problem",
        description: "Problem description will be loaded from database when available"
      };

      // Try to get actual problem data from database
      try {
        if (exam.problem && typeof exam.problem === 'object') {
          problemData = {
            title: exam.problem.title || "Assessment Problem",
            description: exam.problem.description || "Problem description will be loaded from database when available"
          };
        }
      } catch (error) {
        this.logger.warn(`Could not load problem data from database: ${error.message}`);
      }

      // Get actual rubric data from database or use default
      let rubricData = {
        title: "Code Quality and Functionality Rubric",
        instructions: "Grade each criterion independently and sum the points"
      };

      // Try to get actual rubric data from database
      try {
        if (exam.rubric && typeof exam.rubric === 'object') {
          rubricData = {
            title: exam.rubric.title || "Code Quality and Functionality Rubric",
            instructions: exam.rubric.instructions || "Grade each criterion independently and sum the points"
          };
        }
      } catch (error) {
        this.logger.warn(`Could not load rubric data from database: ${error.message}`);
      }

      // Build complete response
      const completeExam = {
        // Basic exam details (Tab 1)
        examId: exam.examId,
        title: exam.title,
        description: exam.description,
        courseId: exam.courseId,
        duration: exam.duration,
        examType: exam.examType,
        examCategory: exam.examCategory,
        examScore: exam.examScore,
        passingScore: exam.passingScore,
        examDate: exam.examDate,
        maxAttempts: exam.maxAttempts,
        instructions: exam.instructions,
        status: exam.status,
        publishedAt: exam.publishedAt,
        scheduledFor: exam.scheduledFor,
        isActive: exam.isActive,
        instructorId: exam.instructorId,
        createdAt: exam.createdAt,
        updatedAt: exam.updatedAt,

        // Problem details (Tab 2) - actual data from database
        problem: problemData,

        // Rubric details (Tab 3) - actual data from database
        rubric: rubricData,

        // Preview data (Tab 4)
        preview: preview,

        // Additional metadata
        metadata: {
          isComplete: preview.validation.isComplete,
          missingFields: preview.validation.missingFields,
          canPublish: preview.validation.isComplete && exam.status === 'draft',
          lastUpdated: exam.updatedAt
        }
      };

      return completeExam;
    } catch (error) {
      this.logger.error(`Failed to get complete practicum exam: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get complete practicum exam');
    }
  }

  // Proctored-specific methods
  async getProctoredExamPreview(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType === ExamType.PRACTICUM) {
        throw new BadRequestException('This endpoint is only for proctored or practice assignment exams');
      }

      // Get questions count
      const questionCount = await this.questionRepository.count({
        where: { examId },
      });

      const summary = {
        duration: exam.duration,
        questions: questionCount,
        maxMarks: 0, // Will be calculated from questions
        passingScore: exam.passingScore,
        attempts: exam.maxAttempts === -1 ? 'Unlimited' : exam.maxAttempts.toString(),
      };

      const missingFields: string[] = [];
      if (questionCount === 0) missingFields.push('questions');

      const validation = {
        hasQuestions: questionCount > 0,
        allQuestionsHaveDifficulty: true, // Will be checked when questions are loaded
        isComplete: questionCount > 0,
        missingFields,
      };

      return {
        examId: exam.examId,
        summary,
        validation,
      };
    } catch (error) {
      this.logger.error(`Failed to get proctored exam preview: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get proctored exam preview');
    }
  }

  async startProctoredExam(examId: string, userId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);
      
      if (exam.examType !== ExamType.PROCTORED) {
        throw new BadRequestException('This endpoint is only for proctored exams');
      }

      if (exam.status !== 'published') {
        throw new BadRequestException('Exam is not published yet');
      }

      // For now, we'll create a simple instance object
      // In a full implementation, you'd have a ProctoredInstance entity
      const instance = {
        instanceId: `instance-${Date.now()}`,
        examId: exam.examId,
        userId,
        questions: [], // Will be loaded from exam questions
        duration: exam.duration,
        startedAt: new Date(),
        status: 'started',
      };

      return instance;
    } catch (error) {
      this.logger.error(`Failed to start proctored exam: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to start proctored exam');
    }
  }

  async submitProctoredExam(instanceId: string, submissionData: any, userId: string): Promise<any> {
    try {
      // For now, we'll simulate instance submission
      // In a full implementation, you'd query the ProctoredInstance entity
      const submission = {
        instanceId,
        examId: 'exam-123', // This would come from the actual instance
        userId,
        status: 'submitted',
        submittedAt: new Date(),
        timeSpent: submissionData.timeSpent,
        answers: submissionData.answers,
        score: 0, // Will be calculated based on answers
      };

      return submission;
    } catch (error) {
      this.logger.error(`Failed to submit proctored exam: ${error.message}`, error.stack);
      if (error instanceof BadRequestException || error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to submit proctored exam');
    }
  }

  async getMyProctoredInstances(userId: string): Promise<any[]> {
    try {
      // For now, we'll return mock data
      // In a full implementation, you'd query the ProctoredInstance entity
      return [
        {
          instanceId: 'instance-1',
          examId: 'exam-123',
          examTitle: 'Sample Proctored Exam',
          status: 'completed',
          startedAt: new Date(),
          submittedAt: new Date(),
          score: 85,
        }
      ];
    } catch (error) {
      this.logger.error(`Failed to get proctored instances: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to get proctored instances');
    }
  }

  async getQuestions(examId: string): Promise<ExamQuestion[]> {
    try {
      const exam = await this.findOne(examId);
      
      const questions = await this.questionRepository.find({
        where: { examId },
        order: { order: 'ASC' },
        relations: ['questionLibrary'],
      });

      return questions;
    } catch (error) {
      this.logger.error(`Failed to get questions: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get questions');
    }
  }

  async getQuestionsByCategory(examId: string, category: string): Promise<ExamQuestion[]> {
    try {
      const exam = await this.findOne(examId);
      
      // For the new structure, we need to get questions from the library by category
      // and then filter by exam
      const questions = await this.questionRepository
        .createQueryBuilder('eq')
        .leftJoinAndSelect('eq.questionLibrary', 'ql')
        .where('eq.examId = :examId', { examId })
        .andWhere('ql.category = :category', { category })
        .orderBy('eq.order', 'ASC')
        .getMany();

      return questions;
    } catch (error) {
      this.logger.error(`Failed to get questions by category: ${error.message}`, error.stack);
      if (error instanceof NotFoundException || error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get questions by category');
    }
  }

  async getQuestionCategories(): Promise<any> {
    try {
      // Return hardcoded categories for now to ensure it works
      const categories = [
        { key: 'GENERAL', value: 'general', label: 'General' },
        { key: 'SCIENCE', value: 'science', label: 'Science' },
        { key: 'MATHEMATICS', value: 'mathematics', label: 'Mathematics' },
        { key: 'PROGRAMMING', value: 'programming', label: 'Programming' },
        { key: 'LITERATURE', value: 'literature', label: 'Literature' },
        { key: 'HISTORY', value: 'history', label: 'History' },
        { key: 'GEOGRAPHY', value: 'geography', label: 'Geography' },
        { key: 'PHYSICS', value: 'physics', label: 'Physics' },
        { key: 'CHEMISTRY', value: 'chemistry', label: 'Chemistry' },
        { key: 'BIOLOGY', value: 'biology', label: 'Biology' },
        { key: 'COMPUTER_SCIENCE', value: 'computer_science', label: 'Computer Science' },
        { key: 'BUSINESS', value: 'business', label: 'Business' },
        { key: 'ECONOMICS', value: 'economics', label: 'Economics' },
        { key: 'PSYCHOLOGY', value: 'psychology', label: 'Psychology' },
        { key: 'SOCIOLOGY', value: 'sociology', label: 'Sociology' },
        { key: 'OTHER', value: 'other', label: 'Other' }
      ];

      return categories;
    } catch (error) {
      this.logger.error(`Failed to get question categories: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to get question categories');
    }
  }

  async getQuestionsFromLibrary(params: {
    page?: number;
    limit?: number;
    search?: string;
    questionType?: string;
    difficultyLevel?: string;
    category?: string;
  }): Promise<any> {
    try {
      return await this.questionLibraryService.findAll({
        page: params.page,
        limit: params.limit,
        search: params.search,
        questionType: params.questionType as any,
        difficultyLevel: params.difficultyLevel as any,
        category: params.category as any,
        isActive: true,
      });
    } catch (error) {
      this.logger.error(`Failed to get questions from library: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to get questions from library');
    }
  }

  async duplicateExam(examId: string, newTitle?: string): Promise<Exam> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Step 1: Find the original exam with all related data
      const originalExam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
        relations: ['questions', 'rubrics'],
      });

      if (!originalExam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Step 2: Create a copy of the exam
      const duplicatedExam = queryRunner.manager.create(Exam, {
        title: newTitle || `${originalExam.title} (Copy)`,
        description: originalExam.description,
        examType: originalExam.examType,
        examCategory: originalExam.examCategory,
        maxAttempts: originalExam.maxAttempts,
        courseId: originalExam.courseId,
        passingScore: originalExam.passingScore,
        duration: originalExam.duration,
        examDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        instructions: originalExam.instructions,
        status: ExamStatus.DRAFT, // Always start as draft
        isActive: false, // Always start as inactive
        instructorId: originalExam.instructorId,
        problem: originalExam.problem, // Copy practicum problem
        rubric: originalExam.rubric, // Copy practicum rubric
        examScore: originalExam.examScore, // Copy exam score
      });

      // Step 3: Save the duplicated exam
      const savedExam = await queryRunner.manager.save(Exam, duplicatedExam);
      this.logger.log(`Created duplicated exam: ${savedExam.examId} (${savedExam.title})`);

      // Step 4: Duplicate all questions
      if (originalExam.questions && originalExam.questions.length > 0) {
        this.logger.log(`Duplicating ${originalExam.questions.length} questions`);
        
        // For the new structure, we'll skip duplicating questions for now
        // as it requires complex logic to handle the question library
        this.logger.log('Skipping question duplication - use question library instead');
      }

      // Step 5: Duplicate all rubrics
      if (originalExam.rubrics && originalExam.rubrics.length > 0) {
        this.logger.log(`Duplicating ${originalExam.rubrics.length} rubrics`);
        
        for (const originalRubric of originalExam.rubrics) {
          const duplicatedRubric = queryRunner.manager.create(ExamRubric, {
            examId: savedExam.examId,
            title: originalRubric.title,
            description: originalRubric.description,
            criteria: originalRubric.criteria,
            instructions: originalRubric.instructions,
            isActive: originalRubric.isActive,
          });

          await queryRunner.manager.save(ExamRubric, duplicatedRubric);
        }
      }

      // Step 6: Commit the transaction
      await queryRunner.commitTransaction();

      // Step 7: Return the duplicated exam with relations
      const finalExam = await this.examRepository.findOne({
        where: { examId: savedExam.examId },
        relations: ['questions', 'rubrics'],
      });

      if (!finalExam) {
        throw new InternalServerErrorException('Failed to retrieve duplicated exam');
      }

      this.logger.log(`Exam duplication completed successfully: ${savedExam.examId}`);
      return finalExam;

    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();
      
      this.logger.error(`Failed to duplicate exam ${examId}: ${error.message}`, error.stack);
      
      if (error instanceof NotFoundException) {
        throw error;
      }
      
      throw new InternalServerErrorException('Failed to duplicate exam');
    } finally {
      // Release the query runner
      await queryRunner.release();
    }
  }
} 