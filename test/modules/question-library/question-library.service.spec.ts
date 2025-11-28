import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuestionLibraryService } from '../../../src/modules/question-library/question-library.service';
import {
  QuestionLibrary,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../../../src/modules/question-library/entities/question-library.entity';
import { ExamQuestion } from '../../../src/modules/exams/entities/exam-question.entity';
import { CreateQuestionLibraryDto } from '../../../src/modules/question-library/dto/create-question-library.dto';
import { UpdateQuestionLibraryDto } from '../../../src/modules/question-library/dto/update-question-library.dto';
import { AddQuestionsToExamDto } from '../../../src/modules/question-library/dto/add-questions-to-exam.dto';
import {
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { In } from 'typeorm';

describe('QuestionLibraryService', () => {
  let service: QuestionLibraryService;
  let questionLibraryRepository: Repository<QuestionLibrary>;
  let examQuestionRepository: Repository<ExamQuestion>;

  const mockQuestionLibraryRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
    remove: jest.fn(),
  };

  const mockExamQuestionRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    find: jest.fn(),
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

  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getManyAndCount: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        QuestionLibraryService,
        {
          provide: getRepositoryToken(QuestionLibrary),
          useValue: mockQuestionLibraryRepository,
        },
        {
          provide: getRepositoryToken(ExamQuestion),
          useValue: mockExamQuestionRepository,
        },
      ],
    }).compile();

    service = module.get<QuestionLibraryService>(QuestionLibraryService);
    questionLibraryRepository = module.get<Repository<QuestionLibrary>>(
      getRepositoryToken(QuestionLibrary),
    );
    examQuestionRepository = module.get<Repository<ExamQuestion>>(
      getRepositoryToken(ExamQuestion),
    );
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
      mockQuestionLibraryRepository.create.mockReturnValue(expectedQuestion);
      mockQuestionLibraryRepository.save.mockResolvedValue(expectedQuestion);

      const result = await service.create(createQuestionDto);

      expect(questionLibraryRepository.create).toHaveBeenCalledWith(
        createQuestionDto,
      );
      expect(questionLibraryRepository.save).toHaveBeenCalledWith(
        expectedQuestion,
      );
      expect(result).toEqual(expectedQuestion);
    });

    it('should create question with minimal required fields', async () => {
      const minimalDto = {
        questionText: 'Minimal question?',
        questionType: QuestionType.TRUE_FALSE,
        difficultyLevel: DifficultyLevel.MEDIUM,
        category: QuestionCategory.GENERAL,
        points: 1,
        options: {},
        correctAnswer: { answer: true },
      };
      const expectedQuestion = { ...mockQuestion, ...minimalDto };
      mockQuestionLibraryRepository.create.mockReturnValue(expectedQuestion);
      mockQuestionLibraryRepository.save.mockResolvedValue(expectedQuestion);

      const result = await service.create(
        minimalDto as unknown as CreateQuestionLibraryDto,
      );

      expect(questionLibraryRepository.create).toHaveBeenCalledWith(minimalDto);
      expect(questionLibraryRepository.save).toHaveBeenCalledWith(
        expectedQuestion,
      );
      expect(result).toEqual(expectedQuestion);
    });

    it('should handle database errors during creation', async () => {
      mockQuestionLibraryRepository.create.mockReturnValue(mockQuestion);
      mockQuestionLibraryRepository.save.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.create(createQuestionDto)).rejects.toThrow(
        new InternalServerErrorException(
          'Failed to create question in library',
        ),
      );

      expect(questionLibraryRepository.create).toHaveBeenCalledWith(
        createQuestionDto,
      );
      expect(questionLibraryRepository.save).toHaveBeenCalledWith(mockQuestion);
    });
  });

  describe('findAll', () => {
    it('should return all questions when no filters provided', async () => {
      const allQuestions = [mockQuestion];
      const total = 1;
      mockQuestionLibraryRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getManyAndCount.mockResolvedValue([allQuestions, total]);

      const result = await service.findAll({});

      expect(questionLibraryRepository.createQueryBuilder).toHaveBeenCalledWith(
        'question',
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'question.createdAt',
        'DESC',
      );
      expect(mockQueryBuilder.getManyAndCount).toHaveBeenCalled();
      expect(result).toEqual({ items: allQuestions, total });
    });

    it('should apply pagination correctly', async () => {
      const questions = [mockQuestion];
      const total = 1;
      mockQuestionLibraryRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getManyAndCount.mockResolvedValue([questions, total]);

      const result = await service.findAll({ page: 2, limit: 20 });

      expect(questionLibraryRepository.createQueryBuilder).toHaveBeenCalledWith(
        'question',
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(20);
      expect(result).toEqual({ items: questions, total });
    });

    it('should apply search filter correctly', async () => {
      const questions = [mockQuestion];
      const total = 1;
      mockQuestionLibraryRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getManyAndCount.mockResolvedValue([questions, total]);

      const result = await service.findAll({ search: 'France' });

      expect(questionLibraryRepository.createQueryBuilder).toHaveBeenCalledWith(
        'question',
      );
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'question.questionText ILIKE :search OR question.explanation ILIKE :search',
        { search: '%France%' },
      );
      expect(result).toEqual({ items: questions, total });
    });

    it('should apply question type filter correctly', async () => {
      const questions = [mockQuestion];
      const total = 1;
      mockQuestionLibraryRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getManyAndCount.mockResolvedValue([questions, total]);

      const result = await service.findAll({
        questionType: QuestionType.MULTIPLE_CHOICE,
      });

      expect(questionLibraryRepository.createQueryBuilder).toHaveBeenCalledWith(
        'question',
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'question.questionType = :questionType',
        { questionType: QuestionType.MULTIPLE_CHOICE },
      );
      expect(result).toEqual({ items: questions, total });
    });

    it('should handle "all" filter values correctly', async () => {
      const questions = [mockQuestion];
      const total = 1;
      mockQuestionLibraryRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getManyAndCount.mockResolvedValue([questions, total]);

      const result = await service.findAll({
        questionType: 'all',
        difficultyLevel: 'all',
        category: 'all',
      });

      expect(questionLibraryRepository.createQueryBuilder).toHaveBeenCalledWith(
        'question',
      );
      // Should not call andWhere for "all" values
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual({ items: questions, total });
    });

    it('should handle database errors during fetch', async () => {
      mockQuestionLibraryRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getManyAndCount.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.findAll({})).rejects.toThrow(
        new InternalServerErrorException(
          'Failed to fetch questions from library',
        ),
      );
    });
  });

  describe('findOne', () => {
    it('should return a question when found', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);

      const result = await service.findOne('test-question-id-1');

      expect(questionLibraryRepository.findOne).toHaveBeenCalledWith({
        where: { questionId: 'test-question-id-1' },
      });
      expect(result).toEqual(mockQuestion);
    });

    it('should throw NotFoundException when question not found', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent-id')).rejects.toThrow(
        new NotFoundException('Question not found in library'),
      );
    });

    it('should handle database errors during fetch', async () => {
      mockQuestionLibraryRepository.findOne.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.findOne('test-question-id-1')).rejects.toThrow(
        new InternalServerErrorException(
          'Failed to fetch question from library',
        ),
      );
    });
  });

  describe('update', () => {
    const updateDto: UpdateQuestionLibraryDto = {
      questionText: 'Updated question text',
      points: 10,
    };

    it('should update a question successfully', async () => {
      const updatedQuestion = { ...mockQuestion, ...updateDto };
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);
      mockQuestionLibraryRepository.save.mockResolvedValue(updatedQuestion);

      const result = await service.update('test-question-id-1', updateDto);

      expect(questionLibraryRepository.findOne).toHaveBeenCalledWith({
        where: { questionId: 'test-question-id-1' },
      });
      expect(questionLibraryRepository.save).toHaveBeenCalledWith(
        updatedQuestion,
      );
      expect(result).toEqual(updatedQuestion);
    });

    it('should throw NotFoundException when question not found', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update('non-existent-id', updateDto),
      ).rejects.toThrow(new NotFoundException('Question not found in library'));
    });

    it('should handle database errors during update', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);
      mockQuestionLibraryRepository.save.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        service.update('test-question-id-1', updateDto),
      ).rejects.toThrow(
        new InternalServerErrorException(
          'Failed to update question in library',
        ),
      );
    });
  });

  describe('remove', () => {
    it('should remove a question successfully when not used in exams', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);
      mockExamQuestionRepository.find.mockResolvedValue([]);
      mockQuestionLibraryRepository.remove.mockResolvedValue(undefined);

      await service.remove('test-question-id-1');

      expect(questionLibraryRepository.findOne).toHaveBeenCalledWith({
        where: { questionId: 'test-question-id-1' },
      });
      expect(examQuestionRepository.find).toHaveBeenCalledWith({
        where: { questionLibraryId: 'test-question-id-1' },
      });
      expect(questionLibraryRepository.remove).toHaveBeenCalledWith(
        mockQuestion,
      );
    });

    it('should throw BadRequestException when question is used in exams', async () => {
      const examQuestion = {
        questionId: 'exam-question-1',
        questionLibraryId: 'test-question-id-1',
      };
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);
      mockExamQuestionRepository.find.mockResolvedValue([examQuestion]);

      await expect(service.remove('test-question-id-1')).rejects.toThrow(
        new BadRequestException(
          'Cannot delete question that is being used in exams',
        ),
      );
    });

    it('should throw NotFoundException when question not found', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(null);

      await expect(service.remove('non-existent-id')).rejects.toThrow(
        new NotFoundException('Question not found in library'),
      );
    });

    it('should handle database errors during removal', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);
      mockExamQuestionRepository.find.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.remove('test-question-id-1')).rejects.toThrow(
        new InternalServerErrorException(
          'Failed to delete question from library',
        ),
      );
    });
  });

  describe('addQuestionsToExam', () => {
    const addQuestionsDto: AddQuestionsToExamDto = {
      questionIds: ['question-1', 'question-2'],
      order: 1,
      points: 5,
    };

    const mockExamQuestion: ExamQuestion = {
      questionId: 'exam-question-1',
      examId: 'exam-1',
      questionLibraryId: 'question-1',
      order: 1,
      points: 5,
      exam: {} as any,
      questionLibrary: mockQuestion,
    };

    it('should add questions to exam successfully', async () => {
      const questions = [
        { ...mockQuestion, questionId: 'question-1' },
        { ...mockQuestion, questionId: 'question-2' },
      ];
      const examQuestions = [
        {
          ...mockExamQuestion,
          questionId: 'exam-question-1',
          questionLibraryId: 'question-1',
        },
        {
          ...mockExamQuestion,
          questionId: 'exam-question-2',
          questionLibraryId: 'question-2',
        },
      ];
      mockQuestionLibraryRepository.find.mockResolvedValue(questions);

      // Mock create to return different objects for each call
      mockExamQuestionRepository.create
        .mockReturnValueOnce(examQuestions[0])
        .mockReturnValueOnce(examQuestions[1]);

      mockExamQuestionRepository.save.mockResolvedValue(examQuestions);

      const result = await service.addQuestionsToExam(
        'exam-1',
        addQuestionsDto,
      );

      expect(questionLibraryRepository.find).toHaveBeenCalledWith({
        where: { questionId: In(['question-1', 'question-2']) },
      });
      expect(examQuestionRepository.create).toHaveBeenCalledTimes(2);
      expect(examQuestionRepository.save).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            examId: 'exam-1',
            questionLibraryId: 'question-1',
          }),
          expect.objectContaining({
            examId: 'exam-1',
            questionLibraryId: 'question-2',
          }),
        ]),
      );
      expect(result).toEqual(examQuestions);
    });

    it('should throw BadRequestException when some questions not found', async () => {
      mockQuestionLibraryRepository.find.mockResolvedValue([mockQuestion]); // Only 1 question found

      await expect(
        service.addQuestionsToExam('exam-1', addQuestionsDto),
      ).rejects.toThrow(
        new BadRequestException('Some questions not found in library'),
      );
    });

    it('should handle database errors during addition', async () => {
      mockQuestionLibraryRepository.find.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        service.addQuestionsToExam('exam-1', addQuestionsDto),
      ).rejects.toThrow(
        new InternalServerErrorException('Failed to add questions to exam'),
      );
    });

    it('should use default order and points when not provided', async () => {
      const questions = [{ ...mockQuestion, questionId: 'question-1' }];
      const examQuestions = [mockExamQuestion];
      const dtoWithoutDefaults = { questionIds: ['question-1'] };

      mockQuestionLibraryRepository.find.mockResolvedValue(questions);
      mockExamQuestionRepository.create.mockReturnValue(mockExamQuestion);
      mockExamQuestionRepository.save.mockResolvedValue(examQuestions);

      await service.addQuestionsToExam('exam-1', dtoWithoutDefaults);

      expect(examQuestionRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          examId: 'exam-1',
          questionLibraryId: 'question-1',
          order: 1,
          points: mockQuestion.points,
        }),
      );
    });
  });

  describe('getQuestionCategories', () => {
    it('should return question categories', async () => {
      const result = await service.getQuestionCategories();

      expect(result).toEqual(
        Object.entries(QuestionCategory).map(([key, value]) => ({
          key,
          value,
          label: key
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (l) => l.toUpperCase()),
        })),
      );
    });
  });

  describe('getQuestionsByCategory', () => {
    it('should return questions by category', async () => {
      const questions = [mockQuestion];
      mockQuestionLibraryRepository.find.mockResolvedValue(questions);

      const result = await service.getQuestionsByCategory(
        QuestionCategory.GEOGRAPHY,
      );

      expect(questionLibraryRepository.find).toHaveBeenCalledWith({
        where: { category: QuestionCategory.GEOGRAPHY, isActive: true },
        order: { createdAt: 'DESC' },
      });
      expect(result).toEqual(questions);
    });
  });

  describe('duplicateQuestion', () => {
    it('should duplicate a question successfully', async () => {
      const duplicatedQuestion = {
        ...mockQuestion,
        questionId: 'duplicated-id',
      };
      mockQuestionLibraryRepository.findOne.mockResolvedValue(mockQuestion);
      mockQuestionLibraryRepository.create.mockReturnValue(duplicatedQuestion);
      mockQuestionLibraryRepository.save.mockResolvedValue(duplicatedQuestion);

      const result = await service.duplicateQuestion(
        'test-question-id-1',
        'user-1',
      );

      expect(questionLibraryRepository.findOne).toHaveBeenCalledWith({
        where: { questionId: 'test-question-id-1' },
      });
      expect(questionLibraryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          questionText: `${mockQuestion.questionText} (Copy)`,
          createdBy: 'user-1',
        }),
      );
      expect(result).toEqual(duplicatedQuestion);
    });

    it('should throw NotFoundException when question not found', async () => {
      mockQuestionLibraryRepository.findOne.mockResolvedValue(null);

      await expect(
        service.duplicateQuestion('non-existent-id', 'user-1'),
      ).rejects.toThrow(new NotFoundException('Question not found in library'));
    });
  });
});
