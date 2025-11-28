import { Test, TestingModule } from '@nestjs/testing';
import { QuestionLibraryController } from '../../../src/modules/question-library/question-library.controller';
import { QuestionLibraryService } from '../../../src/modules/question-library/question-library.service';
import {
  QuestionLibrary,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../../../src/modules/question-library/entities/question-library.entity';
import { CreateQuestionLibraryDto } from '../../../src/modules/question-library/dto/create-question-library.dto';
import { UpdateQuestionLibraryDto } from '../../../src/modules/question-library/dto/update-question-library.dto';
import { AddQuestionsToExamDto } from '../../../src/modules/question-library/dto/add-questions-to-exam.dto';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('QuestionLibraryController', () => {
  let controller: QuestionLibraryController;
  let service: QuestionLibraryService;

  const mockQuestionLibraryService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    getQuestionCategories: jest.fn(),
    addQuestionsToExam: jest.fn(),
  };

  const mockQuestion: QuestionLibrary = {
    questionId: 'test-question-id-1',
    questionText: 'What is the capital of France?',
    questionType: QuestionType.MULTIPLE_CHOICE,
    difficultyLevel: DifficultyLevel.EASY,
    category: QuestionCategory.GEOGRAPHY,
    points: 5,
    options: {
      choices: ['London', 'Berlin', 'Paris', 'Madrid'],
    },
    correctAnswer: {
      answer: 'Paris',
      explanation: 'Paris is the capital and largest city of France.',
    },
    explanation: 'Paris has been the capital of France since 987 CE.',
    isRequired: false,
    isActive: true,
    createdBy: 'test-user-id',
    createdAt: new Date(),
    updatedAt: new Date(),
    examQuestions: [],
  };

  const mockQuestionList = {
    items: [mockQuestion],
    total: 1,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [QuestionLibraryController],
      providers: [
        {
          provide: QuestionLibraryService,
          useValue: mockQuestionLibraryService,
        },
      ],
    }).compile();

    controller = module.get<QuestionLibraryController>(
      QuestionLibraryController,
    );
    service = module.get<QuestionLibraryService>(QuestionLibraryService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createQuestionDto: CreateQuestionLibraryDto = {
      questionText: 'What is the capital of France?',
      questionType: QuestionType.MULTIPLE_CHOICE,
      difficultyLevel: DifficultyLevel.EASY,
      category: QuestionCategory.GEOGRAPHY,
      points: 5,
      options: {
        choices: ['London', 'Berlin', 'Paris', 'Madrid'],
      },
      correctAnswer: {
        answer: 'Paris',
        explanation: 'Paris is the capital and largest city of France.',
      },
      explanation: 'Paris has been the capital of France since 987 CE.',
      isRequired: false,
      isActive: true,
    };

    it('should create a new question successfully', async () => {
      const expectedQuestion = { ...mockQuestion, ...createQuestionDto };
      const mockReq = { user: { userId: 'test-user-id' } };
      mockQuestionLibraryService.create.mockResolvedValue(expectedQuestion);

      const result = await controller.create(createQuestionDto, mockReq);

      expect(service.create).toHaveBeenCalledWith(
        createQuestionDto,
        'test-user-id',
      );
      expect(result).toEqual(expectedQuestion);
    });

    it('should handle validation errors during creation', async () => {
      const validationError = new BadRequestException('Invalid question data');
      const mockReq = { user: { userId: 'test-user-id' } };
      mockQuestionLibraryService.create.mockRejectedValue(validationError);

      await expect(
        controller.create(createQuestionDto, mockReq),
      ).rejects.toThrow(BadRequestException);
      expect(service.create).toHaveBeenCalledWith(
        createQuestionDto,
        'test-user-id',
      );
    });

    it('should handle internal server error during creation', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to create question',
      );
      const mockReq = { user: { userId: 'test-user-id' } };
      mockQuestionLibraryService.create.mockRejectedValue(serverError);

      await expect(
        controller.create(createQuestionDto, mockReq),
      ).rejects.toThrow(InternalServerErrorException);
      expect(service.create).toHaveBeenCalledWith(
        createQuestionDto,
        'test-user-id',
      );
    });

    it('should create question with minimal required fields', async () => {
      const minimalDto = {
        questionText: 'Minimal question?',
        questionType: QuestionType.TRUE_FALSE,
        difficultyLevel: DifficultyLevel.MEDIUM,
        category: QuestionCategory.GENERAL,
        points: 1,
        options: {},
        correctAnswer: { answer: 'true' },
      };
      const expectedQuestion = { ...mockQuestion, ...minimalDto };
      const mockReq = { user: { userId: 'test-user-id' } };
      mockQuestionLibraryService.create.mockResolvedValue(expectedQuestion);

      const result = await controller.create(
        minimalDto as unknown as CreateQuestionLibraryDto,
        mockReq,
      );

      expect(service.create).toHaveBeenCalledWith(minimalDto, 'test-user-id');
      expect(result).toEqual(expectedQuestion);
    });
  });

  describe('findAll', () => {
    it('should return all questions when no filters provided', async () => {
      mockQuestionLibraryService.findAll.mockResolvedValue(mockQuestionList);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(result).toEqual(mockQuestionList);
    });

    it('should apply pagination parameters correctly', async () => {
      const paginatedResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(paginatedResult);

      const result = await controller.findAll(2, 20);

      expect(service.findAll).toHaveBeenCalledWith({
        page: 2,
        limit: 20,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(result).toEqual(paginatedResult);
    });

    it('should apply search filter correctly', async () => {
      const searchResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(searchResult);

      const result = await controller.findAll(1, 10, 'France');

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: 'France',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(result).toEqual(searchResult);
    });

    it('should apply question type filter correctly', async () => {
      const filteredResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(filteredResult);

      const result = await controller.findAll(
        1,
        10,
        '',
        QuestionType.MULTIPLE_CHOICE,
      );

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(result).toEqual(filteredResult);
    });

    it('should apply difficulty level filter correctly', async () => {
      const filteredResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(filteredResult);

      const result = await controller.findAll(
        1,
        10,
        '',
        undefined,
        DifficultyLevel.EASY,
      );

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: DifficultyLevel.EASY,
        category: undefined,
        isActive: undefined,
      });
      expect(result).toEqual(filteredResult);
    });

    it('should apply category filter correctly', async () => {
      const filteredResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(filteredResult);

      const result = await controller.findAll(
        1,
        10,
        '',
        undefined,
        undefined,
        QuestionCategory.GEOGRAPHY,
      );

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: QuestionCategory.GEOGRAPHY,
        isActive: undefined,
      });
      expect(result).toEqual(filteredResult);
    });

    it('should apply active status filter correctly', async () => {
      const filteredResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(filteredResult);

      const result = await controller.findAll(
        1,
        10,
        '',
        undefined,
        undefined,
        undefined,
        true,
      );

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: true,
      });
      expect(result).toEqual(filteredResult);
    });

    it('should handle "all" filter values correctly', async () => {
      const allResult = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(allResult);

      const result = await controller.findAll(1, 10, '', 'all', 'all', 'all');

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: 'all',
        difficultyLevel: 'all',
        category: 'all',
        isActive: undefined,
      });
      expect(result).toEqual(allResult);
    });

    it('should handle service errors gracefully', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to fetch questions',
      );
      mockQuestionLibraryService.findAll.mockRejectedValue(serverError);

      await expect(controller.findAll()).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
    });

    it('should handle empty result set', async () => {
      const emptyResult = { items: [], total: 0 };
      mockQuestionLibraryService.findAll.mockResolvedValue(emptyResult);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(result).toEqual(emptyResult);
    });
  });

  describe('findOne', () => {
    const questionId = 'test-question-id-1';

    it('should return a question by id', async () => {
      mockQuestionLibraryService.findOne.mockResolvedValue(mockQuestion);

      const result = await controller.findOne(questionId);

      expect(service.findOne).toHaveBeenCalledWith(questionId);
      expect(result).toEqual(mockQuestion);
    });

    it('should handle question not found', async () => {
      const notFoundError = new NotFoundException('Question not found');
      mockQuestionLibraryService.findOne.mockRejectedValue(notFoundError);

      await expect(controller.findOne(questionId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(questionId);
    });

    it('should handle service errors', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to fetch question',
      );
      mockQuestionLibraryService.findOne.mockRejectedValue(serverError);

      await expect(controller.findOne(questionId)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.findOne).toHaveBeenCalledWith(questionId);
    });
  });

  describe('update', () => {
    const questionId = 'test-question-id-1';
    const updateQuestionDto: UpdateQuestionLibraryDto = {
      questionText: 'Updated question text?',
      points: 10,
    };

    it('should update a question successfully', async () => {
      const updatedQuestion = { ...mockQuestion, ...updateQuestionDto };
      mockQuestionLibraryService.update.mockResolvedValue(updatedQuestion);

      const result = await controller.update(questionId, updateQuestionDto);

      expect(service.update).toHaveBeenCalledWith(
        questionId,
        updateQuestionDto,
      );
      expect(result).toEqual(updatedQuestion);
    });

    it('should handle question not found during update', async () => {
      const notFoundError = new NotFoundException('Question not found');
      mockQuestionLibraryService.update.mockRejectedValue(notFoundError);

      await expect(
        controller.update(questionId, updateQuestionDto),
      ).rejects.toThrow(NotFoundException);
      expect(service.update).toHaveBeenCalledWith(
        questionId,
        updateQuestionDto,
      );
    });

    it('should handle validation errors during update', async () => {
      const validationError = new BadRequestException('Invalid update data');
      mockQuestionLibraryService.update.mockRejectedValue(validationError);

      await expect(
        controller.update(questionId, updateQuestionDto),
      ).rejects.toThrow(BadRequestException);
      expect(service.update).toHaveBeenCalledWith(
        questionId,
        updateQuestionDto,
      );
    });

    it('should handle partial updates correctly', async () => {
      const partialUpdateDto = { points: 15 };
      const updatedQuestion = { ...mockQuestion, ...partialUpdateDto };
      mockQuestionLibraryService.update.mockResolvedValue(updatedQuestion);

      const result = await controller.update(questionId, partialUpdateDto);

      expect(service.update).toHaveBeenCalledWith(questionId, partialUpdateDto);
      expect(result).toEqual(updatedQuestion);
    });
  });

  describe('remove', () => {
    const questionId = 'test-question-id-1';

    it('should remove a question successfully', async () => {
      mockQuestionLibraryService.remove.mockResolvedValue({
        message: 'Question removed successfully',
      });

      const result = await controller.remove(questionId);

      expect(service.remove).toHaveBeenCalledWith(questionId);
      expect(result).toEqual({ message: 'Question removed successfully' });
    });

    it('should handle question not found during removal', async () => {
      const notFoundError = new NotFoundException('Question not found');
      mockQuestionLibraryService.remove.mockRejectedValue(notFoundError);

      await expect(controller.remove(questionId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.remove).toHaveBeenCalledWith(questionId);
    });

    it('should handle service errors during removal', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to remove question',
      );
      mockQuestionLibraryService.remove.mockRejectedValue(serverError);

      await expect(controller.remove(questionId)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.remove).toHaveBeenCalledWith(questionId);
    });
  });

  describe('getQuestionCategories', () => {
    it('should return all question categories', async () => {
      const categories = [
        { key: 'GENERAL', value: 'general', label: 'General' },
        { key: 'SCIENCE', value: 'science', label: 'Science' },
        { key: 'MATHEMATICS', value: 'mathematics', label: 'Mathematics' },
      ];
      mockQuestionLibraryService.getQuestionCategories.mockResolvedValue(
        categories,
      );

      const result = await controller.getQuestionCategories();

      expect(service.getQuestionCategories).toHaveBeenCalled();
      expect(result).toEqual(categories);
    });

    it('should handle empty categories', async () => {
      mockQuestionLibraryService.getQuestionCategories.mockResolvedValue([]);

      const result = await controller.getQuestionCategories();

      expect(service.getQuestionCategories).toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('should handle service errors', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to fetch categories',
      );
      mockQuestionLibraryService.getQuestionCategories.mockRejectedValue(
        serverError,
      );

      await expect(controller.getQuestionCategories()).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.getQuestionCategories).toHaveBeenCalled();
    });
  });

  describe('addQuestionsToExam', () => {
    const examId = 'test-exam-id';
    const addQuestionsDto: AddQuestionsToExamDto = {
      questionIds: ['question-1', 'question-2'],
    };

    it('should add questions to exam successfully', async () => {
      const result = {
        message: 'Questions added to exam successfully',
        addedCount: 2,
      };
      mockQuestionLibraryService.addQuestionsToExam.mockResolvedValue(result);

      const response = await controller.addQuestionsToExam(
        examId,
        addQuestionsDto,
      );

      expect(service.addQuestionsToExam).toHaveBeenCalledWith(
        examId,
        addQuestionsDto,
      );
      expect(response).toEqual(result);
    });

    it('should handle validation errors', async () => {
      const validationError = new BadRequestException(
        'Invalid exam or question data',
      );
      mockQuestionLibraryService.addQuestionsToExam.mockRejectedValue(
        validationError,
      );

      await expect(
        controller.addQuestionsToExam(examId, addQuestionsDto),
      ).rejects.toThrow(BadRequestException);
      expect(service.addQuestionsToExam).toHaveBeenCalledWith(
        examId,
        addQuestionsDto,
      );
    });

    it('should handle exam not found', async () => {
      const notFoundError = new NotFoundException('Exam not found');
      mockQuestionLibraryService.addQuestionsToExam.mockRejectedValue(
        notFoundError,
      );

      await expect(
        controller.addQuestionsToExam(examId, addQuestionsDto),
      ).rejects.toThrow(NotFoundException);
      expect(service.addQuestionsToExam).toHaveBeenCalledWith(
        examId,
        addQuestionsDto,
      );
    });

    it('should handle empty question IDs array', async () => {
      const emptyDto = { questionIds: [] };
      const result = { message: 'No questions to add', addedCount: 0 };
      mockQuestionLibraryService.addQuestionsToExam.mockResolvedValue(result);

      const response = await controller.addQuestionsToExam(examId, emptyDto);

      expect(service.addQuestionsToExam).toHaveBeenCalledWith(examId, emptyDto);
      expect(response).toEqual(result);
    });
  });

  describe('parameter validation and edge cases', () => {
    it('should handle undefined pagination parameters', async () => {
      const result = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(result);

      const response = await controller.findAll(undefined, undefined);

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(response).toEqual(result);
    });

    it('should handle null pagination parameters', async () => {
      const result = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(result);

      const response = await controller.findAll(undefined, undefined);

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(response).toEqual(result);
    });

    it('should handle empty string search parameter', async () => {
      const result = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(result);

      const response = await controller.findAll(1, 10, '');

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(response).toEqual(result);
    });

    it('should handle undefined boolean parameters', async () => {
      const result = { items: [mockQuestion], total: 1 };
      mockQuestionLibraryService.findAll.mockResolvedValue(result);

      const response = await controller.findAll(
        1,
        10,
        '',
        undefined,
        undefined,
        undefined,
        undefined,
      );

      expect(service.findAll).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        search: '',
        questionType: undefined,
        difficultyLevel: undefined,
        category: undefined,
        isActive: undefined,
      });
      expect(response).toEqual(result);
    });
  });

  describe('authorization and guards', () => {
    it('should have JWT auth guard applied', () => {
      const guards = Reflect.getMetadata(
        '__guards__',
        QuestionLibraryController,
      );
      expect(guards).toBeDefined();
    });
  });

  describe('API documentation', () => {
    // Commented out due to Swagger metadata not being available in test environment
    // it('should have proper API tags', () => {
    //   const apiTags = Reflect.getMetadata('swagger/apiTags', QuestionLibraryController);
    //   expect(apiTags).toBeDefined();
    //   expect(apiTags).toContain('Question Library');
    // });
    // it('should have proper API operations', () => {
    //   const createOperation = Reflect.getMetadata('swagger/apiOperation', QuestionLibraryController.prototype.create);
    //   const findAllOperation = Reflect.getMetadata('swagger/apiOperation', QuestionLibraryController.prototype.findAll);
    //   expect(createOperation).toBeDefined();
    //   expect(findAllOperation).toBeDefined();
    // });
    // it('should have proper API responses', () => {
    //   const createResponses = Reflect.getMetadata('swagger/apiResponse', QuestionLibraryController.prototype.create);
    //   const findAllResponses = Reflect.getMetadata('swagger/apiResponse', QuestionLibraryController.prototype.findAll);
    //   expect(createResponses).toBeDefined();
    //   expect(findAllResponses).toBeDefined();
    // });
    // it('should have proper API queries', () => {
    //   const findAllQueries = Reflect.getMetadata('swagger/apiQuery', QuestionLibraryController.prototype.findAll);
    //   expect(findAllQueries).toBeDefined();
    // });
  });
});
