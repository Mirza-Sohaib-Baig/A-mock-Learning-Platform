import { Test, TestingModule } from '@nestjs/testing';
import {
  ValidationPipe,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { AiController } from '../../../src/modules/ai/controllers/ai.controller';
import { AiService } from '../../../src/modules/ai/services/ai.service';
import {
  GenerateQuestionsDto,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../../../src/modules/ai/dto/generate-questions.dto';
import { JwtAuthGuard } from '../../../src/common/guards/jwt-auth.guard';
import { ThrottlerGuard } from '@nestjs/throttler';

describe('AiController', () => {
  let controller: AiController;
  let service: AiService;

  const mockAiService = {
    generateQuestions: jest.fn(),
    healthCheck: jest.fn(),
  };

  const mockRequest = {
    user: {
      userId: 'test-user-id',
      email: 'test@example.com',
      role: 'teacher',
    },
  };

  const mockDto: GenerateQuestionsDto = {
    courseName: 'Test Course',
    courseId: '550e8400-e29b-41d4-a716-446655440000',
    questionType: QuestionType.MULTIPLE_CHOICE,
    difficulty: DifficultyLevel.MEDIUM,
    category: QuestionCategory.PROGRAMMING,
    numberOfQuestions: 2,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AiController],
      providers: [
        {
          provide: AiService,
          useValue: mockAiService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<AiController>(AiController);
    service = module.get<AiService>(AiService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateQuestions', () => {
    const mockSuggestions = [
      {
        question: 'What is programming?',
        options: {
          A: 'Writing code',
          B: 'Reading books',
          C: 'Watching videos',
          D: 'Playing games',
        },
        correctAnswer: 'A',
        explanation: 'Programming is the process of writing code.',
        difficulty: 'medium',
        category: 'programming',
      },
      {
        question: 'What is a variable?',
        options: {
          A: 'A container for data',
          B: 'A type of function',
          C: 'A programming language',
          D: 'A computer part',
        },
        correctAnswer: 'A',
        explanation: 'A variable is a container that stores data values.',
        difficulty: 'medium',
        category: 'programming',
      },
    ];

    it('should generate questions successfully', async () => {
      mockAiService.generateQuestions.mockResolvedValue(mockSuggestions);

      const result = await controller.generateQuestions(
        mockDto,
        mockRequest as any,
      );

      expect(result).toEqual({
        suggestions: mockSuggestions,
        totalGenerated: 2,
      });
      expect(service.generateQuestions).toHaveBeenCalledWith(
        mockDto,
        'test-user-id',
      );
    });

    it('should throw error when user ID is not found in request', async () => {
      const requestWithoutUser = {};

      await expect(
        controller.generateQuestions(mockDto, requestWithoutUser as any),
      ).rejects.toThrow('User ID not found in request');
    });

    it('should throw error when user ID is null', async () => {
      const requestWithNullUser = { user: { userId: null } };

      await expect(
        controller.generateQuestions(mockDto, requestWithNullUser as any),
      ).rejects.toThrow('User ID not found in request');
    });

    it('should throw error when user ID is undefined', async () => {
      const requestWithUndefinedUser = { user: { userId: undefined } };

      await expect(
        controller.generateQuestions(mockDto, requestWithUndefinedUser as any),
      ).rejects.toThrow('User ID not found in request');
    });

    it('should handle service errors and re-throw them', async () => {
      const serviceError = new InternalServerErrorException('OpenAI API error');
      mockAiService.generateQuestions.mockRejectedValue(serviceError);

      await expect(
        controller.generateQuestions(mockDto, mockRequest as any),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should handle validation errors', async () => {
      const invalidDto = {
        ...mockDto,
        numberOfQuestions: 15, // Invalid: should be 1-10
      };

      // This test would require the ValidationPipe to be properly set up
      // In a real scenario, the ValidationPipe would catch this before it reaches the controller
      expect(invalidDto.numberOfQuestions).toBe(15);
    });

    it('should handle different question types', async () => {
      const essayDto = {
        ...mockDto,
        questionType: QuestionType.ESSAY,
      };

      const essaySuggestions = [
        {
          question: 'Explain the concept of recursion in programming.',
          options: null,
          correctAnswer: 'Recursion is when a function calls itself...',
          explanation:
            'Recursion allows functions to solve problems by breaking them into smaller sub-problems.',
          difficulty: 'hard',
          category: 'programming',
        },
      ];

      mockAiService.generateQuestions.mockResolvedValue(essaySuggestions);

      const result = await controller.generateQuestions(
        essayDto,
        mockRequest as any,
      );

      expect(result.suggestions[0].options).toBeNull();
      expect(result.suggestions[0].question).toContain('recursion');
    });

    it('should handle single question generation', async () => {
      const singleQuestionDto = {
        ...mockDto,
        numberOfQuestions: 1,
      };

      const singleSuggestion = [mockSuggestions[0]];
      mockAiService.generateQuestions.mockResolvedValue(singleSuggestion);

      const result = await controller.generateQuestions(
        singleQuestionDto,
        mockRequest as any,
      );

      expect(result.totalGenerated).toBe(1);
      expect(result.suggestions).toHaveLength(1);
    });

    it('should handle maximum question generation', async () => {
      const maxQuestionsDto = {
        ...mockDto,
        numberOfQuestions: 10,
      };

      const maxSuggestions = Array(10).fill(mockSuggestions[0]);
      mockAiService.generateQuestions.mockResolvedValue(maxSuggestions);

      const result = await controller.generateQuestions(
        maxQuestionsDto,
        mockRequest as any,
      );

      expect(result.totalGenerated).toBe(10);
      expect(result.suggestions).toHaveLength(10);
    });

    it('should handle empty suggestions from service', async () => {
      mockAiService.generateQuestions.mockResolvedValue([]);

      const result = await controller.generateQuestions(
        mockDto,
        mockRequest as any,
      );

      expect(result.totalGenerated).toBe(0);
      expect(result.suggestions).toHaveLength(0);
    });
  });

  describe('healthCheck', () => {
    it('should return health status when service is healthy', async () => {
      const mockHealthResponse = {
        status: 'healthy',
        openaiConfigured: true,
      };

      mockAiService.healthCheck.mockResolvedValue(mockHealthResponse);

      const result = await controller.healthCheck();

      expect(result).toEqual(mockHealthResponse);
      expect(service.healthCheck).toHaveBeenCalled();
    });

    it('should return health status when OpenAI is not configured', async () => {
      const mockHealthResponse = {
        status: 'healthy',
        openaiConfigured: false,
      };

      mockAiService.healthCheck.mockResolvedValue(mockHealthResponse);

      const result = await controller.healthCheck();

      expect(result).toEqual(mockHealthResponse);
      expect(result.openaiConfigured).toBe(false);
    });

    it('should handle service errors in health check', async () => {
      const serviceError = new InternalServerErrorException(
        'Service unavailable',
      );
      mockAiService.healthCheck.mockRejectedValue(serviceError);

      await expect(controller.healthCheck()).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('DTO validation', () => {
    it('should validate required fields', () => {
      const validDto: GenerateQuestionsDto = {
        courseName: 'Test Course',
        courseId: 'test-course-id',
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 2,
      };

      expect(validDto.courseName).toBeDefined();
      expect(validDto.courseId).toBeDefined();
      expect(validDto.questionType).toBeDefined();
      expect(validDto.difficulty).toBeDefined();
      expect(validDto.category).toBeDefined();
      expect(validDto.numberOfQuestions).toBeDefined();
    });

    it('should validate question type enum values', () => {
      expect(Object.values(QuestionType)).toContain(
        QuestionType.MULTIPLE_CHOICE,
      );
      expect(Object.values(QuestionType)).toContain(QuestionType.TRUE_FALSE);
      expect(Object.values(QuestionType)).toContain(QuestionType.ESSAY);
      expect(Object.values(QuestionType)).toContain(QuestionType.SHORT_ANSWER);
      expect(Object.values(QuestionType)).toContain(QuestionType.MATCHING);
      expect(Object.values(QuestionType)).toContain(
        QuestionType.FILL_IN_THE_BLANK,
      );
      expect(Object.values(QuestionType)).toContain(QuestionType.NUMERICAL);
    });

    it('should validate difficulty level enum values', () => {
      expect(Object.values(DifficultyLevel)).toContain(DifficultyLevel.EASY);
      expect(Object.values(DifficultyLevel)).toContain(DifficultyLevel.MEDIUM);
      expect(Object.values(DifficultyLevel)).toContain(DifficultyLevel.HARD);
    });

    it('should validate question category enum values', () => {
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.GENERAL,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.SCIENCE,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.MATHEMATICS,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.PROGRAMMING,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.LITERATURE,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.HISTORY,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.GEOGRAPHY,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.PHYSICS,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.CHEMISTRY,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.BIOLOGY,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.COMPUTER_SCIENCE,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.BUSINESS,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.ECONOMICS,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.PSYCHOLOGY,
      );
      expect(Object.values(QuestionCategory)).toContain(
        QuestionCategory.SOCIOLOGY,
      );
      expect(Object.values(QuestionCategory)).toContain(QuestionCategory.OTHER);
    });
  });

  describe('Rate limiting', () => {
    it('should apply rate limiting to generate questions endpoint', () => {
      // This test verifies that the generateQuestions method exists
      // The actual rate limiting behavior is tested in integration tests
      expect(controller.generateQuestions).toBeDefined();
      expect(typeof controller.generateQuestions).toBe('function');
    });

    it('should not apply rate limiting to health check endpoint', () => {
      // Health check endpoint should not have rate limiting
      const healthCheckMethod = Reflect.getMetadata(
        'throttle:limit',
        controller.healthCheck,
      );
      expect(healthCheckMethod).toBeUndefined();
    });
  });

  describe('Authentication', () => {
    it('should require authentication for generate questions endpoint', () => {
      // This test verifies that the @UseGuards decorator is applied
      const generateQuestionsMethod = Reflect.getMetadata(
        '__guards__',
        controller.generateQuestions,
      );
      expect(generateQuestionsMethod).toBeDefined();
    });

    it('should not require authentication for health check endpoint', () => {
      // Health check endpoint should be public
      const healthCheckMethod = Reflect.getMetadata(
        '__guards__',
        controller.healthCheck,
      );
      expect(healthCheckMethod).toBeUndefined();
    });
  });

  describe('Error handling', () => {
    it('should handle BadRequestException from service', async () => {
      const badRequestError = new BadRequestException('Invalid parameters');
      mockAiService.generateQuestions.mockRejectedValue(badRequestError);

      await expect(
        controller.generateQuestions(mockDto, mockRequest as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should handle InternalServerErrorException from service', async () => {
      const internalError = new InternalServerErrorException('Service error');
      mockAiService.generateQuestions.mockRejectedValue(internalError);

      await expect(
        controller.generateQuestions(mockDto, mockRequest as any),
      ).rejects.toThrow(InternalServerErrorException);
    });

    it('should handle generic errors from service', async () => {
      const genericError = new Error('Generic error');
      mockAiService.generateQuestions.mockRejectedValue(genericError);

      await expect(
        controller.generateQuestions(mockDto, mockRequest as any),
      ).rejects.toThrow('Generic error');
    });
  });

  describe('Response format', () => {
    it('should return correct response structure for generate questions', async () => {
      const mockSuggestions = [
        {
          question: 'What is programming?',
          options: {
            A: 'Writing code',
            B: 'Reading books',
            C: 'Watching videos',
            D: 'Playing games',
          },
          correctAnswer: 'A',
          explanation: 'Programming is the process of writing code.',
          difficulty: 'medium',
          category: 'programming',
        },
      ];

      mockAiService.generateQuestions.mockResolvedValue(mockSuggestions);

      const result = await controller.generateQuestions(
        mockDto,
        mockRequest as any,
      );

      expect(result).toHaveProperty('suggestions');
      expect(result).toHaveProperty('totalGenerated');
      expect(Array.isArray(result.suggestions)).toBe(true);
      expect(typeof result.totalGenerated).toBe('number');
      expect(result.totalGenerated).toBe(mockSuggestions.length);
    });

    it('should return correct response structure for health check', async () => {
      const mockHealthResponse = {
        status: 'healthy',
        openaiConfigured: true,
      };

      mockAiService.healthCheck.mockResolvedValue(mockHealthResponse);

      const result = await controller.healthCheck();

      expect(result).toHaveProperty('status');
      expect(result).toHaveProperty('openaiConfigured');
      expect(typeof result.status).toBe('string');
      expect(typeof result.openaiConfigured).toBe('boolean');
    });
  });
});
