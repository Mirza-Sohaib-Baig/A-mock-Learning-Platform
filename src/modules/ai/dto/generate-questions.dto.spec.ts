import { validate } from 'class-validator';
import { plainToClass } from 'class-transformer';
import {
  GenerateQuestionsDto,
  QuestionSuggestionDto,
  GenerateQuestionsResponseDto,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from './generate-questions.dto';

describe('GenerateQuestionsDto', () => {
  const validUUID = '550e8400-e29b-41d4-a716-446655440000';

  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when courseName is missing', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when courseName is empty', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: '',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when courseId is missing', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when courseId is empty', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: '',
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when questionType is missing', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isEnum).toBeDefined();
    });

    it('should fail validation when questionType is invalid', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: 'invalid_type',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isEnum).toBeDefined();
    });

    it('should fail validation when difficulty is missing', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when difficulty is invalid', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: 'invalid_difficulty',
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isEnum).toBeDefined();
    });

    it('should fail validation when category is missing', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when category is invalid', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: 'invalid_category',
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isEnum).toBeDefined();
    });

    it('should fail validation when numberOfQuestions is missing', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when numberOfQuestions is not a number', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 'not_a_number',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1); // Only number validation error since UUID is valid
      expect(errors[0].constraints?.isInt).toBeDefined();
    });

    it('should fail validation when numberOfQuestions is below minimum', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 0,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.min).toBeDefined();
    });

    it('should fail validation when numberOfQuestions is above maximum', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 11,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.max).toBeDefined();
    });

    it('should pass validation with minimum numberOfQuestions', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 1,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with maximum numberOfQuestions', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 10,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });

  describe('all question types', () => {
    it('should validate multiple_choice question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate true_false question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.TRUE_FALSE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate essay question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.ESSAY,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate short_answer question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.SHORT_ANSWER,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate matching question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MATCHING,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate fill_in_the_blank question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.FILL_IN_THE_BLANK,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate numerical question type', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.NUMERICAL,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });

  describe('all difficulty levels', () => {
    it('should validate easy difficulty', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.EASY,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate medium difficulty', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should validate hard difficulty', async () => {
      const dto = plainToClass(GenerateQuestionsDto, {
        courseName: 'Test Course',
        courseId: validUUID,
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.HARD,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 3,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });

  describe('all categories', () => {
    const categories = [
      QuestionCategory.GENERAL,
      QuestionCategory.SCIENCE,
      QuestionCategory.MATHEMATICS,
      QuestionCategory.PROGRAMMING,
      QuestionCategory.LITERATURE,
      QuestionCategory.HISTORY,
      QuestionCategory.GEOGRAPHY,
      QuestionCategory.PHYSICS,
      QuestionCategory.CHEMISTRY,
      QuestionCategory.BIOLOGY,
      QuestionCategory.COMPUTER_SCIENCE,
      QuestionCategory.BUSINESS,
      QuestionCategory.ECONOMICS,
      QuestionCategory.PSYCHOLOGY,
      QuestionCategory.SOCIOLOGY,
      QuestionCategory.OTHER,
    ];

    categories.forEach((category) => {
      it(`should validate ${category} category`, async () => {
        const dto = plainToClass(GenerateQuestionsDto, {
          courseName: 'Test Course',
          courseId: validUUID,
          questionType: QuestionType.MULTIPLE_CHOICE,
          difficulty: DifficultyLevel.MEDIUM,
          category,
          numberOfQuestions: 3,
        });

        const errors = await validate(dto);
        expect(errors).toHaveLength(0);
      });
    });
  });
});

describe('QuestionSuggestionDto', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: {
          A: 'Writing code',
          B: 'Reading books',
          C: 'Watching videos',
          D: 'Playing games',
        },
        correctAnswer: 'A',
        explanation: 'Programming is the process of writing code.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with null options for non-multiple choice questions', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'Explain the concept of recursion.',
        options: null,
        correctAnswer: 'Recursion is when a function calls itself...',
        explanation:
          'Recursion allows functions to solve problems by breaking them into smaller sub-problems.',
        difficulty: DifficultyLevel.HARD,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when question is missing', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: 'This is an explanation.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when question is empty', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: '',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: 'This is an explanation.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when correctAnswer is missing', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        explanation: 'This is an explanation.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when correctAnswer is empty', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: '',
        explanation: 'This is an explanation.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when explanation is missing', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when explanation is empty', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: '',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when difficulty is missing', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: 'This is an explanation.',
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when difficulty is empty', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: 'This is an explanation.',
        difficulty: '',
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when category is missing', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: 'This is an explanation.',
        difficulty: DifficultyLevel.MEDIUM,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when category is empty', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: { A: 'Option A' },
        correctAnswer: 'A',
        explanation: 'This is an explanation.',
        difficulty: DifficultyLevel.MEDIUM,
        category: '',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });
  });

  describe('options validation', () => {
    it('should pass validation with valid options object', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: {
          A: 'Writing code',
          B: 'Reading books',
          C: 'Watching videos',
          D: 'Playing games',
        },
        correctAnswer: 'A',
        explanation: 'Programming is the process of writing code.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with empty options object', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: {},
        correctAnswer: 'A',
        explanation: 'Programming is the process of writing code.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with null options', async () => {
      const dto = plainToClass(QuestionSuggestionDto, {
        question: 'What is programming?',
        options: null,
        correctAnswer: 'A',
        explanation: 'Programming is the process of writing code.',
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });
  });
});

describe('GenerateQuestionsResponseDto', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [
          {
            question: 'What is programming?',
            options: { A: 'Writing code', B: 'Reading books' },
            correctAnswer: 'A',
            explanation: 'Programming is the process of writing code.',
            difficulty: DifficultyLevel.MEDIUM,
            category: QuestionCategory.PROGRAMMING,
          },
        ],
        totalGenerated: 1,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with empty suggestions array', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [],
        totalGenerated: 0,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when suggestions is missing', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        totalGenerated: 1,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when totalGenerated is missing', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [
          {
            question: 'What is programming?',
            options: { A: 'Writing code', B: 'Reading books' },
            correctAnswer: 'A',
            explanation: 'Programming is the process of writing code.',
            difficulty: DifficultyLevel.MEDIUM,
            category: QuestionCategory.PROGRAMMING,
          },
        ],
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isNotEmpty).toBeDefined();
    });

    it('should fail validation when totalGenerated is not a number', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [
          {
            question: 'What is programming?',
            options: { A: 'Writing code', B: 'Reading books' },
            correctAnswer: 'A',
            explanation: 'Programming is the process of writing code.',
            difficulty: DifficultyLevel.MEDIUM,
            category: QuestionCategory.PROGRAMMING,
          },
        ],
        totalGenerated: 'not_a_number',
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.isInt).toBeDefined();
    });

    it('should fail validation when totalGenerated is negative', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [
          {
            question: 'What is programming?',
            options: { A: 'Writing code', B: 'Reading books' },
            correctAnswer: 'A',
            explanation: 'Programming is the process of writing code.',
            difficulty: DifficultyLevel.MEDIUM,
            category: QuestionCategory.PROGRAMMING,
          },
        ],
        totalGenerated: -1,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      expect(errors[0].constraints?.min).toBeDefined();
    });
  });

  describe('suggestions validation', () => {
    it('should validate suggestions array with valid items', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [
          {
            question: 'What is programming?',
            options: { A: 'Writing code', B: 'Reading books' },
            correctAnswer: 'A',
            explanation: 'Programming is the process of writing code.',
            difficulty: DifficultyLevel.MEDIUM,
            category: QuestionCategory.PROGRAMMING,
          },
          {
            question: 'What is a variable?',
            options: { A: 'A container for data', B: 'A type of function' },
            correctAnswer: 'A',
            explanation: 'A variable is a container that stores data values.',
            difficulty: DifficultyLevel.EASY,
            category: QuestionCategory.PROGRAMMING,
          },
        ],
        totalGenerated: 2,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when suggestions contain invalid items', async () => {
      const dto = plainToClass(GenerateQuestionsResponseDto, {
        suggestions: [
          {
            question: 'What is programming?',
            options: { A: 'Writing code', B: 'Reading books' },
            correctAnswer: 'A',
            explanation: 'Programming is the process of writing code.',
            difficulty: DifficultyLevel.MEDIUM,
            category: QuestionCategory.PROGRAMMING,
          },
          {
            // Missing required fields - this should cause validation to fail
            question: '', // Empty question should fail @IsNotEmpty
          },
        ],
        totalGenerated: 2,
      });

      const errors = await validate(dto);
      expect(errors).toHaveLength(1);
      // The error is in the suggestions array, so check the children
      expect(errors[0].children).toBeDefined();
      expect(errors[0].children?.length).toBeGreaterThan(0);
      // Check that the nested validation caught the invalid item
      const nestedErrors = errors[0].children?.[0]?.children || [];
      expect(nestedErrors.length).toBeGreaterThan(0);
      expect(nestedErrors.some((e) => e.constraints?.isNotEmpty)).toBeTruthy();
    });
  });
});

describe('Enums', () => {
  describe('QuestionType', () => {
    it('should have all required question types', () => {
      expect(QuestionType.MULTIPLE_CHOICE).toBe('multiple_choice');
      expect(QuestionType.TRUE_FALSE).toBe('true_false');
      expect(QuestionType.ESSAY).toBe('essay');
      expect(QuestionType.SHORT_ANSWER).toBe('short_answer');
      expect(QuestionType.MATCHING).toBe('matching');
      expect(QuestionType.FILL_IN_THE_BLANK).toBe('fill_in_the_blank');
      expect(QuestionType.NUMERICAL).toBe('numerical');
    });

    it('should have exactly 7 question types', () => {
      const questionTypes = Object.values(QuestionType);
      expect(questionTypes).toHaveLength(7);
    });
  });

  describe('DifficultyLevel', () => {
    it('should have all required difficulty levels', () => {
      expect(DifficultyLevel.EASY).toBe('easy');
      expect(DifficultyLevel.MEDIUM).toBe('medium');
      expect(DifficultyLevel.HARD).toBe('hard');
    });

    it('should have exactly 3 difficulty levels', () => {
      const difficultyLevels = Object.values(DifficultyLevel);
      expect(difficultyLevels).toHaveLength(3);
    });
  });

  describe('QuestionCategory', () => {
    it('should have all required categories', () => {
      expect(QuestionCategory.GENERAL).toBe('general');
      expect(QuestionCategory.SCIENCE).toBe('science');
      expect(QuestionCategory.MATHEMATICS).toBe('mathematics');
      expect(QuestionCategory.PROGRAMMING).toBe('programming');
      expect(QuestionCategory.LITERATURE).toBe('literature');
      expect(QuestionCategory.HISTORY).toBe('history');
      expect(QuestionCategory.GEOGRAPHY).toBe('geography');
      expect(QuestionCategory.PHYSICS).toBe('physics');
      expect(QuestionCategory.CHEMISTRY).toBe('chemistry');
      expect(QuestionCategory.BIOLOGY).toBe('biology');
      expect(QuestionCategory.COMPUTER_SCIENCE).toBe('computer_science');
      expect(QuestionCategory.BUSINESS).toBe('business');
      expect(QuestionCategory.ECONOMICS).toBe('economics');
      expect(QuestionCategory.PSYCHOLOGY).toBe('psychology');
      expect(QuestionCategory.SOCIOLOGY).toBe('sociology');
      expect(QuestionCategory.OTHER).toBe('other');
    });

    it('should have exactly 16 categories', () => {
      const categories = Object.values(QuestionCategory);
      expect(categories).toHaveLength(16);
    });
  });
});
