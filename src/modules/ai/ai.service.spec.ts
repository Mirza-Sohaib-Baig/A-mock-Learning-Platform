import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { AiService } from './ai.service';
import { GenerateQuestionsDto, QuestionType, DifficultyLevel, QuestionCategory } from './dto/generate-questions.dto';

describe('AiService', () => {
  let service: AiService;
  let configService: ConfigService;

  const mockConfigService = {
    get: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiService,
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
      ],
    }).compile();

    service = module.get<AiService>(AiService);
    configService = module.get<ConfigService>(ConfigService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default values when environment variables are not set', () => {
      mockConfigService.get.mockReturnValue(undefined);
      
      const newService = new AiService(configService);
      
      expect(newService).toBeDefined();
    });

    it('should initialize with custom values when environment variables are set', () => {
      mockConfigService.get
        .mockReturnValueOnce('test-api-key')
        .mockReturnValueOnce('gpt-3.5-turbo')
        .mockReturnValueOnce(1500)
        .mockReturnValueOnce(0.5)
        .mockReturnValueOnce(25000);

      const newService = new AiService(configService);
      
      expect(newService).toBeDefined();
    });

    it('should log error when OpenAI API key is not configured', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      mockConfigService.get.mockReturnValue(undefined);
      
      new AiService(configService);
      
      expect(consoleSpy).toHaveBeenCalledWith('OPENAI_API_KEY is not configured');
      consoleSpy.mockRestore();
    });
  });

  describe('generateQuestions', () => {
    const mockDto: GenerateQuestionsDto = {
      courseName: 'Test Course',
      courseId: 'test-course-id',
      questionType: QuestionType.MULTIPLE_CHOICE,
      difficulty: DifficultyLevel.MEDIUM,
      category: QuestionCategory.PROGRAMMING,
      numberOfQuestions: 2,
    };

    const mockUserId = 'test-user-id';

    beforeEach(() => {
      // Mock fetch globally
      global.fetch = jest.fn();
    });

    afterEach(() => {
      jest.restoreAllMocks();
    });

    it('should generate questions successfully', async () => {
      const mockOpenAIResponse = {
        choices: [
          {
            message: {
              content: JSON.stringify([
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
              ]),
            },
          },
        ],
        usage: {
          total_tokens: 150,
          prompt_tokens: 100,
          completion_tokens: 50,
        },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValueOnce(mockOpenAIResponse),
      });

      mockConfigService.get
        .mockReturnValueOnce('test-api-key')
        .mockReturnValueOnce('gpt-4')
        .mockReturnValueOnce(2000)
        .mockReturnValueOnce(0.7)
        .mockReturnValueOnce(30000);

      const result = await service.generateQuestions(mockDto, mockUserId);

      expect(result).toHaveLength(1);
      expect(result[0]).toHaveProperty('question');
      expect(result[0]).toHaveProperty('options');
      expect(result[0]).toHaveProperty('correctAnswer');
      expect(result[0]).toHaveProperty('explanation');
      expect(global.fetch).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.objectContaining({
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': 'Bearer test-api-key',
          },
        })
      );
    });

    it('should throw InternalServerErrorException when OpenAI API is not configured', async () => {
      mockConfigService.get.mockReturnValue(undefined);

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(InternalServerErrorException);
    });

    it('should throw BadRequestException when rate limit is exceeded', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 429,
        json: jest.fn().mockResolvedValueOnce({
          error: { message: 'Rate limit exceeded' },
        }),
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(BadRequestException);
    });

    it('should throw InternalServerErrorException when OpenAI API authentication fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 401,
        json: jest.fn().mockResolvedValueOnce({
          error: { message: 'Invalid API key' },
        }),
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException when OpenAI API request fails', async () => {
      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValueOnce({
          error: { message: 'Internal server error' },
        }),
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(InternalServerErrorException);
    });

    it('should throw InternalServerErrorException when request times out', async () => {
      (global.fetch as jest.Mock).mockRejectedValueOnce({
        name: 'AbortError',
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(InternalServerErrorException);
    });

    it('should handle invalid JSON response from OpenAI', async () => {
      const mockOpenAIResponse = {
        choices: [
          {
            message: {
              content: 'Invalid JSON content',
            },
          },
        ],
        usage: {
          total_tokens: 150,
          prompt_tokens: 100,
          completion_tokens: 50,
        },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValueOnce(mockOpenAIResponse),
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(InternalServerErrorException);
    });

    it('should handle empty response from OpenAI', async () => {
      const mockOpenAIResponse = {
        choices: [],
        usage: {
          total_tokens: 0,
          prompt_tokens: 0,
          completion_tokens: 0,
        },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValueOnce(mockOpenAIResponse),
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      await expect(service.generateQuestions(mockDto, mockUserId))
        .rejects
        .toThrow(InternalServerErrorException);
    });

    it('should handle different question types correctly', async () => {
      const essayDto = { ...mockDto, questionType: QuestionType.ESSAY };
      const trueFalseDto = { ...mockDto, questionType: QuestionType.TRUE_FALSE };

      const mockEssayResponse = {
        choices: [
          {
            message: {
              content: JSON.stringify([
                {
                  question: 'Explain the concept of recursion.',
                  options: null,
                  correctAnswer: 'Recursion is when a function calls itself...',
                  explanation: 'Recursion allows functions to solve problems by breaking them into smaller sub-problems.',
                  difficulty: 'medium',
                  category: 'programming',
                },
              ]),
            },
          },
        ],
        usage: { total_tokens: 150, prompt_tokens: 100, completion_tokens: 50 },
      };

      (global.fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: jest.fn().mockResolvedValueOnce(mockEssayResponse),
      });

      mockConfigService.get.mockReturnValue('test-api-key');

      const result = await service.generateQuestions(essayDto, mockUserId);

      expect(result[0].options).toBeNull();
      expect(result[0].question).toContain('recursion');
    });
  });

  describe('healthCheck', () => {
    it('should return healthy status when OpenAI is configured', async () => {
      mockConfigService.get.mockReturnValue('test-api-key');

      const result = await service.healthCheck();

      expect(result).toEqual({
        status: 'healthy',
        openaiConfigured: true,
      });
    });

    it('should return healthy status when OpenAI is not configured', async () => {
      mockConfigService.get.mockReturnValue(undefined);

      const result = await service.healthCheck();

      expect(result).toEqual({
        status: 'healthy',
        openaiConfigured: false,
      });
    });
  });

  describe('private methods', () => {
    describe('buildPrompt', () => {
      it('should build correct prompt for multiple choice questions', () => {
        const dto: GenerateQuestionsDto = {
          courseName: 'Test Course',
          courseId: 'test-id',
          questionType: QuestionType.MULTIPLE_CHOICE,
          difficulty: DifficultyLevel.MEDIUM,
          category: QuestionCategory.PROGRAMMING,
          numberOfQuestions: 3,
        };

        // Access private method through reflection or make it public for testing
        const prompt = (service as any).buildPrompt(dto);

        expect(prompt).toContain('Test Course');
        expect(prompt).toContain('multiple_choice');
        expect(prompt).toContain('medium');
        expect(prompt).toContain('programming');
        expect(prompt).toContain('3');
        expect(prompt).toContain('Multiple choice questions should have exactly 4 options');
      });

      it('should build correct prompt for essay questions', () => {
        const dto: GenerateQuestionsDto = {
          courseName: 'Test Course',
          courseId: 'test-id',
          questionType: QuestionType.ESSAY,
          difficulty: DifficultyLevel.HARD,
          category: QuestionCategory.LITERATURE,
          numberOfQuestions: 2,
        };

        const prompt = (service as any).buildPrompt(dto);

        expect(prompt).toContain('essay');
        expect(prompt).toContain('hard');
        expect(prompt).toContain('literature');
        expect(prompt).toContain('Essay questions should require detailed explanations');
      });
    });

    describe('getQuestionTypeInstructions', () => {
      it('should return correct instructions for multiple choice', () => {
        const instructions = (service as any).getQuestionTypeInstructions(QuestionType.MULTIPLE_CHOICE);
        expect(instructions).toContain('Multiple choice questions should have exactly 4 options');
      });

      it('should return correct instructions for true/false', () => {
        const instructions = (service as any).getQuestionTypeInstructions(QuestionType.TRUE_FALSE);
        expect(instructions).toContain('True/False questions should have clear, unambiguous statements');
      });

      it('should return correct instructions for essay', () => {
        const instructions = (service as any).getQuestionTypeInstructions(QuestionType.ESSAY);
        expect(instructions).toContain('Essay questions should require detailed explanations');
      });

      it('should return empty string for unknown question type', () => {
        const instructions = (service as any).getQuestionTypeInstructions('unknown' as QuestionType);
        expect(instructions).toBe('');
      });
    });

    describe('validateSuggestion', () => {
      it('should not throw error for valid suggestion', () => {
        const validSuggestion = {
          question: 'What is programming?',
          correctAnswer: 'Writing code',
          explanation: 'Programming is writing code.',
        };

        expect(() => {
          (service as any).validateSuggestion(validSuggestion, 0);
        }).not.toThrow();
      });

      it('should throw error for missing question', () => {
        const invalidSuggestion = {
          correctAnswer: 'Writing code',
          explanation: 'Programming is writing code.',
        };

        expect(() => {
          (service as any).validateSuggestion(invalidSuggestion, 0);
        }).toThrow('Missing or invalid question in suggestion 1');
      });

      it('should throw error for empty question', () => {
        const invalidSuggestion = {
          question: '',
          correctAnswer: 'Writing code',
          explanation: 'Programming is writing code.',
        };

        expect(() => {
          (service as any).validateSuggestion(invalidSuggestion, 0);
        }).toThrow('Empty question in suggestion 1');
      });

      it('should throw error for missing correct answer', () => {
        const invalidSuggestion = {
          question: 'What is programming?',
          explanation: 'Programming is writing code.',
        };

        expect(() => {
          (service as any).validateSuggestion(invalidSuggestion, 0);
        }).toThrow('Missing or invalid correctAnswer in suggestion 1');
      });

      it('should throw error for empty correct answer', () => {
        const invalidSuggestion = {
          question: 'What is programming?',
          correctAnswer: '',
          explanation: 'Programming is writing code.',
        };

        expect(() => {
          (service as any).validateSuggestion(invalidSuggestion, 0);
        }).toThrow('Empty correct answer in suggestion 1');
      });
    });

    describe('transformSuggestion', () => {
      it('should transform suggestion correctly', () => {
        const suggestion = {
          question: '  What is programming?  ',
          options: { A: 'Option A', B: 'Option B' },
          correctAnswer: '  A  ',
          explanation: '  Programming is writing code.  ',
          difficulty: 'medium',
          category: 'programming',
        };

        const dto: GenerateQuestionsDto = {
          courseName: 'Test Course',
          courseId: 'test-id',
          questionType: QuestionType.MULTIPLE_CHOICE,
          difficulty: DifficultyLevel.MEDIUM,
          category: QuestionCategory.PROGRAMMING,
          numberOfQuestions: 1,
        };

        const result = (service as any).transformSuggestion(suggestion, dto);

        expect(result.question).toBe('What is programming?');
        expect(result.correctAnswer).toBe('A');
        expect(result.explanation).toBe('Programming is writing code.');
        expect(result.options).toEqual({ A: 'Option A', B: 'Option B' });
        expect(result.difficulty).toBe('medium');
        expect(result.category).toBe('programming');
      });

      it('should use default values when suggestion does not have difficulty or category', () => {
        const suggestion = {
          question: 'What is programming?',
          correctAnswer: 'A',
          explanation: 'Programming is writing code.',
        };

        const dto: GenerateQuestionsDto = {
          courseName: 'Test Course',
          courseId: 'test-id',
          questionType: QuestionType.MULTIPLE_CHOICE,
          difficulty: DifficultyLevel.HARD,
          category: QuestionCategory.SCIENCE,
          numberOfQuestions: 1,
        };

        const result = (service as any).transformSuggestion(suggestion, dto);

        expect(result.difficulty).toBe('hard');
        expect(result.category).toBe('science');
      });
    });
  });
}); 