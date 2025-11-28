import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ScormQuizAttempt,
  ScormQuizAttemptStatus,
} from '../entities/scorm-quiz-attempt.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { Course } from '../../courses/entities/course.entity';
import { StartScormQuizAttemptDto } from '../dto/start-scorm-quiz-attempt.dto';
import { CompleteScormQuizAttemptDto } from '../dto/complete-scorm-quiz-attempt.dto';
import {
  ScormQuizReviewResponseDto,
  ScormQuizReviewQuestionDto,
} from '../dto/scorm-quiz-review-response.dto';
import { CoursesService } from '../../courses/services/courses.service';

@Injectable()
export class ScormQuizAttemptsService {
  constructor(
    @InjectRepository(ScormQuizAttempt)
    private readonly scormQuizAttemptRepository: Repository<ScormQuizAttempt>,
    @InjectRepository(CourseEnrollment)
    private readonly enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    private readonly coursesService: CoursesService,
  ) {}

  async startScormQuizAttempt(
    userId: string,
    startDto: StartScormQuizAttemptDto,
  ): Promise<ScormQuizAttempt> {
    const { courseId, lessonSlug, moduleSlug, quizTitle, scoId, metadata } =
      startDto;

    // Check if user is enrolled in the course
    // COMMENTED OUT FOR TESTING AND DEVELOPMENT PURPOSES
    /*
    const enrollment = await this.enrollmentRepository.findOne({
      where: {
        userId,
        courseId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
      },
    });

    if (!enrollment) {
      throw new ForbiddenException('You must be enrolled in this course to take the quiz');
    }
    */

    // Get course to validate manifest structure
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Check if user has an active attempt for this quiz
    // COMMENTED OUT FOR TESTING AND DEVELOPMENT PURPOSES
    /*
    const activeAttempt = await this.scormQuizAttemptRepository.findOne({
      where: {
        userId,
        courseId,
        lessonSlug,
        status: ScormQuizAttemptStatus.STARTED,
      },
    });

    if (activeAttempt) {
      throw new BadRequestException('You already have an active attempt for this quiz');
    }
    */

    // Get attempt number for this user and quiz
    const existingAttempts = await this.scormQuizAttemptRepository.count({
      where: {
        userId,
        courseId,
        lessonSlug,
      },
    });

    // Create new attempt
    const attempt = this.scormQuizAttemptRepository.create({
      courseId,
      userId,
      lessonSlug,
      moduleSlug,
      quizTitle,
      scoId,
      attemptNumber: existingAttempts + 1,
      status: ScormQuizAttemptStatus.STARTED,
      startedAt: new Date(),
      metadata,
    });

    return await this.scormQuizAttemptRepository.save(attempt);
  }

  async completeScormQuizAttempt(
    userId: string,
    completeDto: CompleteScormQuizAttemptDto,
  ): Promise<ScormQuizAttempt> {
    const {
      attemptId,
      score,
      completionThreshold,
      passed,
      timeSpent,
      scormData,
      userResponses,
      metadata,
    } = completeDto;

    // Get the attempt
    const attempt = await this.scormQuizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: ['course'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    if (attempt.status === ScormQuizAttemptStatus.COMPLETED) {
      throw new BadRequestException('Attempt already completed');
    }

    // Calculate score and pass/fail status from user responses if available
    let calculatedScore = score;
    let calculatedPassed = passed;

    if (userResponses && typeof userResponses === 'object') {
      const responseEntries = Object.entries(userResponses);
      if (responseEntries.length > 0) {
        // Validate answers against quiz data
        const validationResults = await this.validateQuizAnswers(
          attempt.courseId,
          attempt.lessonSlug,
          userResponses,
          attempt.quizTitle,
        );

        // Calculate percentage score based on actual validation
        const totalQuestions = validationResults.length;
        const correctAnswers = validationResults.filter(
          (result) => result.isCorrect,
        ).length;
        calculatedScore =
          totalQuestions > 0 ? (correctAnswers / totalQuestions) * 100 : 0;

        // Determine pass/fail based on completion threshold
        const threshold =
          completionThreshold !== undefined
            ? completionThreshold
            : attempt.completionThreshold || 80;
        calculatedPassed = calculatedScore >= threshold;
      }
    }

    // Update attempt with completion data
    attempt.status = ScormQuizAttemptStatus.COMPLETED;
    attempt.completedAt = new Date();
    if (calculatedScore !== undefined) attempt.score = calculatedScore;
    if (completionThreshold !== undefined)
      attempt.completionThreshold = completionThreshold;
    if (calculatedPassed !== undefined) attempt.passed = calculatedPassed;
    if (timeSpent !== undefined) attempt.timeSpent = timeSpent;
    if (scormData !== undefined) attempt.scormData = scormData;
    if (userResponses !== undefined) attempt.userResponses = userResponses;
    if (metadata !== undefined)
      attempt.metadata = { ...attempt.metadata, ...metadata };

    return await this.scormQuizAttemptRepository.save(attempt);
  }

  async getScormQuizAttempt(
    attemptId: string,
    userId: string,
  ): Promise<ScormQuizAttempt> {
    const attempt = await this.scormQuizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: ['course', 'user'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    return attempt;
  }

  async getUserScormQuizAttempts(
    userId: string,
    courseId?: string,
  ): Promise<ScormQuizAttempt[]> {
    const where: any = { userId };
    if (courseId) {
      where.courseId = courseId;
    }

    return await this.scormQuizAttemptRepository.find({
      where,
      relations: ['course'],
      order: { startedAt: 'DESC' },
    });
  }

  async getCourseScormQuizAttempts(
    courseId: string,
    userId?: string,
  ): Promise<ScormQuizAttempt[]> {
    const where: any = { courseId };
    if (userId) {
      where.userId = userId;
    }

    return await this.scormQuizAttemptRepository.find({
      where,
      relations: ['user'],
      order: { startedAt: 'DESC' },
    });
  }

  async getQuizAttemptsByLesson(
    courseId: string,
    lessonSlug: string,
    userId?: string,
  ): Promise<ScormQuizAttempt[]> {
    const where: any = { courseId, lessonSlug };
    if (userId) {
      where.userId = userId;
    }

    return await this.scormQuizAttemptRepository.find({
      where,
      relations: ['user'],
      order: { startedAt: 'DESC' },
    });
  }

  async getQuizStatistics(courseId: string, lessonSlug?: string): Promise<any> {
    const where: any = { courseId };
    if (lessonSlug) {
      where.lessonSlug = lessonSlug;
    }

    const attempts = await this.scormQuizAttemptRepository.find({
      where,
      select: ['score', 'passed', 'timeSpent', 'status'],
    });

    const totalAttempts = attempts.length;
    const completedAttempts = attempts.filter(
      (a) => a.status === ScormQuizAttemptStatus.COMPLETED,
    ).length;
    const passedAttempts = attempts.filter((a) => a.passed).length;
    const averageScore =
      attempts.length > 0
        ? attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attempts.length
        : 0;
    const averageTimeSpent =
      attempts.length > 0
        ? attempts.reduce((sum, a) => sum + (a.timeSpent || 0), 0) /
          attempts.length
        : 0;

    return {
      totalAttempts,
      completedAttempts,
      passedAttempts,
      passRate:
        completedAttempts > 0 ? (passedAttempts / completedAttempts) * 100 : 0,
      averageScore,
      averageTimeSpent,
    };
  }

  async getDebugData(): Promise<any> {
    // Get total count
    const totalAttempts = await this.scormQuizAttemptRepository.count();

    // Get recent attempts
    const recentAttempts = await this.scormQuizAttemptRepository.find({
      order: { createdAt: 'DESC' },
      take: 10,
      relations: ['course'],
    });

    // Get attempts by status
    const attemptsByStatus = await this.scormQuizAttemptRepository
      .createQueryBuilder('attempt')
      .select('attempt.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('attempt.status')
      .getRawMany();

    // Get attempts by user
    const attemptsByUser = await this.scormQuizAttemptRepository
      .createQueryBuilder('attempt')
      .select('attempt.userId', 'userId')
      .addSelect('COUNT(*)', 'count')
      .groupBy('attempt.userId')
      .orderBy('count', 'DESC')
      .limit(5)
      .getRawMany();

    return {
      totalAttempts,
      attemptsByStatus,
      attemptsByUser,
      recentAttempts: recentAttempts.map((attempt) => ({
        attemptId: attempt.attemptId,
        courseId: attempt.courseId,
        userId: attempt.userId,
        quizTitle: attempt.quizTitle,
        status: attempt.status,
        score: attempt.score,
        passed: attempt.passed,
        attemptNumber: attempt.attemptNumber,
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt,
        courseTitle: attempt.course?.title || 'N/A',
      })),
    };
  }

  async getEnrolledStudents(courseId: string): Promise<any> {
    // First check if course exists
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Get all enrolled students for this course
    const enrollments = await this.enrollmentRepository.find({
      where: {
        courseId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
      },
      relations: ['user'],
      order: { enrollmentDate: 'ASC' },
    });

    // Get quiz attempts for each student
    const studentsWithAttempts = await Promise.all(
      enrollments.map(async (enrollment) => {
        const quizAttempts = await this.scormQuizAttemptRepository.find({
          where: {
            courseId,
            userId: enrollment.userId,
          },
          order: { startedAt: 'DESC' },
        });

        return {
          userId: enrollment.userId,
          username: enrollment.user.username,
          email: enrollment.user.email,
          firstName: enrollment.user.firstName,
          lastName: enrollment.user.lastName,
          enrollmentDate: enrollment.enrollmentDate,
          progressPercentage: enrollment.progressPercentage,
          totalQuizAttempts: quizAttempts.length,
          completedQuizzes: quizAttempts.filter(
            (a) => a.status === ScormQuizAttemptStatus.COMPLETED,
          ).length,
          passedQuizzes: quizAttempts.filter((a) => a.passed).length,
          averageScore:
            quizAttempts.length > 0
              ? quizAttempts.reduce((sum, a) => sum + (a.score || 0), 0) /
                quizAttempts.length
              : 0,
          lastQuizAttempt:
            quizAttempts.length > 0 ? quizAttempts[0].startedAt : null,
        };
      }),
    );

    return {
      courseId,
      courseTitle: course.title,
      totalEnrolledStudents: enrollments.length,
      students: studentsWithAttempts,
    };
  }

  /**
   * Validate user quiz answers against the actual quiz data
   */
  private async validateQuizAnswers(
    courseId: string,
    lessonSlug: string,
    userResponses: any,
    quizTitle?: string,
  ): Promise<
    Array<{
      questionId: string;
      isCorrect: boolean;
      userAnswer: any;
      correctAnswer: any;
    }>
  > {
    try {
      // Get the course to access the manifest
      const course = await this.courseRepository.findOne({
        where: { courseId },
      });

      if (!course || !course.manifest) {
        throw new Error('Course or manifest not found');
      }

      // Find the quiz file in the manifest
      const quizFile = this.findQuizFileInManifest(
        course.manifest,
        lessonSlug,
        quizTitle,
      );
      if (!quizFile) {
        throw new Error('Quiz file not found in course manifest');
      }

      // Get the quiz content from the course bucket
      const quizContent = await this.coursesService.getFile(
        courseId,
        quizFile.path,
      );
      const quizData = JSON.parse(quizContent.content);

      if (!quizData.content || !quizData.content.questions) {
        throw new Error('Invalid quiz data structure');
      }

      const questions = quizData.content.questions;
      const validationResults: Array<{
        questionId: string;
        isCorrect: boolean;
        userAnswer: any;
        correctAnswer: any;
      }> = [];

      // Validate each user response
      for (const [questionId, userResponse] of Object.entries(userResponses)) {
        const question = questions.find((q: any) => q.id === questionId);
        if (!question) {
          validationResults.push({
            questionId,
            isCorrect: false,
            userAnswer: userResponse,
            correctAnswer: null,
          });
          continue;
        }

        const correctAnswer = question.correctAnswer;
        const isCorrect = this.compareAnswers(
          userResponse,
          correctAnswer,
          question.questionType,
        );

        validationResults.push({
          questionId,
          isCorrect,
          userAnswer: userResponse,
          correctAnswer: correctAnswer,
        });
      }

      return validationResults;
    } catch (error) {
      console.error('Error validating quiz answers:', error);
      // If validation fails, return all answers as incorrect
      return Object.entries(userResponses).map(
        ([questionId, userResponse]) => ({
          questionId,
          isCorrect: false,
          userAnswer: userResponse,
          correctAnswer: null,
        }),
      );
    }
  }

  /**
   * Find quiz file in course manifest
   */
  private findQuizFileInManifest(
    manifest: any,
    lessonSlug: string,
    quizTitle?: string,
  ): any {
    if (!manifest.modules) {
      return null;
    }

    for (const module of manifest.modules) {
      if (module.lessons) {
        for (const lesson of module.lessons) {
          if (lesson.slug === lessonSlug && lesson.files) {
            const quizFiles = lesson.files.filter(
              (file) => file.type === 'quiz',
            );

            // If quizTitle is provided, try to find the specific quiz
            if (quizTitle && quizFiles.length > 1) {
              const specificQuiz = quizFiles.find(
                (file) => file.title === quizTitle,
              );
              if (specificQuiz) {
                return specificQuiz;
              }
            }

            // Return the first quiz file found (fallback)
            if (quizFiles.length > 0) {
              return quizFiles[0];
            }
          }
        }
      }
    }

    return null;
  }

  /**
   * Compare user answer with correct answer based on question type
   */
  private compareAnswers(
    userResponse: any,
    correctAnswer: any,
    questionType: string,
  ): boolean {
    if (!userResponse || !correctAnswer) return false;

    // Handle different question types
    if (questionType === 'multiple_choice') {
      // For multiple choice with multiple correct answers
      if (Array.isArray(correctAnswer.answer)) {
        // Parse user answer (could be comma-separated string or array)
        let userAnswers: string[];
        if (typeof userResponse.answer === 'string') {
          userAnswers = userResponse.answer
            .split(',')
            .map((a: string) => a.trim());
        } else if (Array.isArray(userResponse.answer)) {
          userAnswers = userResponse.answer;
        } else {
          return false;
        }

        // Sort both arrays for comparison
        const sortedUserAnswers = [...userAnswers].sort();
        const sortedCorrectAnswers = [...correctAnswer.answer].sort();

        // Check if arrays are identical
        return (
          sortedUserAnswers.length === sortedCorrectAnswers.length &&
          sortedUserAnswers.every(
            (answer, index) => answer === sortedCorrectAnswers[index],
          )
        );
      } else {
        // Single correct answer
        return userResponse.answer === correctAnswer.answer;
      }
    }

    // For other question types, use simple equality
    return userResponse.answer === correctAnswer.answer;
  }

  async getScormQuizReview(
    attemptId: string,
    userId: string,
  ): Promise<ScormQuizReviewResponseDto> {
    // Get the SCORM quiz attempt with all related data
    const attempt = await this.scormQuizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: ['course'],
    });

    if (!attempt) {
      throw new NotFoundException('SCORM quiz attempt not found');
    }

    // Check if quiz is completed
    if (attempt.status !== ScormQuizAttemptStatus.COMPLETED) {
      throw new BadRequestException(
        'Quiz review is only available for completed SCORM quizzes',
      );
    }

    // Get detailed question information if userResponses exist
    let reviewQuestions: ScormQuizReviewQuestionDto[] = [];
    let totalQuestions = 0;
    let correctAnswers = 0;

    if (attempt.userResponses && typeof attempt.userResponses === 'object') {
      try {
        // Get the course to access the manifest
        const course = await this.courseRepository.findOne({
          where: { courseId: attempt.courseId },
        });

        if (course && course.manifest) {
          // Find the quiz file in the manifest
          const quizFile = this.findQuizFileInManifest(
            course.manifest,
            attempt.lessonSlug,
            attempt.quizTitle,
          );

          if (quizFile) {
            // Get the quiz content from the course bucket
            const quizContent = await this.coursesService.getFile(
              attempt.courseId,
              quizFile.path,
            );
            const quizData = JSON.parse(quizContent.content);

            if (quizData.content && quizData.content.questions) {
              const questions = quizData.content.questions;

              // Process all questions in their original order
              reviewQuestions = questions.map((question: any) => {
                const questionId = question.id;
                const userResponse = attempt.userResponses[questionId];

                // Check if this question was answered
                const isAnswered = userResponse !== undefined;

                let isCorrect = false;
                if (isAnswered) {
                  const correctAnswer = question?.correctAnswer;
                  isCorrect = question
                    ? this.compareAnswers(
                        userResponse,
                        correctAnswer,
                        question.questionType,
                      )
                    : false;

                  if (isCorrect) correctAnswers++;
                }

                // Generate detailed breakdown for multi-select questions (only for answered questions)
                let answerBreakdown:
                  | {
                      selectedChoices: string[];
                      choiceResults: Record<
                        string,
                        { selected: boolean; correct: boolean }
                      >;
                    }
                  | undefined = undefined;

                if (isAnswered) {
                  // Check if this is a multi-select question (enhanced detection)
                  const hasCommaInUserAnswer =
                    typeof (userResponse as any)?.answer === 'string' &&
                    (userResponse as any).answer.includes(',');
                  const isArrayUserAnswer = Array.isArray(
                    (userResponse as any)?.answer,
                  );
                  const isArrayCorrectAnswer = Array.isArray(
                    question?.correctAnswer?.answer,
                  );

                  const isMultiSelect =
                    isArrayCorrectAnswer ||
                    hasCommaInUserAnswer ||
                    isArrayUserAnswer;

                  if (isMultiSelect) {
                    // Parse user's selected choices
                    let selectedChoices: string[] = [];
                    if (Array.isArray((userResponse as any)?.answer)) {
                      selectedChoices = (userResponse as any).answer;
                    } else if (
                      typeof (userResponse as any)?.answer === 'string'
                    ) {
                      selectedChoices = (userResponse as any).answer
                        .split(',')
                        .map((choice) => choice.trim());
                    } else if (
                      typeof userResponse === 'string' &&
                      userResponse.includes(',')
                    ) {
                      selectedChoices = userResponse
                        .split(',')
                        .map((choice) => choice.trim());
                    } else if (Array.isArray(userResponse)) {
                      selectedChoices = userResponse;
                    }

                    // Parse correct answer choices
                    let correctChoices: string[] = [];
                    const correctAnswer = question?.correctAnswer;
                    if (Array.isArray(correctAnswer?.answer)) {
                      correctChoices = correctAnswer.answer;
                    } else if (typeof correctAnswer?.answer === 'string') {
                      correctChoices = correctAnswer.answer
                        .split(',')
                        .map((choice) => choice.trim());
                    } else if (Array.isArray(correctAnswer)) {
                      correctChoices = correctAnswer;
                    }

                    // Build choice results for each option
                    const choiceResults: Record<
                      string,
                      { selected: boolean; correct: boolean }
                    > = {};
                    const options =
                      question?.options || question?.choices || {};

                    // Handle both object format {A: "text", B: "text"} and array format
                    let optionKeys: string[] = [];
                    if (
                      typeof options === 'object' &&
                      !Array.isArray(options)
                    ) {
                      optionKeys = Object.keys(options);
                    } else if (Array.isArray(options)) {
                      optionKeys = options.map((_, index) =>
                        String.fromCharCode(65 + index),
                      ); // A, B, C, D...
                    } else {
                      // Fallback: assume standard A, B, C, D format based on selected choices
                      const maxOptions = Math.max(
                        selectedChoices.length + correctChoices.length,
                        4,
                      );
                      optionKeys = Array.from({ length: maxOptions }, (_, i) =>
                        String.fromCharCode(65 + i),
                      );
                    }

                    optionKeys.forEach((optionKey) => {
                      choiceResults[optionKey] = {
                        selected: selectedChoices.includes(optionKey),
                        correct: correctChoices.includes(optionKey),
                      };
                    });

                    answerBreakdown = {
                      selectedChoices,
                      choiceResults,
                    };
                  }
                }

                return {
                  questionId,
                  questionText:
                    question?.questionText ||
                    question?.text ||
                    `Question ${questionId}`,
                  options: question?.options || question?.choices || undefined,
                  userAnswer: isAnswered ? userResponse : null,
                  answerBreakdown,
                  isCorrect,
                  explanation: question?.explanation || undefined,
                  points: 1, // SCORM quizzes typically have 1 point per question
                };
              });

              totalQuestions = reviewQuestions.length;
            }
          }
        }
      } catch (error) {
        console.error('Error getting detailed quiz review:', error);
        // Fall back to basic response data
        totalQuestions = Object.keys(attempt.userResponses).length;
        correctAnswers = Math.round(
          ((attempt.score || 0) * totalQuestions) / 100,
        );
      }
    }

    // If no detailed questions available, create basic structure from metadata and user responses
    if (reviewQuestions.length === 0) {
      // Note: In fallback mode, we can only include answered questions since we don't have
      // access to the complete quiz structure to determine unanswered questions
      // Create basic questions from user responses with answerBreakdown for multiselect
      if (attempt.userResponses && typeof attempt.userResponses === 'object') {
        reviewQuestions = Object.entries(attempt.userResponses).map(
          ([questionId, userResponse]) => {
            // Check if this is a multi-select question
            const isMultiSelect =
              (typeof (userResponse as any)?.answer === 'string' &&
                (userResponse as any).answer.includes(',')) ||
              Array.isArray((userResponse as any)?.answer);

            let answerBreakdown:
              | {
                  selectedChoices: string[];
                  choiceResults: Record<
                    string,
                    { selected: boolean; correct: boolean }
                  >;
                }
              | undefined = undefined;

            if (isMultiSelect) {
              // Parse user's selected choices
              let selectedChoices: string[] = [];
              if (Array.isArray((userResponse as any)?.answer)) {
                selectedChoices = (userResponse as any).answer;
              } else if (typeof (userResponse as any)?.answer === 'string') {
                selectedChoices = (userResponse as any).answer
                  .split(',')
                  .map((choice) => choice.trim());
              }

              // Since we don't have correct answers, we'll mark all as unknown correctness
              // Frontend can still highlight user selections
              const choiceResults: Record<
                string,
                { selected: boolean; correct: boolean }
              > = {};

              // Assume standard A, B, C, D format
              ['A', 'B', 'C', 'D'].forEach((optionKey) => {
                choiceResults[optionKey] = {
                  selected: selectedChoices.includes(optionKey),
                  correct: false, // We don't have correct answer info in fallback
                };
              });

              answerBreakdown = {
                selectedChoices,
                choiceResults,
              };
            }

            return {
              questionId,
              questionText: `Question ${questionId}`,
              options: undefined,
              userAnswer: userResponse,
              answerBreakdown,
              isCorrect: false, // We don't have correct answer info in fallback
              explanation: undefined,
              points: 1,
            };
          },
        );
      }

      if (attempt.metadata) {
        totalQuestions =
          attempt.metadata.totalQuestions || reviewQuestions.length;
        correctAnswers =
          attempt.metadata.correctAnswers ||
          Math.round(((attempt.score || 0) * totalQuestions) / 100);
      } else {
        totalQuestions = reviewQuestions.length;
        correctAnswers = Math.round(
          ((attempt.score || 0) * totalQuestions) / 100,
        );
      }
    }

    // Post-process questions to ensure answerBreakdown is added for multiselect questions
    reviewQuestions = reviewQuestions.map((question) => {
      // Check if this question needs answerBreakdown
      const isMultiSelect =
        (typeof question.userAnswer?.answer === 'string' &&
          question.userAnswer.answer.includes(',')) ||
        Array.isArray(question.userAnswer?.answer);

      if (isMultiSelect && !question.answerBreakdown) {
        // Parse user's selected choices
        let selectedChoices: string[] = [];
        if (Array.isArray(question.userAnswer?.answer)) {
          selectedChoices = question.userAnswer.answer;
        } else if (typeof question.userAnswer?.answer === 'string') {
          selectedChoices = question.userAnswer.answer
            .split(',')
            .map((choice) => choice.trim());
        }

        // Build choice results for each option
        const choiceResults: Record<
          string,
          { selected: boolean; correct: boolean }
        > = {};

        // Get available options from the question
        let optionKeys: string[] = [];
        if (question.options && typeof question.options === 'object') {
          optionKeys = Object.keys(question.options);
        } else {
          // Fallback to standard A, B, C, D format
          optionKeys = ['A', 'B', 'C', 'D'];
        }

        optionKeys.forEach((optionKey) => {
          choiceResults[optionKey] = {
            selected: selectedChoices.includes(optionKey),
            correct: false, // We don't have correct answer info in this context
          };
        });

        return {
          ...question,
          answerBreakdown: {
            selectedChoices,
            choiceResults,
          },
        };
      }

      return question;
    });

    const maxScore = totalQuestions * 1; // 1 point per question for SCORM
    const incorrectAnswers = totalQuestions - correctAnswers;

    return {
      attemptId: attempt.attemptId,
      quiz: {
        quizTitle: attempt.quizTitle,
        lessonSlug: attempt.lessonSlug,
        moduleSlug: attempt.moduleSlug,
        scoId: attempt.scoId,
        completionThreshold: attempt.completionThreshold || 80,
      },
      course: {
        courseId: attempt.course?.courseId || attempt.courseId,
        title: attempt.course?.title || 'Unknown Course',
      },
      attempt: {
        attemptNumber: attempt.attemptNumber,
        startedAt: attempt.startedAt,
        completedAt: attempt.completedAt || new Date(),
        timeSpent: attempt.timeSpent || 0,
        status: attempt.status,
      },
      results: {
        score: Number(attempt.score) || 0,
        maxScore,
        percentage: Number(attempt.score) || 0,
        passed: attempt.passed || false,
        totalQuestions,
        correctAnswers,
        incorrectAnswers,
      },
      questions: reviewQuestions,
      scormData: attempt.scormData,
      metadata: attempt.metadata,
    };
  }
}
