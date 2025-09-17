import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { CourseQuiz } from '../entities/course-quiz.entity';
import {
  CourseQuizAttempt,
  CourseQuizAttemptStatus,
} from '../entities/course-quiz-attempt.entity';
import { CourseQuizQuestionAttempt } from '../entities/course-quiz-question-attempt.entity';
import { QuestionLibrary } from '../../question-library/entities/question-library.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { StartQuizAttemptDto } from '../dto/start-quiz-attempt.dto';
import {
  SubmitQuizAttemptDto,
  QuizQuestionAnswerDto,
} from '../dto/submit-quiz-attempt.dto';
import {
  CourseQuizReviewResponseDto,
  CourseQuizReviewQuestionDto,
} from '../dto/course-quiz-review-response.dto';

@Injectable()
export class CourseQuizAttemptsService {
  constructor(
    @InjectRepository(CourseQuiz)
    private readonly courseQuizRepository: Repository<CourseQuiz>,
    @InjectRepository(CourseQuizAttempt)
    private readonly quizAttemptRepository: Repository<CourseQuizAttempt>,
    @InjectRepository(CourseQuizQuestionAttempt)
    private readonly questionAttemptRepository: Repository<CourseQuizQuestionAttempt>,
    @InjectRepository(QuestionLibrary)
    private readonly questionLibraryRepository: Repository<QuestionLibrary>,
    @InjectRepository(CourseEnrollment)
    private readonly enrollmentRepository: Repository<CourseEnrollment>,
    private readonly dataSource: DataSource,
  ) {}

  async startQuizAttempt(
    userId: string,
    startDto: StartQuizAttemptDto,
  ): Promise<CourseQuizAttempt> {
    const { quizId, metadata } = startDto;

    // Get the quiz
    const quiz = await this.courseQuizRepository.findOne({
      where: { quizId },
      relations: ['course'],
    });

    if (!quiz) {
      throw new NotFoundException('Quiz not found');
    }

    if (quiz.status !== 'published') {
      throw new BadRequestException('Quiz is not published');
    }

    // Check if user is enrolled in the course
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        userId,
        courseId: quiz.courseId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
      },
    });

    if (!enrollment) {
      throw new ForbiddenException(
        'You must be enrolled in this course to take the quiz',
      );
    }

    // Check if user has exceeded max attempts
    const existingAttempts = await this.quizAttemptRepository.count({
      where: { userId, quizId },
    });

    if (existingAttempts >= quiz.maxAttempts) {
      throw new BadRequestException(
        `Maximum attempts (${quiz.maxAttempts}) exceeded`,
      );
    }

    // Check if user has an active attempt
    const activeAttempt = await this.quizAttemptRepository.findOne({
      where: {
        userId,
        quizId,
        status: CourseQuizAttemptStatus.STARTED,
      },
    });

    if (activeAttempt) {
      throw new BadRequestException(
        'You already have an active attempt for this quiz',
      );
    }

    // Create new attempt
    const attempt = this.quizAttemptRepository.create({
      quizId,
      userId,
      attemptNumber: existingAttempts + 1,
      status: CourseQuizAttemptStatus.STARTED,
      startedAt: new Date(),
      metadata,
    });

    return await this.quizAttemptRepository.save(attempt);
  }

  async submitQuizAttempt(
    userId: string,
    submitDto: SubmitQuizAttemptDto,
  ): Promise<CourseQuizAttempt> {
    const { attemptId, answers, metadata } = submitDto;

    // Get the attempt
    const attempt = await this.quizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: ['quiz', 'quiz.course'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    if (
      attempt.status !== CourseQuizAttemptStatus.STARTED &&
      attempt.status !== CourseQuizAttemptStatus.IN_PROGRESS
    ) {
      throw new BadRequestException('Cannot submit completed attempt');
    }

    // Check if attempt has expired
    if (attempt.isExpired) {
      attempt.status = CourseQuizAttemptStatus.EXPIRED;
      await this.quizAttemptRepository.save(attempt);
      throw new BadRequestException('Quiz attempt has expired');
    }

    // Use transaction to ensure data consistency
    return await this.dataSource.transaction(async (manager) => {
      // Save question attempts
      const questionAttempts: CourseQuizQuestionAttempt[] = [];

      for (const answer of answers) {
        const question = await manager.findOne(QuestionLibrary, {
          where: { questionId: answer.questionLibraryId },
        });

        if (!question) {
          throw new NotFoundException(
            `Question ${answer.questionLibraryId} not found`,
          );
        }

        // Check if answer is correct
        const isCorrect = this.checkAnswer(question, answer.userAnswer);
        const pointsEarned = isCorrect ? question.points : 0;

        const questionAttempt = manager.create(CourseQuizQuestionAttempt, {
          attemptId,
          questionLibraryId: answer.questionLibraryId,
          order: answer.order,
          userAnswer: answer.userAnswer,
          isCorrect,
          pointsEarned,
          pointsPossible: question.points,
          timeSpent: answer.timeSpent,
        });

        questionAttempts.push(questionAttempt);
      }

      await manager.save(CourseQuizQuestionAttempt, questionAttempts);

      // Calculate total score
      const totalPointsEarned = questionAttempts.reduce(
        (sum, qa) => sum + qa.pointsEarned,
        0,
      );
      const totalPointsPossible = questionAttempts.reduce(
        (sum, qa) => sum + qa.pointsPossible,
        0,
      );
      const percentage =
        totalPointsPossible > 0
          ? (totalPointsEarned / totalPointsPossible) * 100
          : 0;
      const passed = percentage >= attempt.quiz.passingScore;

      // Calculate time spent
      const timeSpent = Math.floor(
        (Date.now() - attempt.startedAt.getTime()) / (1000 * 60),
      );

      // Update attempt
      attempt.status = CourseQuizAttemptStatus.SUBMITTED;
      attempt.submittedAt = new Date();
      attempt.score = totalPointsEarned;
      attempt.percentage = percentage;
      attempt.passed = passed;
      attempt.timeSpent = timeSpent;
      attempt.metadata = { ...attempt.metadata, ...metadata };

      return await manager.save(CourseQuizAttempt, attempt);
    });
  }

  async getQuizAttempt(
    attemptId: string,
    userId: string,
  ): Promise<CourseQuizAttempt> {
    const attempt = await this.quizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: [
        'quiz',
        'quiz.course',
        'questionAttempts',
        'questionAttempts.question',
      ],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    return attempt;
  }

  async getUserQuizAttempts(
    userId: string,
    quizId?: string,
  ): Promise<CourseQuizAttempt[]> {
    const where: any = { userId };
    if (quizId) {
      where.quizId = quizId;
    }

    return await this.quizAttemptRepository.find({
      where,
      relations: ['quiz', 'quiz.course'],
      order: { startedAt: 'DESC' },
    });
  }

  async getCourseQuizAttempts(
    courseId: string,
    userId?: string,
  ): Promise<CourseQuizAttempt[]> {
    const where: any = { quiz: { courseId } };
    if (userId) {
      where.userId = userId;
    }

    return await this.quizAttemptRepository.find({
      where,
      relations: ['quiz', 'user'],
      order: { startedAt: 'DESC' },
    });
  }

  async getQuizReview(
    attemptId: string,
    userId: string,
  ): Promise<CourseQuizReviewResponseDto> {
    // Get the quiz attempt with all related data
    const attempt = await this.quizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: [
        'quiz',
        'quiz.course',
        'questionAttempts',
        'questionAttempts.question',
      ],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    // Check if quiz is submitted (completed)
    if (attempt.status !== CourseQuizAttemptStatus.SUBMITTED) {
      throw new BadRequestException(
        'Quiz review is only available for submitted quizzes',
      );
    }

    // Sort question attempts by order and create review questions
    const sortedQuestionAttempts = attempt.questionAttempts.sort(
      (a, b) => a.order - b.order,
    );

    const reviewQuestions: CourseQuizReviewQuestionDto[] =
      sortedQuestionAttempts.map((questionAttempt) => {
        const question = questionAttempt.question;

        return {
          questionId: question.questionId,
          order: questionAttempt.order,
          questionText: question.questionText,
          questionType: question.questionType,
          options: question.options,
          maxPoints: questionAttempt.pointsPossible,
          pointsEarned: questionAttempt.pointsEarned || 0,
          userAnswer: questionAttempt.userAnswer || null,
          correctAnswer: question.correctAnswer,
          isCorrect: questionAttempt.isCorrect || false,
          explanation: question.explanation || undefined,
          feedback: questionAttempt.feedback || undefined,
          timeSpent: questionAttempt.timeSpent || 0,
        };
      });

    // Calculate statistics
    const totalQuestions = reviewQuestions.length;
    const correctAnswers = reviewQuestions.filter((q) => q.isCorrect).length;
    const incorrectAnswers = reviewQuestions.filter(
      (q) =>
        !q.isCorrect && q.userAnswer !== null && q.userAnswer !== undefined,
    ).length;
    const unansweredQuestions = reviewQuestions.filter(
      (q) => q.userAnswer === null || q.userAnswer === undefined,
    ).length;

    const maxScore = reviewQuestions.reduce((sum, q) => sum + q.maxPoints, 0);

    // Get total attempts for this quiz by this user
    const totalAttempts = await this.quizAttemptRepository.count({
      where: { quizId: attempt.quizId, userId },
    });

    const remainingAttempts = Math.max(
      0,
      attempt.quiz.maxAttempts - totalAttempts,
    );

    return {
      attemptId: attempt.attemptId,
      quiz: {
        quizId: attempt.quiz.quizId,
        title: attempt.quiz.title,
        description: attempt.quiz.description,
        passingScore: attempt.quiz.passingScore,
        timeLimit: attempt.quiz.timeLimit,
        totalPoints: attempt.quiz.totalPoints,
      },
      course: {
        courseId: attempt.quiz.course?.courseId || '',
        title: attempt.quiz.course?.title || 'Unknown Course',
      },
      attempt: {
        attemptNumber: attempt.attemptNumber,
        startedAt: attempt.startedAt,
        submittedAt: attempt.submittedAt || new Date(),
        timeSpent: attempt.timeSpent || 0,
        status: attempt.status,
        isLate: attempt.isLate,
      },
      results: {
        score: Number(attempt.score) || 0,
        maxScore,
        percentage: Number(attempt.percentage) || 0,
        passed: attempt.passed || false,
        totalQuestions,
        correctAnswers,
        incorrectAnswers,
        unansweredQuestions,
      },
      questions: reviewQuestions,
      nextActions: {
        canRetake: !attempt.passed && remainingAttempts > 0,
        remainingAttempts,
        canViewAnswers: true,
      },
    };
  }

  private checkAnswer(question: QuestionLibrary, userAnswer: any): boolean {
    switch (question.questionType) {
      case 'multiple_choice':
        return userAnswer.answer === question.correctAnswer.answer;

      case 'true_false':
        return userAnswer.answer === question.correctAnswer.answer;

      case 'fill_in_the_blank':
        return (
          userAnswer.answer?.toLowerCase().trim() ===
          question.correctAnswer.answer?.toLowerCase().trim()
        );

      case 'numerical':
        return (
          parseFloat(userAnswer.answer) ===
          parseFloat(question.correctAnswer.answer)
        );

      case 'matching':
        return (
          JSON.stringify(userAnswer.matches) ===
          JSON.stringify(question.correctAnswer.matches)
        );

      case 'essay':
      case 'short_answer':
        // For essay and short answer, we'll need manual grading
        return false;

      default:
        return false;
    }
  }
}
