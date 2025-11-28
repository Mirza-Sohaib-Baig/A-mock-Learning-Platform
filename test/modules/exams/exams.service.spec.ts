import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

// Mock the ExamsService to test business logic
const mockExamRepository = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  find: jest.fn(),
  createQueryBuilder: jest.fn(),
  count: jest.fn(),
  remove: jest.fn(),
};

const mockQuestionRepository = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  count: jest.fn(),
  remove: jest.fn(),
};

const mockRubricRepository = {
  create: jest.fn(),
  save: jest.fn(),
  findOne: jest.fn(),
  remove: jest.fn(),
};

// Mock query builder
const mockQueryBuilder = {
  leftJoinAndSelect: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  andWhere: jest.fn().mockReturnThis(),
  skip: jest.fn().mockReturnThis(),
  take: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  getManyAndCount: jest.fn(),
};

// Mock entities
const mockExam = {
  examId: 'exam-1',
  title: 'JavaScript Fundamentals Quiz',
  description: 'Test your knowledge of JavaScript basics',
  examType: 'practicum',
  maxAttempts: 3,
  courseId: 'course-1',
  passingScore: 70.0,
  duration: 60,
  examDate: new Date('2024-02-15T10:00:00Z'),
  instructions: 'Read all questions carefully',
  status: 'draft',
  instructorId: 'instructor-1',
  createdAt: new Date(),
  updatedAt: new Date(),
  questions: [],
  rubrics: [],
};

const mockProctoredExam = {
  ...mockExam,
  examId: 'exam-2',
  title: 'JavaScript Proctored Exam',
  examType: 'proctored',
};

const mockPracticeExam = {
  ...mockExam,
  examId: 'exam-3',
  title: 'JavaScript Practice Assignment',
  examType: 'practice_assignment',
};

const mockQuestion = {
  questionId: 'question-1',
  examId: 'exam-1',
  questionText: 'What is the correct way to declare a variable in JavaScript?',
  questionType: 'multiple_choice',
  difficultyLevel: 'medium',
  order: 1,
  options: {
    A: 'var x = 5;',
    B: 'let x = 5;',
    C: 'const x = 5;',
    D: 'All of the above',
  },
  correctAnswer: { answer: 'B' },
  explanation: 'let is the modern way to declare variables',
  isRequired: true,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockRubric = {
  rubricId: 'rubric-1',
  examId: 'exam-1',
  title: 'Essay Grading Rubric',
  description: 'Rubric for grading essay questions',
  criteria: {
    content: { criteria: 'Relevance and depth' },
    structure: { criteria: 'Organization' },
    grammar: { criteria: 'Grammar and spelling' },
    creativity: { criteria: 'Originality' },
  },
  instructions: 'Grade each criterion independently',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// Mock DTOs
const mockCreateExamDto = {
  title: 'JavaScript Fundamentals Quiz',
  description: 'Test your knowledge of JavaScript basics',
  examType: 'practicum',
  maxAttempts: 3,
  courseId: 'course-1',
  passingScore: 70.0,
  duration: 60,
  examDate: '2024-02-15T10:00:00Z',
  instructions: 'Read all questions carefully',
};

const mockCreateQuestionDto = {
  questionText: 'What is the correct way to declare a variable in JavaScript?',
  questionType: 'multiple_choice',
  difficultyLevel: 'medium',
  order: 1,
  options: {
    A: 'var x = 5;',
    B: 'let x = 5;',
    C: 'const x = 5;',
    D: 'All of the above',
  },
  correctAnswer: { answer: 'B' },
  explanation: 'let is the modern way to declare variables',
  isRequired: true,
};

const mockCreateRubricDto = {
  title: 'Essay Grading Rubric',
  description: 'Rubric for grading essay questions',
  criteria: {
    content: { criteria: 'Relevance and depth' },
    structure: { criteria: 'Organization' },
    grammar: { criteria: 'Grammar and spelling' },
    creativity: { criteria: 'Originality' },
  },
  instructions: 'Grade each criterion independently',
};

const mockPublishExamDto = {
  status: 'published',
  isActive: true,
};

// Mock ExamsService class
class MockExamsService {
  constructor(
    private readonly examRepository: any,
    private readonly questionRepository: any,
    private readonly rubricRepository: any,
  ) {}

  async create(createExamDto: any, instructorId: string) {
    try {
      // Check if exam title already exists
      const existingExam = await this.examRepository.findOne({
        where: { title: createExamDto.title },
      });

      if (existingExam) {
        throw new ConflictException('Exam with this title already exists');
      }

      // Apply safe defaults for assessments
      const processedDto = this.applyAssessmentDefaults(createExamDto);

      // Validate exam type specific requirements
      this.validateExamTypeRequirements(processedDto);

      const exam = this.examRepository.create({
        ...processedDto,
        instructorId,
        examDate: new Date(processedDto.examDate),
      });

      return await this.examRepository.save(exam);
    } catch (error) {
      if (
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to create exam');
    }
  }

  async findAll(params: any) {
    try {
      const {
        page = 1,
        limit = 10,
        search = '',
        status,
        examType,
        courseId,
        instructorId,
      } = params;
      const skip = (page - 1) * limit;

      const queryBuilder = this.examRepository.createQueryBuilder('exam');

      if (search) {
        queryBuilder.where(
          'exam.title ILIKE :search OR exam.description ILIKE :search',
          { search: `%${search}%` },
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
        queryBuilder.andWhere('exam.instructorId = :instructorId', {
          instructorId,
        });
      }

      const [items, total] = await queryBuilder
        .skip(skip)
        .take(limit)
        .orderBy('exam.createdAt', 'DESC')
        .getManyAndCount();

      return { items, total };
    } catch (error) {
      throw new Error('Failed to fetch exams');
    }
  }

  async findOne(examId: string) {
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
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('Failed to fetch exam');
    }
  }

  async update(examId: string, updateExamDto: any) {
    try {
      const exam = await this.findOne(examId);

      // Check if exam is published and prevent updates
      if (exam.status === 'published') {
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
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      throw new Error('Failed to update exam');
    }
  }

  async remove(examId: string) {
    try {
      const exam = await this.findOne(examId);

      // For now, allow deletion of any exam since we're not tracking student attempts
      await this.examRepository.remove(exam);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new Error('Failed to delete exam');
    }
  }

  async addQuestion(examId: string, createQuestionDto: any) {
    try {
      const exam = await this.findOne(examId);

      if (exam.status === 'published') {
        throw new BadRequestException(
          'Cannot add questions to a published exam',
        );
      }

      // Validate question based on exam type
      this.validateQuestionForExamType(exam.examType, createQuestionDto);

      const question = this.questionRepository.create({
        ...createQuestionDto,
        examId,
        // Set default difficulty level for Proctored and Practice Assignment exams
        difficultyLevel: createQuestionDto.difficultyLevel || 'medium',
      });

      return await this.questionRepository.save(question);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to add question');
    }
  }

  async updateQuestion(questionId: string, updateQuestionDto: any) {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['exam'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${questionId} not found`);
      }

      if (question.exam.status === 'published') {
        throw new BadRequestException(
          'Cannot update questions in a published exam',
        );
      }

      // Validate question based on exam type if question type is being updated
      if (updateQuestionDto.questionType) {
        this.validateQuestionForExamType(question.exam.examType, {
          ...question,
          ...updateQuestionDto,
        });
      }

      Object.assign(question, updateQuestionDto);
      return await this.questionRepository.save(question);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to update question');
    }
  }

  async removeQuestion(questionId: string) {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['exam'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${questionId} not found`);
      }

      if (question.exam.status === 'published') {
        throw new BadRequestException(
          'Cannot remove questions from a published exam',
        );
      }

      await this.questionRepository.remove(question);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to remove question');
    }
  }

  async addRubric(examId: string, createRubricDto: any) {
    try {
      const exam = await this.findOne(examId);

      // Only allow rubrics for Practicum exams
      if (exam.examType !== 'practicum') {
        throw new BadRequestException(
          'Rubrics are only allowed for Practicum exams',
        );
      }

      if (exam.status === 'published') {
        throw new BadRequestException('Cannot add rubrics to a published exam');
      }

      const rubric = this.rubricRepository.create({
        ...createRubricDto,
        examId,
      });

      return await this.rubricRepository.save(rubric);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to add rubric');
    }
  }

  async updateRubric(rubricId: string, updateRubricDto: any) {
    try {
      const rubric = await this.rubricRepository.findOne({
        where: { rubricId },
        relations: ['exam'],
      });

      if (!rubric) {
        throw new NotFoundException(`Rubric with ID ${rubricId} not found`);
      }

      if (rubric.exam.examType !== 'practicum') {
        throw new BadRequestException(
          'Rubrics are only allowed for Practicum exams',
        );
      }

      if (rubric.exam.status === 'published') {
        throw new BadRequestException(
          'Cannot update rubrics in a published exam',
        );
      }

      Object.assign(rubric, updateRubricDto);
      return await this.rubricRepository.save(rubric);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to update rubric');
    }
  }

  async removeRubric(rubricId: string) {
    try {
      const rubric = await this.rubricRepository.findOne({
        where: { rubricId },
        relations: ['exam'],
      });

      if (!rubric) {
        throw new NotFoundException(`Rubric with ID ${rubricId} not found`);
      }

      if (rubric.exam.examType !== 'practicum') {
        throw new BadRequestException(
          'Rubrics are only allowed for Practicum exams',
        );
      }

      if (rubric.exam.status === 'published') {
        throw new BadRequestException(
          'Cannot remove rubrics from a published exam',
        );
      }

      await this.rubricRepository.remove(rubric);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to remove rubric');
    }
  }

  async publishExam(examId: string, publishExamDto: any) {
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

      if (publishExamDto.status === 'published') {
        exam.publishedAt = new Date();
      } else if (
        publishExamDto.status === 'scheduled' &&
        publishExamDto.scheduledFor
      ) {
        exam.scheduledFor = new Date(publishExamDto.scheduledFor);
      }

      return await this.examRepository.save(exam);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new Error('Failed to publish exam');
    }
  }

  // Helper methods for validation
  private validateExamTypeRequirements(examData: any): void {
    // Add any exam type specific validation here
    // For now, all exam types have the same basic requirements
  }

  private validateQuestionForExamType(
    examType: string,
    questionData: any,
  ): void {
    // For Proctored and Practice Assignment exams, ensure difficulty level is set
    if (
      (examType === 'proctored' || examType === 'practice_assignment') &&
      !questionData.difficultyLevel
    ) {
      throw new BadRequestException(
        'Difficulty level is required for Proctored and Practice Assignment exams',
      );
    }

    // Validate question types based on exam type
    if (examType === 'proctored' || examType === 'practice_assignment') {
      // Proctored and Practice Assignment exams typically use MCQ, True/False, etc.
      const allowedTypes = [
        'multiple_choice',
        'true_false',
        'short_answer',
        'fill_in_the_blank',
        'numerical',
      ];

      if (!allowedTypes.includes(questionData.questionType)) {
        throw new BadRequestException(
          `Question type ${questionData.questionType} is not allowed for ${examType} exams`,
        );
      }
    }
  }

  private validateExamForPublishing(exam: any): void {
    // For Practicum exams, ensure they have rubrics
    if (exam.examType === 'practicum') {
      const rubricCount = exam.rubrics?.length || 0;
      if (rubricCount === 0) {
        throw new BadRequestException(
          'Practicum exams must have at least one rubric before publishing',
        );
      }
    }

    // For Proctored and Practice Assignment exams, ensure questions have difficulty levels
    if (
      exam.examType === 'proctored' ||
      exam.examType === 'practice_assignment'
    ) {
      const questionsWithoutDifficulty =
        exam.questions?.filter((q: any) => !q.difficultyLevel) || [];
      if (questionsWithoutDifficulty.length > 0) {
        throw new BadRequestException(
          'All questions must have difficulty levels for Proctored and Practice Assignment exams',
        );
      }
    }
  }

  // Apply safe defaults for pre/post assessments
  private applyAssessmentDefaults(createExamDto: any): any {
    const isAssessment =
      createExamDto.examCategory === 'pre_assessment' ||
      createExamDto.examCategory === 'post_assessment';

    if (!isAssessment) {
      return createExamDto;
    }

    // Safe defaults for assessments
    const assessmentDefaults = {
      examType: 'proctored',
      maxAttempts: 1,
      passingScore: 0, // 0% means no passing score required
      examScore: 100, // Standard total score
      examDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
    };

    // Apply defaults only for fields that are not provided
    return {
      ...assessmentDefaults,
      ...createExamDto,
    };
  }
}

describe('ExamsService', () => {
  let service: MockExamsService;
  let examRepository: any;
  let questionRepository: any;
  let rubricRepository: any;

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Setup query builder mock
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[mockExam], 1]);

    // Create the service with mocked repositories
    service = new MockExamsService(
      mockExamRepository,
      mockQuestionRepository,
      mockRubricRepository,
    );

    examRepository = mockExamRepository;
    questionRepository = mockQuestionRepository;
    rubricRepository = mockRubricRepository;
  });

  describe('Exam CRUD Operations', () => {
    describe('create', () => {
      it('should create practicum exam successfully', async () => {
        examRepository.findOne.mockResolvedValue(null);
        examRepository.create.mockReturnValue(mockExam);
        examRepository.save.mockResolvedValue(mockExam);

        const result = await service.create(mockCreateExamDto, 'instructor-1');

        expect(examRepository.findOne).toHaveBeenCalledWith({
          where: { title: mockCreateExamDto.title },
        });
        expect(examRepository.create).toHaveBeenCalledWith({
          ...mockCreateExamDto,
          instructorId: 'instructor-1',
          examDate: new Date(mockCreateExamDto.examDate),
        });
        expect(examRepository.save).toHaveBeenCalledWith(mockExam);
        expect(result).toEqual(mockExam);
      });

      it('should create proctored exam successfully', async () => {
        const proctoredDto = { ...mockCreateExamDto, examType: 'proctored' };
        const proctoredExam = { ...mockExam, examType: 'proctored' };
        examRepository.findOne.mockResolvedValue(null);
        examRepository.create.mockReturnValue(proctoredExam);
        examRepository.save.mockResolvedValue(proctoredExam);

        const result = await service.create(proctoredDto, 'instructor-1');

        expect(result).toEqual(proctoredExam);
        expect(result.examType).toBe('proctored');
      });

      it('should create practice assignment exam successfully', async () => {
        const practiceDto = {
          ...mockCreateExamDto,
          examType: 'practice_assignment',
        };
        const practiceExam = { ...mockExam, examType: 'practice_assignment' };
        examRepository.findOne.mockResolvedValue(null);
        examRepository.create.mockReturnValue(practiceExam);
        examRepository.save.mockResolvedValue(practiceExam);

        const result = await service.create(practiceDto, 'instructor-1');

        expect(result).toEqual(practiceExam);
        expect(result.examType).toBe('practice_assignment');
      });

      it('should throw conflict error for duplicate title', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);

        await expect(
          service.create(mockCreateExamDto, 'instructor-1'),
        ).rejects.toThrow(ConflictException);
        expect(examRepository.findOne).toHaveBeenCalledWith({
          where: { title: mockCreateExamDto.title },
        });
      });
    });

    describe('findAll', () => {
      it('should return paginated exams with exam type filter', async () => {
        examRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

        const result = await service.findAll({
          page: 1,
          limit: 10,
          search: 'JavaScript',
          status: 'published',
          examType: 'practicum',
          courseId: 'course-1',
        });

        expect(examRepository.createQueryBuilder).toHaveBeenCalledWith('exam');
        expect(mockQueryBuilder.where).toHaveBeenCalledWith(
          'exam.title ILIKE :search OR exam.description ILIKE :search',
          { search: '%JavaScript%' },
        );
        expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
          'exam.status = :status',
          { status: 'published' },
        );
        expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
          'exam.examType = :examType',
          { examType: 'practicum' },
        );
        expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
          'exam.courseId = :courseId',
          { courseId: 'course-1' },
        );
        expect(result).toEqual({ items: [mockExam], total: 1 });
      });
    });

    describe('findOne', () => {
      it('should return exam by ID', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);

        const result = await service.findOne('exam-1');

        expect(examRepository.findOne).toHaveBeenCalledWith({
          where: { examId: 'exam-1' },
          relations: ['questions', 'rubrics'],
        });
        expect(result).toEqual(mockExam);
      });

      it('should throw not found error', async () => {
        examRepository.findOne.mockResolvedValue(null);

        await expect(service.findOne('non-existent')).rejects.toThrow(
          NotFoundException,
        );
      });
    });

    describe('update', () => {
      it('should update exam successfully', async () => {
        const updatedExam = { ...mockExam, title: 'Updated Title' };
        examRepository.findOne.mockResolvedValue(mockExam);
        examRepository.save.mockResolvedValue(updatedExam);

        const result = await service.update('exam-1', {
          title: 'Updated Title',
        });

        expect(examRepository.save).toHaveBeenCalledWith(updatedExam);
        expect(result).toEqual(updatedExam);
      });

      it('should prevent updating published exam', async () => {
        const publishedExam = { ...mockExam, status: 'published' };
        examRepository.findOne.mockResolvedValue(publishedExam);

        await expect(
          service.update('exam-1', { title: 'Updated Title' }),
        ).rejects.toThrow(BadRequestException);
      });
    });

    describe('remove', () => {
      it('should delete exam successfully', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);
        examRepository.remove.mockResolvedValue(undefined);

        await service.remove('exam-1');

        expect(examRepository.remove).toHaveBeenCalledWith(mockExam);
      });
    });
  });

  describe('Question Management', () => {
    describe('addQuestion', () => {
      it('should add question to practicum exam successfully', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);
        questionRepository.create.mockReturnValue(mockQuestion);
        questionRepository.save.mockResolvedValue(mockQuestion);

        const result = await service.addQuestion(
          'exam-1',
          mockCreateQuestionDto,
        );

        expect(questionRepository.create).toHaveBeenCalledWith({
          ...mockCreateQuestionDto,
          examId: 'exam-1',
          difficultyLevel: 'medium',
        });
        expect(questionRepository.save).toHaveBeenCalledWith(mockQuestion);
        expect(result).toEqual(mockQuestion);
      });

      it('should add question to proctored exam with difficulty level', async () => {
        const proctoredQuestion = {
          ...mockCreateQuestionDto,
          difficultyLevel: 'hard',
        };
        const savedQuestion = { ...mockQuestion, difficultyLevel: 'hard' };
        examRepository.findOne.mockResolvedValue(mockProctoredExam);
        questionRepository.create.mockReturnValue(savedQuestion);
        questionRepository.save.mockResolvedValue(savedQuestion);

        const result = await service.addQuestion('exam-2', proctoredQuestion);

        expect(questionRepository.create).toHaveBeenCalledWith({
          ...proctoredQuestion,
          examId: 'exam-2',
          difficultyLevel: 'hard',
        });
        expect(result).toEqual(savedQuestion);
      });

      it('should prevent adding question to published exam', async () => {
        const publishedExam = { ...mockExam, status: 'published' };
        examRepository.findOne.mockResolvedValue(publishedExam);

        await expect(
          service.addQuestion('exam-1', mockCreateQuestionDto),
        ).rejects.toThrow(BadRequestException);
      });

      it('should require difficulty level for proctored exam', async () => {
        const questionWithoutDifficulty = {
          ...mockCreateQuestionDto,
          difficultyLevel: undefined,
        };
        examRepository.findOne.mockResolvedValue(mockProctoredExam);

        await expect(
          service.addQuestion('exam-2', questionWithoutDifficulty),
        ).rejects.toThrow(BadRequestException);
      });

      it('should require difficulty level for practice assignment exam', async () => {
        const questionWithoutDifficulty = {
          ...mockCreateQuestionDto,
          difficultyLevel: undefined,
        };
        examRepository.findOne.mockResolvedValue(mockPracticeExam);

        await expect(
          service.addQuestion('exam-3', questionWithoutDifficulty),
        ).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe('Rubric Management', () => {
    describe('addRubric', () => {
      it('should add rubric to practicum exam successfully', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);
        rubricRepository.create.mockReturnValue(mockRubric);
        rubricRepository.save.mockResolvedValue(mockRubric);

        const result = await service.addRubric('exam-1', mockCreateRubricDto);

        expect(rubricRepository.create).toHaveBeenCalledWith({
          ...mockCreateRubricDto,
          examId: 'exam-1',
        });
        expect(rubricRepository.save).toHaveBeenCalledWith(mockRubric);
        expect(result).toEqual(mockRubric);
      });

      it('should prevent adding rubric to proctored exam', async () => {
        examRepository.findOne.mockResolvedValue(mockProctoredExam);

        await expect(
          service.addRubric('exam-2', mockCreateRubricDto),
        ).rejects.toThrow(BadRequestException);
      });

      it('should prevent adding rubric to practice assignment exam', async () => {
        examRepository.findOne.mockResolvedValue(mockPracticeExam);

        await expect(
          service.addRubric('exam-3', mockCreateRubricDto),
        ).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe('Publishing and Scheduling', () => {
    describe('publishExam', () => {
      it('should publish practicum exam successfully', async () => {
        const examWithRubrics = { ...mockExam, rubrics: [mockRubric] };
        const publishedExam = {
          ...examWithRubrics,
          status: 'published',
          publishedAt: new Date(),
        };
        examRepository.findOne.mockResolvedValue(examWithRubrics);
        questionRepository.count.mockResolvedValue(5);
        examRepository.save.mockResolvedValue(publishedExam);

        const result = await service.publishExam('exam-1', mockPublishExamDto);

        expect(questionRepository.count).toHaveBeenCalledWith({
          where: { examId: 'exam-1' },
        });
        expect(examRepository.save).toHaveBeenCalledWith(publishedExam);
        expect(result).toEqual(publishedExam);
      });

      it('should publish proctored exam successfully', async () => {
        const examWithQuestions = {
          ...mockProctoredExam,
          questions: [mockQuestion],
        };
        const publishedExam = {
          ...examWithQuestions,
          status: 'published',
          publishedAt: new Date(),
        };
        examRepository.findOne.mockResolvedValue(examWithQuestions);
        questionRepository.count.mockResolvedValue(5);
        examRepository.save.mockResolvedValue(publishedExam);

        const result = await service.publishExam('exam-2', mockPublishExamDto);

        expect(result).toEqual(publishedExam);
      });

      it('should prevent publishing exam without questions', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);
        questionRepository.count.mockResolvedValue(0);

        await expect(
          service.publishExam('exam-1', mockPublishExamDto),
        ).rejects.toThrow(BadRequestException);
      });

      it('should prevent publishing practicum exam without rubrics', async () => {
        examRepository.findOne.mockResolvedValue(mockExam);
        questionRepository.count.mockResolvedValue(5);

        await expect(
          service.publishExam('exam-1', mockPublishExamDto),
        ).rejects.toThrow(BadRequestException);
      });

      it('should prevent publishing proctored exam without difficulty levels', async () => {
        const questionWithoutDifficulty = {
          ...mockQuestion,
          difficultyLevel: undefined,
        };
        const examWithQuestions = {
          ...mockProctoredExam,
          questions: [questionWithoutDifficulty],
        };
        examRepository.findOne.mockResolvedValue(examWithQuestions);
        questionRepository.count.mockResolvedValue(1);

        await expect(
          service.publishExam('exam-2', mockPublishExamDto),
        ).rejects.toThrow(BadRequestException);
      });
    });
  });

  describe('Assessment Defaults', () => {
    describe('create', () => {
      it('should apply safe defaults for pre-assessment', async () => {
        const preAssessmentDto = {
          title: 'JavaScript Pre-Assessment',
          courseId: 'course-1',
          duration: 30,
          description: 'Test your knowledge',
          instructions: 'Take your time',
          examCategory: 'pre_assessment',
        };

        const expectedExam = {
          ...preAssessmentDto,
          examType: 'proctored',
          maxAttempts: 1,
          passingScore: 0,
          examScore: 100,
          examDate: expect.any(Date),
        };

        examRepository.create.mockReturnValue(expectedExam);
        examRepository.save.mockResolvedValue(expectedExam);
        examRepository.findOne.mockResolvedValue(null); // No existing assessment

        const result = await service.create(preAssessmentDto, 'user-1');

        expect(examRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'JavaScript Pre-Assessment',
            courseId: 'course-1',
            duration: 30,
            description: 'Test your knowledge',
            instructions: 'Take your time',
            examCategory: 'pre_assessment',
            examType: 'proctored',
            maxAttempts: 1,
            passingScore: 0,
            examScore: 100,
            examDate: expect.any(Date),
          }),
        );
        expect(result).toEqual(expectedExam);
      });

      it('should apply safe defaults for post-assessment', async () => {
        const postAssessmentDto = {
          title: 'JavaScript Post-Assessment',
          courseId: 'course-1',
          duration: 45,
          description: 'Measure your progress',
          instructions: 'Apply what you learned',
          examCategory: 'post_assessment',
        };

        const expectedExam = {
          ...postAssessmentDto,
          examType: 'proctored',
          maxAttempts: 1,
          passingScore: 0,
          examScore: 100,
          examDate: expect.any(Date),
        };

        examRepository.create.mockReturnValue(expectedExam);
        examRepository.save.mockResolvedValue(expectedExam);
        examRepository.findOne.mockResolvedValue(null); // No existing assessment

        const result = await service.create(postAssessmentDto, 'user-1');

        expect(examRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'JavaScript Post-Assessment',
            courseId: 'course-1',
            duration: 45,
            description: 'Measure your progress',
            instructions: 'Apply what you learned',
            examCategory: 'post_assessment',
            examType: 'proctored',
            maxAttempts: 1,
            passingScore: 0,
            examScore: 100,
            examDate: expect.any(Date),
          }),
        );
        expect(result).toEqual(expectedExam);
      });

      it('should not apply defaults for regular exams', async () => {
        const regularExamDto = {
          title: 'JavaScript Quiz',
          courseId: 'course-1',
          duration: 30,
          examType: 'proctored',
          examCategory: 'quiz',
          maxAttempts: 3,
          passingScore: 70,
          examScore: 100,
          examDate: '2024-02-15T10:00:00Z',
        };

        const expectedExam = { ...regularExamDto };
        examRepository.create.mockReturnValue(expectedExam);
        examRepository.save.mockResolvedValue(expectedExam);
        examRepository.findOne.mockResolvedValue(null);

        const result = await service.create(regularExamDto, 'user-1');

        expect(examRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'JavaScript Quiz',
            courseId: 'course-1',
            duration: 30,
            examType: 'proctored',
            examCategory: 'quiz',
            maxAttempts: 3,
            passingScore: 70,
            examScore: 100,
            examDate: expect.any(Date),
          }),
        );
        expect(result).toEqual(expectedExam);
      });
    });
  });

  describe('Advanced Question Types for Assessments', () => {
    describe('validateQuestionForExamType', () => {
      it('should allow advanced question types for pre-assessment', () => {
        const questionData = {
          questionType: 'likert_scale',
          difficultyLevel: 'medium',
        };

        // Should not throw an error
        expect(() => {
          (service as any)['validateQuestionForExamType'](
            'proctored',
            questionData,
            'pre_assessment',
          );
        }).not.toThrow();
      });

      it('should allow advanced question types for post-assessment', () => {
        const questionData = {
          questionType: 'ranking',
          difficultyLevel: 'medium',
        };

        // Should not throw an error
        expect(() => {
          (service as any)['validateQuestionForExamType'](
            'proctored',
            questionData,
            'post_assessment',
          );
        }).not.toThrow();
      });

      it('should allow all advanced question types for assessments', () => {
        const advancedTypes = [
          'likert_scale',
          'ranking',
          'rating',
          'single_choice',
          'text',
          'long_text',
        ];

        advancedTypes.forEach((questionType) => {
          const questionData = {
            questionType,
            difficultyLevel: 'medium',
          };

          expect(() => {
            (service as any)['validateQuestionForExamType'](
              'proctored',
              questionData,
              'pre_assessment',
            );
          }).not.toThrow();

          expect(() => {
            (service as any)['validateQuestionForExamType'](
              'proctored',
              questionData,
              'post_assessment',
            );
          }).not.toThrow();
        });
      });

      it('should still allow regular question types for assessments', () => {
        const regularTypes = [
          'multiple_choice',
          'true_false',
          'short_answer',
          'fill_in_the_blank',
          'numerical',
        ];

        regularTypes.forEach((questionType) => {
          const questionData = {
            questionType,
            difficultyLevel: 'medium',
          };

          expect(() => {
            (service as any)['validateQuestionForExamType'](
              'proctored',
              questionData,
              'pre_assessment',
            );
          }).not.toThrow();

          expect(() => {
            (service as any)['validateQuestionForExamType'](
              'proctored',
              questionData,
              'post_assessment',
            );
          }).not.toThrow();
        });
      });

      it('should not allow advanced question types for regular exams', () => {
        const questionData = {
          questionType: 'likert_scale',
          difficultyLevel: 'medium',
        };

        expect(() => {
          (service as any)['validateQuestionForExamType'](
            'proctored',
            questionData,
            'quiz',
          );
        }).toThrow(
          'Question type likert_scale is not allowed for proctored exams',
        );
      });

      it('should provide helpful error message for assessments', () => {
        const questionData = {
          questionType: 'invalid_type',
          difficultyLevel: 'medium',
        };

        expect(() => {
          (service as any)['validateQuestionForExamType'](
            'proctored',
            questionData,
            'pre_assessment',
          );
        }).toThrow(
          'Question type invalid_type is not allowed for proctored exams (assessments support advanced question types)',
        );
      });
    });
  });
});
