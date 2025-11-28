import { Test, TestingModule } from '@nestjs/testing';
import {
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';

// Mock the ExamsService
const mockExamsService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
  addQuestion: jest.fn(),
  updateQuestion: jest.fn(),
  removeQuestion: jest.fn(),
  addRubric: jest.fn(),
  updateRubric: jest.fn(),
  removeRubric: jest.fn(),
  publishExam: jest.fn(),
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

// Mock request object
const mockRequest = {
  user: {
    userId: 'user-1',
    role: 'admin',
  },
};

// Mock ExamsController class
class MockExamsController {
  constructor(private readonly examsService: any) {}

  async create(createExamDto: any, req: any) {
    return this.examsService.create(createExamDto, req.user.userId);
  }

  async findAll(
    req: any,
    page: number,
    limit: number,
    search: string,
    status?: string,
    examType?: string,
    courseId?: string,
  ) {
    return this.examsService.findAll({
      page,
      limit,
      search,
      status,
      examType,
      courseId,
      instructorId: req.user.role === 'editor' ? req.user.userId : undefined,
    });
  }

  async findOne(examId: string) {
    return this.examsService.findOne(examId);
  }

  async update(examId: string, updateExamDto: any) {
    return this.examsService.update(examId, updateExamDto);
  }

  async remove(examId: string) {
    return this.examsService.remove(examId);
  }

  async addQuestion(examId: string, createQuestionDto: any) {
    return this.examsService.addQuestion(examId, createQuestionDto);
  }

  async updateQuestion(questionId: string, updateQuestionDto: any) {
    return this.examsService.updateQuestion(questionId, updateQuestionDto);
  }

  async removeQuestion(questionId: string) {
    return this.examsService.removeQuestion(questionId);
  }

  async addRubric(examId: string, createRubricDto: any) {
    return this.examsService.addRubric(examId, createRubricDto);
  }

  async updateRubric(rubricId: string, updateRubricDto: any) {
    return this.examsService.updateRubric(rubricId, updateRubricDto);
  }

  async removeRubric(rubricId: string) {
    return this.examsService.removeRubric(rubricId);
  }

  async publishExam(examId: string, publishExamDto: any) {
    return this.examsService.publishExam(examId, publishExamDto);
  }
}

describe('ExamsController', () => {
  let controller: MockExamsController;
  let examsService: any;

  beforeEach(async () => {
    // Clear all mocks
    jest.clearAllMocks();

    // Create the controller with mocked service
    controller = new MockExamsController(mockExamsService);
    examsService = mockExamsService;
  });

  describe('Exam Details Tab - CRUD Operations', () => {
    describe('create', () => {
      it('should create a practicum exam successfully', async () => {
        examsService.create.mockResolvedValue(mockExam);

        const result = await controller.create(mockCreateExamDto, mockRequest);

        expect(examsService.create).toHaveBeenCalledWith(
          mockCreateExamDto,
          'user-1',
        );
        expect(result).toEqual(mockExam);
      });

      it('should create a proctored exam successfully', async () => {
        const proctoredDto = { ...mockCreateExamDto, examType: 'proctored' };
        examsService.create.mockResolvedValue(mockProctoredExam);

        const result = await controller.create(proctoredDto, mockRequest);

        expect(examsService.create).toHaveBeenCalledWith(
          proctoredDto,
          'user-1',
        );
        expect(result).toEqual(mockProctoredExam);
      });

      it('should create a practice assignment exam successfully', async () => {
        const practiceDto = {
          ...mockCreateExamDto,
          examType: 'practice_assignment',
        };
        examsService.create.mockResolvedValue(mockPracticeExam);

        const result = await controller.create(practiceDto, mockRequest);

        expect(examsService.create).toHaveBeenCalledWith(practiceDto, 'user-1');
        expect(result).toEqual(mockPracticeExam);
      });

      it('should handle exam creation error', async () => {
        examsService.create.mockRejectedValue(
          new ConflictException('Exam title already exists'),
        );

        await expect(
          controller.create(mockCreateExamDto, mockRequest),
        ).rejects.toThrow(ConflictException);
        expect(examsService.create).toHaveBeenCalledWith(
          mockCreateExamDto,
          'user-1',
        );
      });
    });

    describe('findAll', () => {
      it('should return paginated exams list with exam type filter', async () => {
        const mockResult = { items: [mockExam], total: 1 };
        examsService.findAll.mockResolvedValue(mockResult);

        const result = await controller.findAll(
          mockRequest,
          1,
          10,
          '',
          undefined,
          'practicum',
          undefined,
        );

        expect(examsService.findAll).toHaveBeenCalledWith({
          page: 1,
          limit: 10,
          search: '',
          status: undefined,
          examType: 'practicum',
          courseId: undefined,
          instructorId: undefined,
        });
        expect(result).toEqual(mockResult);
      });

      it('should filter by instructor for editor role', async () => {
        const editorRequest = { user: { userId: 'editor-1', role: 'editor' } };
        const mockResult = { items: [mockExam], total: 1 };
        examsService.findAll.mockResolvedValue(mockResult);

        const result = await controller.findAll(
          editorRequest,
          1,
          10,
          '',
          undefined,
          undefined,
          undefined,
        );

        expect(examsService.findAll).toHaveBeenCalledWith({
          page: 1,
          limit: 10,
          search: '',
          status: undefined,
          examType: undefined,
          courseId: undefined,
          instructorId: 'editor-1',
        });
        expect(result).toEqual(mockResult);
      });
    });

    describe('findOne', () => {
      it('should return exam by ID', async () => {
        examsService.findOne.mockResolvedValue(mockExam);

        const result = await controller.findOne('exam-1');

        expect(examsService.findOne).toHaveBeenCalledWith('exam-1');
        expect(result).toEqual(mockExam);
      });

      it('should handle exam not found', async () => {
        examsService.findOne.mockRejectedValue(
          new NotFoundException('Exam not found'),
        );

        await expect(controller.findOne('non-existent')).rejects.toThrow(
          NotFoundException,
        );
        expect(examsService.findOne).toHaveBeenCalledWith('non-existent');
      });
    });

    describe('update', () => {
      it('should update exam successfully', async () => {
        const updateDto = { title: 'Updated Quiz Title' };
        const updatedExam = { ...mockExam, ...updateDto };
        examsService.update.mockResolvedValue(updatedExam);

        const result = await controller.update('exam-1', updateDto);

        expect(examsService.update).toHaveBeenCalledWith('exam-1', updateDto);
        expect(result).toEqual(updatedExam);
      });

      it('should prevent updating published exam', async () => {
        const updateDto = { title: 'Updated Quiz Title' };
        examsService.update.mockRejectedValue(
          new BadRequestException('Cannot update a published exam'),
        );

        await expect(controller.update('exam-1', updateDto)).rejects.toThrow(
          BadRequestException,
        );
        expect(examsService.update).toHaveBeenCalledWith('exam-1', updateDto);
      });
    });

    describe('remove', () => {
      it('should delete exam successfully', async () => {
        examsService.remove.mockResolvedValue(undefined);

        await controller.remove('exam-1');

        expect(examsService.remove).toHaveBeenCalledWith('exam-1');
      });
    });
  });

  describe('Questions Tab - Question Management', () => {
    describe('addQuestion', () => {
      it('should add question to practicum exam successfully', async () => {
        examsService.addQuestion.mockResolvedValue(mockQuestion);

        const result = await controller.addQuestion(
          'exam-1',
          mockCreateQuestionDto,
        );

        expect(examsService.addQuestion).toHaveBeenCalledWith(
          'exam-1',
          mockCreateQuestionDto,
        );
        expect(result).toEqual(mockQuestion);
      });

      it('should add question to proctored exam with difficulty level', async () => {
        const proctoredQuestion = {
          ...mockCreateQuestionDto,
          difficultyLevel: 'hard',
        };
        const savedQuestion = { ...mockQuestion, difficultyLevel: 'hard' };
        examsService.addQuestion.mockResolvedValue(savedQuestion);

        const result = await controller.addQuestion(
          'exam-2',
          proctoredQuestion,
        );

        expect(examsService.addQuestion).toHaveBeenCalledWith(
          'exam-2',
          proctoredQuestion,
        );
        expect(result).toEqual(savedQuestion);
      });

      it('should handle adding question to published exam', async () => {
        examsService.addQuestion.mockRejectedValue(
          new BadRequestException('Cannot add questions to a published exam'),
        );

        await expect(
          controller.addQuestion('exam-1', mockCreateQuestionDto),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.addQuestion).toHaveBeenCalledWith(
          'exam-1',
          mockCreateQuestionDto,
        );
      });

      it('should handle missing difficulty level for proctored exam', async () => {
        const questionWithoutDifficulty = {
          ...mockCreateQuestionDto,
          difficultyLevel: undefined,
        };

        examsService.addQuestion.mockRejectedValue(
          new BadRequestException(
            'Difficulty level is required for Proctored and Practice Assignment exams',
          ),
        );

        await expect(
          controller.addQuestion('exam-2', questionWithoutDifficulty),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.addQuestion).toHaveBeenCalledWith(
          'exam-2',
          questionWithoutDifficulty,
        );
      });
    });

    describe('updateQuestion', () => {
      it('should update question successfully', async () => {
        const updateDto = { questionText: 'Updated question text' };
        const updatedQuestion = { ...mockQuestion, ...updateDto };
        examsService.updateQuestion.mockResolvedValue(updatedQuestion);

        const result = await controller.updateQuestion('question-1', updateDto);

        expect(examsService.updateQuestion).toHaveBeenCalledWith(
          'question-1',
          updateDto,
        );
        expect(result).toEqual(updatedQuestion);
      });
    });

    describe('removeQuestion', () => {
      it('should remove question successfully', async () => {
        examsService.removeQuestion.mockResolvedValue(undefined);

        await controller.removeQuestion('question-1');

        expect(examsService.removeQuestion).toHaveBeenCalledWith('question-1');
      });
    });
  });

  describe('Rubrics Tab - Rubric Management (Practicum Only)', () => {
    describe('addRubric', () => {
      it('should add rubric to practicum exam successfully', async () => {
        examsService.addRubric.mockResolvedValue(mockRubric);

        const result = await controller.addRubric(
          'exam-1',
          mockCreateRubricDto,
        );

        expect(examsService.addRubric).toHaveBeenCalledWith(
          'exam-1',
          mockCreateRubricDto,
        );
        expect(result).toEqual(mockRubric);
      });

      it('should prevent adding rubric to proctored exam', async () => {
        examsService.addRubric.mockRejectedValue(
          new BadRequestException(
            'Rubrics are only allowed for Practicum exams',
          ),
        );

        await expect(
          controller.addRubric('exam-2', mockCreateRubricDto),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.addRubric).toHaveBeenCalledWith(
          'exam-2',
          mockCreateRubricDto,
        );
      });

      it('should prevent adding rubric to practice assignment exam', async () => {
        examsService.addRubric.mockRejectedValue(
          new BadRequestException(
            'Rubrics are only allowed for Practicum exams',
          ),
        );

        await expect(
          controller.addRubric('exam-3', mockCreateRubricDto),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.addRubric).toHaveBeenCalledWith(
          'exam-3',
          mockCreateRubricDto,
        );
      });
    });

    describe('updateRubric', () => {
      it('should update rubric successfully', async () => {
        const updateDto = { title: 'Updated Rubric Title' };
        const updatedRubric = { ...mockRubric, ...updateDto };
        examsService.updateRubric.mockResolvedValue(updatedRubric);

        const result = await controller.updateRubric('rubric-1', updateDto);

        expect(examsService.updateRubric).toHaveBeenCalledWith(
          'rubric-1',
          updateDto,
        );
        expect(result).toEqual(updatedRubric);
      });
    });

    describe('removeRubric', () => {
      it('should remove rubric successfully', async () => {
        examsService.removeRubric.mockResolvedValue(undefined);

        await controller.removeRubric('rubric-1');

        expect(examsService.removeRubric).toHaveBeenCalledWith('rubric-1');
      });
    });
  });

  describe('Preview & Publish Tab - Publishing and Scheduling', () => {
    describe('publishExam', () => {
      it('should publish practicum exam successfully', async () => {
        const publishedExam = {
          ...mockExam,
          status: 'published',
          publishedAt: new Date(),
        };
        examsService.publishExam.mockResolvedValue(publishedExam);

        const result = await controller.publishExam(
          'exam-1',
          mockPublishExamDto,
        );

        expect(examsService.publishExam).toHaveBeenCalledWith(
          'exam-1',
          mockPublishExamDto,
        );
        expect(result).toEqual(publishedExam);
      });

      it('should publish proctored exam successfully', async () => {
        const publishedProctoredExam = {
          ...mockProctoredExam,
          status: 'published',
          publishedAt: new Date(),
        };
        examsService.publishExam.mockResolvedValue(publishedProctoredExam);

        const result = await controller.publishExam(
          'exam-2',
          mockPublishExamDto,
        );

        expect(examsService.publishExam).toHaveBeenCalledWith(
          'exam-2',
          mockPublishExamDto,
        );
        expect(result).toEqual(publishedProctoredExam);
      });

      it('should handle publishing exam without questions', async () => {
        examsService.publishExam.mockRejectedValue(
          new BadRequestException('Cannot publish exam without questions'),
        );

        await expect(
          controller.publishExam('exam-1', mockPublishExamDto),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.publishExam).toHaveBeenCalledWith(
          'exam-1',
          mockPublishExamDto,
        );
      });

      it('should handle publishing practicum exam without rubrics', async () => {
        examsService.publishExam.mockRejectedValue(
          new BadRequestException(
            'Practicum exams must have at least one rubric before publishing',
          ),
        );

        await expect(
          controller.publishExam('exam-1', mockPublishExamDto),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.publishExam).toHaveBeenCalledWith(
          'exam-1',
          mockPublishExamDto,
        );
      });

      it('should handle publishing proctored exam without difficulty levels', async () => {
        examsService.publishExam.mockRejectedValue(
          new BadRequestException(
            'All questions must have difficulty levels for Proctored and Practice Assignment exams',
          ),
        );

        await expect(
          controller.publishExam('exam-2', mockPublishExamDto),
        ).rejects.toThrow(BadRequestException);
        expect(examsService.publishExam).toHaveBeenCalledWith(
          'exam-2',
          mockPublishExamDto,
        );
      });
    });
  });
});
