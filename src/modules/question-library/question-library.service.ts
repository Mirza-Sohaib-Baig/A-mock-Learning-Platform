import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  QuestionLibrary,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from './entities/question-library.entity';
import { CreateQuestionLibraryDto } from './dto/create-question-library.dto';
import { UpdateQuestionLibraryDto } from './dto/update-question-library.dto';
import { AddQuestionsToExamDto } from './dto/add-questions-to-exam.dto';
import { ExamQuestion } from '../exams/entities/exam-question.entity';

@Injectable()
export class QuestionLibraryService {
  private readonly logger = new Logger(QuestionLibraryService.name);

  constructor(
    @InjectRepository(QuestionLibrary)
    private readonly questionLibraryRepository: Repository<QuestionLibrary>,
    @InjectRepository(ExamQuestion)
    private readonly examQuestionRepository: Repository<ExamQuestion>,
  ) {}

  async create(
    createQuestionLibraryDto: CreateQuestionLibraryDto,
    userId?: string,
  ): Promise<QuestionLibrary> {
    try {
      const question = this.questionLibraryRepository.create({
        ...createQuestionLibraryDto,
        createdBy: userId,
      });

      return await this.questionLibraryRepository.save(question);
    } catch (error) {
      this.logger.error(
        `Failed to create question in library: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to create question in library',
      );
    }
  }

  async findAll(params: {
    page?: number;
    limit?: number;
    search?: string;
    questionType?: QuestionType | 'all';
    difficultyLevel?: DifficultyLevel | 'all';
    category?: QuestionCategory | 'all';
    isActive?: boolean;
  }): Promise<{ items: QuestionLibrary[]; total: number }> {
    try {
      const {
        page = 1,
        limit = 10,
        search = '',
        questionType,
        difficultyLevel,
        category,
        isActive,
      } = params;

      const skip = (page - 1) * limit;

      const queryBuilder =
        this.questionLibraryRepository.createQueryBuilder('question');

      // Search functionality
      if (search) {
        queryBuilder.where(
          'question.questionText ILIKE :search OR question.explanation ILIKE :search',
          { search: `%${search}%` },
        );
      }

      // Filter by question type - support "all"
      if (questionType && questionType !== 'all') {
        queryBuilder.andWhere('question.questionType = :questionType', {
          questionType,
        });
      }

      // Filter by difficulty level - support "all"
      if (difficultyLevel && difficultyLevel !== 'all') {
        queryBuilder.andWhere('question.difficultyLevel = :difficultyLevel', {
          difficultyLevel,
        });
      }

      // Filter by category - support "all"
      if (category && category !== 'all') {
        queryBuilder.andWhere('question.category = :category', { category });
      }

      // Filter by active status
      if (isActive !== undefined) {
        queryBuilder.andWhere('question.isActive = :isActive', { isActive });
      }

      const [items, total] = await queryBuilder
        .skip(skip)
        .take(limit)
        .orderBy('question.createdAt', 'DESC')
        .getManyAndCount();

      return { items, total };
    } catch (error) {
      this.logger.error(
        `Failed to fetch questions from library: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to fetch questions from library',
      );
    }
  }

  async findOne(questionId: string): Promise<QuestionLibrary> {
    try {
      const question = await this.questionLibraryRepository.findOne({
        where: { questionId },
      });

      if (!question) {
        throw new NotFoundException('Question not found in library');
      }

      return question;
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to fetch question from library: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to fetch question from library',
      );
    }
  }

  async update(
    questionId: string,
    updateQuestionLibraryDto: UpdateQuestionLibraryDto,
  ): Promise<QuestionLibrary> {
    try {
      const question = await this.findOne(questionId);

      Object.assign(question, updateQuestionLibraryDto);

      return await this.questionLibraryRepository.save(question);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to update question in library: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to update question in library',
      );
    }
  }

  async remove(questionId: string): Promise<void> {
    try {
      const question = await this.findOne(questionId);

      // Check if question is being used in any exams
      const examQuestions = await this.examQuestionRepository.find({
        where: { questionLibraryId: questionId },
      });

      if (examQuestions.length > 0) {
        throw new BadRequestException(
          'Cannot delete question that is being used in exams',
        );
      }

      await this.questionLibraryRepository.remove(question);
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to delete question from library: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to delete question from library',
      );
    }
  }

  async addQuestionsToExam(
    examId: string,
    addQuestionsDto: AddQuestionsToExamDto,
  ): Promise<ExamQuestion[]> {
    try {
      const { questionIds, order, points } = addQuestionsDto;

      // Verify all questions exist in the library
      const questions = await this.questionLibraryRepository.find({
        where: { questionId: In(questionIds) },
      });

      if (questions.length !== questionIds.length) {
        throw new BadRequestException('Some questions not found in library');
      }

      // Create exam questions from library questions
      const examQuestions: ExamQuestion[] = [];

      for (let i = 0; i < questions.length; i++) {
        const libraryQuestion = questions[i];
        const examQuestion = this.examQuestionRepository.create({
          examId,
          questionLibraryId: libraryQuestion.questionId,
          order: order ? order + i : i + 1,
          points: points || libraryQuestion.points,
        });

        examQuestions.push(examQuestion);
      }

      return await this.examQuestionRepository.save(examQuestions);
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      this.logger.error(
        `Failed to add questions to exam: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to add questions to exam');
    }
  }

  async getQuestionCategories(): Promise<any> {
    try {
      const categories = Object.entries(QuestionCategory).map(
        ([key, value]) => ({
          key,
          value,
          label: key
            .replace(/_/g, ' ')
            .replace(/\b\w/g, (l) => l.toUpperCase()),
        }),
      );

      return categories;
    } catch (error) {
      this.logger.error(
        `Failed to get question categories: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get question categories',
      );
    }
  }

  async getQuestionsByCategory(
    category: QuestionCategory,
  ): Promise<QuestionLibrary[]> {
    try {
      return await this.questionLibraryRepository.find({
        where: { category, isActive: true },
        order: { createdAt: 'DESC' },
      });
    } catch (error) {
      this.logger.error(
        `Failed to get questions by category: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get questions by category',
      );
    }
  }

  async duplicateQuestion(
    questionId: string,
    userId?: string,
  ): Promise<QuestionLibrary> {
    try {
      const originalQuestion = await this.findOne(questionId);

      const duplicatedQuestion = this.questionLibraryRepository.create({
        questionText: `${originalQuestion.questionText} (Copy)`,
        questionType: originalQuestion.questionType,
        difficultyLevel: originalQuestion.difficultyLevel,
        category: originalQuestion.category,
        points: originalQuestion.points,
        options: originalQuestion.options,
        correctAnswer: originalQuestion.correctAnswer,
        explanation: originalQuestion.explanation,
        isRequired: originalQuestion.isRequired,
        isActive: originalQuestion.isActive,
        createdBy: userId,
      });

      return await this.questionLibraryRepository.save(duplicatedQuestion);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to duplicate question: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to duplicate question');
    }
  }
}
