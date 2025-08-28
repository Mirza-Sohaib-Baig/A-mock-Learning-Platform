import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScormQuizAttempt, ScormQuizAttemptStatus } from '../entities/scorm-quiz-attempt.entity';
import { CourseEnrollment, EnrollmentStatus } from '../../courses/entities/course-enrollment.entity';
import { Course } from '../../courses/entities/course.entity';
import { StartScormQuizAttemptDto } from '../dto/start-scorm-quiz-attempt.dto';
import { CompleteScormQuizAttemptDto } from '../dto/complete-scorm-quiz-attempt.dto';

@Injectable()
export class ScormQuizAttemptsService {
  constructor(
    @InjectRepository(ScormQuizAttempt)
    private readonly scormQuizAttemptRepository: Repository<ScormQuizAttempt>,
    @InjectRepository(CourseEnrollment)
    private readonly enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
  ) {}

  async startScormQuizAttempt(userId: string, startDto: StartScormQuizAttemptDto): Promise<ScormQuizAttempt> {
    const { courseId, lessonSlug, moduleSlug, quizTitle, scoId, metadata } = startDto;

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

  async completeScormQuizAttempt(userId: string, completeDto: CompleteScormQuizAttemptDto): Promise<ScormQuizAttempt> {
    const { attemptId, score, completionThreshold, passed, timeSpent, scormData, userResponses, metadata } = completeDto;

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

    // Update attempt with completion data
    attempt.status = ScormQuizAttemptStatus.COMPLETED;
    attempt.completedAt = new Date();
    if (score !== undefined) attempt.score = score;
    if (completionThreshold !== undefined) attempt.completionThreshold = completionThreshold;
    if (passed !== undefined) attempt.passed = passed;
    if (timeSpent !== undefined) attempt.timeSpent = timeSpent;
    if (scormData !== undefined) attempt.scormData = scormData;
    if (userResponses !== undefined) attempt.userResponses = userResponses;
    if (metadata !== undefined) attempt.metadata = { ...attempt.metadata, ...metadata };

    return await this.scormQuizAttemptRepository.save(attempt);
  }

  async getScormQuizAttempt(attemptId: string, userId: string): Promise<ScormQuizAttempt> {
    const attempt = await this.scormQuizAttemptRepository.findOne({
      where: { attemptId, userId },
      relations: ['course', 'user'],
    });

    if (!attempt) {
      throw new NotFoundException('Quiz attempt not found');
    }

    return attempt;
  }

  async getUserScormQuizAttempts(userId: string, courseId?: string): Promise<ScormQuizAttempt[]> {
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

  async getCourseScormQuizAttempts(courseId: string, userId?: string): Promise<ScormQuizAttempt[]> {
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

  async getQuizAttemptsByLesson(courseId: string, lessonSlug: string, userId?: string): Promise<ScormQuizAttempt[]> {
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
    const completedAttempts = attempts.filter(a => a.status === ScormQuizAttemptStatus.COMPLETED).length;
    const passedAttempts = attempts.filter(a => a.passed).length;
    const averageScore = attempts.length > 0 
      ? attempts.reduce((sum, a) => sum + (a.score || 0), 0) / attempts.length 
      : 0;
    const averageTimeSpent = attempts.length > 0 
      ? attempts.reduce((sum, a) => sum + (a.timeSpent || 0), 0) / attempts.length 
      : 0;

    return {
      totalAttempts,
      completedAttempts,
      passedAttempts,
      passRate: completedAttempts > 0 ? (passedAttempts / completedAttempts) * 100 : 0,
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
      recentAttempts: recentAttempts.map(attempt => ({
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
          completedQuizzes: quizAttempts.filter(a => a.status === ScormQuizAttemptStatus.COMPLETED).length,
          passedQuizzes: quizAttempts.filter(a => a.passed).length,
          averageScore: quizAttempts.length > 0 
            ? quizAttempts.reduce((sum, a) => sum + (a.score || 0), 0) / quizAttempts.length 
            : 0,
          lastQuizAttempt: quizAttempts.length > 0 ? quizAttempts[0].startedAt : null,
        };
      })
    );

    return {
      courseId,
      courseTitle: course.title,
      totalEnrolledStudents: enrollments.length,
      students: studentsWithAttempts,
    };
  }
} 