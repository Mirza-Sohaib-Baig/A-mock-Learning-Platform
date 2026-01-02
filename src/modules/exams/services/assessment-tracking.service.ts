import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamInstance, ExamInstanceStatus } from '../entities/exam-instance.entity';
import { Exam, ExamCategory } from '../entities/exam.entity';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import {
  AssessmentSubmissionListResponseDto,
  AssessmentSubmissionItemDto,
} from '../dto/assessment-submission-list.dto';
import {
  LearnerExamSubmissionListResponseDto,
  LearnerExamSubmissionItemDto,
} from '../dto/learner-submission-list.dto';
import {
  PracticumSubmissionDetailResponseDto,
  LearnerInfoDto,
  ExamInfoDto,
  SubmissionInfoDto,
  QuestionDetailDto,
  RubricInfoDto,
  SummaryInfoDto,
} from '../dto/practicum-submission-detail.dto';
import {
  GradeSubmissionDto,
  GradeSubmissionResponseDto,
} from '../dto/grade-submission.dto';

@Injectable()
export class AssessmentTrackingService {
  private readonly logger = new Logger(AssessmentTrackingService.name);

  constructor(
    @InjectRepository(ExamInstance)
    private readonly examInstanceRepository: Repository<ExamInstance>,
    @InjectRepository(Exam)
    private readonly examRepository: Repository<Exam>,
  ) {}

  /**
   * Get all exam submissions with filtering and pagination
   */
  async findAllSubmissions(
    params: {
      page?: number;
      limit?: number;
      learnerId?: string;
      courseId?: string;
      examCategory?: string;
      status?: string;
      search?: string;
    },
    currentUser?: any,
  ): Promise<AssessmentSubmissionListResponseDto> {
    const {
      page = 1,
      limit = 10,
      learnerId,
      courseId,
      examCategory,
      status,
      search,
    } = params;

    const queryBuilder = this.examInstanceRepository
      .createQueryBuilder('instance')
      .leftJoinAndSelect('instance.exam', 'exam')
      .leftJoinAndSelect('instance.user', 'user')
      .leftJoinAndSelect('exam.course', 'course')
      .where('instance.status IN (:...statuses)', {
        statuses: [ExamInstanceStatus.SUBMITTED, ExamInstanceStatus.GRADED],
      });

    // Apply permission-based filtering
    const isSuperadmin = currentUser
      ? TenantFilterUtils.isSuperadmin(currentUser)
      : false;

    if (currentUser && !isSuperadmin) {
      const isOrgAdmin =
        currentUser?.userOrganizations?.some(
          (uo: any) => uo.isAdmin === true || uo.role === 'admin',
        ) || currentUser?.roles?.some((r: any) => {
          if (typeof r === 'string') return r === 'admin';
          return r?.name === 'admin';
        });

      if (isOrgAdmin) {
        // Org admins see all submissions in their organization
        const organizationIds = TenantFilterUtils.getUserOrganizationIds(currentUser);
        if (organizationIds.length > 0) {
          queryBuilder.andWhere(
            '(COALESCE(exam.organizationId, course.organizationId) IN (:...organizationIds))',
            { organizationIds },
          );
        } else {
          // No org access, return empty
          return {
            items: [],
            total: 0,
            page,
            limit,
            totalPages: 0,
          };
        }
      } else {
        // Instructors see submissions from:
        // 1. Exams they created
        // 2. Exams where they are set as instructor
        // 3. Exams from courses where they are assigned as instructor
        queryBuilder.andWhere(
          `(exam.instructorId = :instructorId OR exam.created_by = :instructorId OR exam.courseId IN (
            SELECT course_id FROM course WHERE instructor_id = :instructorId
          ))`,
          { instructorId: currentUser.userId },
        );
      }
    }

    // Apply filters
    if (learnerId) {
      queryBuilder.andWhere('instance.userId = :learnerId', { learnerId });
    }

    if (courseId) {
      queryBuilder.andWhere('exam.courseId = :courseId', { courseId });
    }

    if (examCategory) {
      queryBuilder.andWhere('exam.examCategory = :examCategory', {
        examCategory,
      });
    }

    if (status) {
      if (status.toLowerCase() === 'graded') {
        queryBuilder.andWhere('instance.status = :gradedStatus', {
          gradedStatus: ExamInstanceStatus.GRADED,
        });
      } else if (status.toLowerCase() === 'pending') {
        queryBuilder.andWhere('instance.status = :submittedStatus', {
          submittedStatus: ExamInstanceStatus.SUBMITTED,
        });
      }
    }

    if (search) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR CONCAT(user.firstName, \' \', user.lastName) ILIKE :search OR course.title ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Order by submission date (newest first), then by attempt number (highest first) to clearly show multiple attempts
    queryBuilder
      .orderBy('instance.submittedAt', 'DESC')
      .addOrderBy('instance.attemptNumber', 'DESC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    const instances = await queryBuilder.getMany();

    // Map to response DTOs
    const items: AssessmentSubmissionItemDto[] = instances.map((instance) => {
      const learnerName = `${instance.user?.firstName || ''} ${instance.user?.lastName || ''}`.trim() ||
        instance.user?.email ||
        'Unknown';

      // Determine status more accurately:
      // A submission is considered "Graded" only if it has evidence of grading.
      // Indicators of grading:
      // 1. gradedAt timestamp exists (most reliable - indicates manual grading)
      // 2. OR for practicum exams: grading object has question-level data with awardedMarks
      // 3. OR for non-practicum exams: has score/percentage (may be auto-graded)
      // Note: A score of 0.00 alone for practicum doesn't mean it's graded
      const hasQuestionLevelGrading =
        instance.grading &&
        Object.keys(instance.grading).length > 0 &&
        Object.values(instance.grading).some(
          (g: any) => g.awardedMarks !== undefined || g.points !== undefined,
        );

      const hasBeenManuallyGraded =
        instance.gradedAt !== null && instance.gradedAt !== undefined;

      const isPracticum =
        instance.exam?.examCategory === ExamCategory.PRACTICUM;

      // Determine if truly graded:
      // - If status is not GRADED → Pending
      // - If status is GRADED:
      //   - Practicum: must have gradedAt OR question-level grading
      //   - Other exams: must have gradedAt OR (score/percentage exists - may be auto-graded)
      let isGraded = false;
      if (instance.status === ExamInstanceStatus.GRADED) {
        if (isPracticum) {
          // Practicum exams require manual grading evidence
          isGraded = hasBeenManuallyGraded || hasQuestionLevelGrading;
        } else {
          // Other exams may be auto-graded
          isGraded =
            hasBeenManuallyGraded ||
            instance.score !== null ||
            (instance.percentage !== null && instance.percentage !== undefined);
        }
      }

      const displayStatus = isGraded ? 'Graded' : 'Pending';

      // Format grade
      let grade: string | null = null;
      if (instance.score !== null && instance.score !== undefined) {
        grade = String(instance.score);
      } else if (
        instance.percentage !== null &&
        instance.percentage !== undefined
      ) {
        grade = `${instance.percentage}%`;
      }

      // Get assessment type from exam category
      const assessmentType =
        instance.exam?.examCategory === ExamCategory.PRACTICUM
          ? 'Practicum'
          : instance.exam?.examCategory === ExamCategory.PROCTORED
            ? 'Proctored'
            : instance.exam?.examCategory || 'Assessment';

      return {
        instanceId: instance.instanceId,
        learnerName,
        learnerId: instance.userId,
        courseName: instance.exam?.course?.title || 'Unknown Course',
        courseId: instance.exam?.courseId || '',
        assessmentType,
        submittedAt: instance.submittedAt || instance.createdAt,
        grade,
        status: displayStatus,
        attemptNumber: instance.attemptNumber,
        examId: instance.examId,
        examTitle: instance.exam?.title || 'Unknown Exam',
      };
    });

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get practicum submission details with questions, marks, and rubrics
   */
  async getPracticumSubmissionDetail(
    instanceId: string,
    currentUser?: any,
  ): Promise<PracticumSubmissionDetailResponseDto> {
    const instance = await this.examInstanceRepository.findOne({
      where: { instanceId },
      relations: ['exam', 'user', 'exam.course', 'exam.course.instructor'],
    });

    if (!instance) {
      throw new NotFoundException('Exam submission not found');
    }

    // Verify exam is practicum
    if (instance.exam.examCategory !== ExamCategory.PRACTICUM) {
      throw new BadRequestException(
        'This endpoint is only for practicum exam submissions',
      );
    }

    // Check permissions
    if (currentUser) {
      const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);
      const isOrgAdmin =
        currentUser?.userOrganizations?.some(
          (uo: any) => uo.isAdmin === true || uo.role === 'admin',
        ) || false;

      if (!isSuperadmin && !isOrgAdmin) {
        // Instructors can see submissions from:
        // 1. Exams they created
        // 2. Exams where they are set as instructor
        // 3. Exams from courses where they are assigned as instructor
        const isExamCreator = instance.exam.createdBy === currentUser.userId;
        const isExamInstructor = instance.exam.instructorId === currentUser.userId;
        const isCourseInstructor = instance.exam.course?.instructor?.userId === currentUser.userId;
        
        if (!isExamCreator && !isExamInstructor && !isCourseInstructor) {
          throw new ForbiddenException(
            'You do not have permission to view this submission',
          );
        }
      }
    }

    // Extract questions from exam.problem
    const questions: QuestionDetailDto[] = [];
    if (instance.exam.problem?.questions) {
      const problemQuestions = instance.exam.problem.questions;
      for (const question of problemQuestions) {
        const questionId = question.id || question.order?.toString() || '';
        const userAnswer = instance.answers?.[questionId] || null;
        const grading = instance.grading?.[questionId] || null;
        const awardedMarks =
          grading?.awardedMarks !== undefined
            ? grading.awardedMarks
            : grading?.points !== undefined
              ? grading.points
              : null;

        questions.push({
          id: questionId,
          content: question.content || '',
          maxMarks: question.marks || 0,
          awardedMarks,
          order: question.order || 0,
          required: question.required !== false,
          userAnswer,
          grading,
        });
      }

      // Sort by order
      questions.sort((a, b) => a.order - b.order);
    }

    // Extract rubric
    let rubric: RubricInfoDto | null = null;
    if (instance.exam.rubric) {
      const rubricData = instance.exam.rubric;
      rubric = {
        criteria: rubricData.criteria || rubricData,
        totalPoints: rubricData.totalPoints || instance.exam.examScore || 100,
      };
    }

    // Build response
    const learner: LearnerInfoDto = {
      userId: instance.user.userId,
      fullName: `${instance.user.firstName || ''} ${instance.user.lastName || ''}`.trim() ||
        instance.user.email ||
        'Unknown',
      email: instance.user.email,
    };

    const exam: ExamInfoDto = {
      examId: instance.exam.examId,
      title: instance.exam.title,
      duration: instance.exam.duration,
      passingScore: Number(instance.exam.passingScore),
      maxAttempts: instance.exam.maxAttempts,
      examScore: Number(instance.exam.examScore || 100),
    };

    const submission: SubmissionInfoDto = {
      attemptNumber: instance.attemptNumber,
      submittedAt: instance.submittedAt || instance.createdAt,
      gradedAt: instance.gradedAt,
      score: instance.score ? Number(instance.score) : null,
      percentage: instance.percentage ? Number(instance.percentage) : null,
      passed: instance.passed,
      status: instance.status,
      answers: instance.answers,
      grading: instance.grading,
      feedback: instance.feedback,
    };

    const summary: SummaryInfoDto = {
      duration: instance.exam.duration,
      questionsCount: questions.length,
      maxMarks: Number(instance.exam.examScore || 100),
      passingScore: Number(instance.exam.passingScore),
      maxAttempts:
        instance.exam.maxAttempts === -1
          ? 'Unlimited'
          : String(instance.exam.maxAttempts),
    };

    return {
      instanceId: instance.instanceId,
      learner,
      exam,
      submission,
      questions,
      rubric,
      summary,
    };
  }

  /**
   * Get learner's own exam submissions with filtering and pagination
   */
  async getMySubmissions(
    userId: string,
    params: {
      page?: number;
      limit?: number;
      courseId?: string;
      examCategory?: string;
      status?: string;
    },
  ): Promise<LearnerExamSubmissionListResponseDto> {
    const {
      page = 1,
      limit = 10,
      courseId,
      examCategory,
      status,
    } = params;

    const queryBuilder = this.examInstanceRepository
      .createQueryBuilder('instance')
      .innerJoinAndSelect('instance.exam', 'exam')
      .where('instance.userId = :userId', { userId })
      .andWhere('instance.status IN (:...statuses)', {
        statuses: [ExamInstanceStatus.SUBMITTED, ExamInstanceStatus.GRADED],
      });

    // Use innerJoin for course when filtering by courseId to ensure it loads
    // Otherwise use leftJoin to not filter out submissions without courses
    if (courseId && courseId.trim() !== '') {
      const trimmedCourseId = courseId.trim();
      queryBuilder
        .innerJoinAndSelect('exam.course', 'course')
        .andWhere('exam.courseId = :courseId', { courseId: trimmedCourseId });
    } else {
      queryBuilder.leftJoinAndSelect('exam.course', 'course');
    }

    if (examCategory) {
      queryBuilder.andWhere('exam.examCategory = :examCategory', {
        examCategory,
      });
    }

    if (status) {
      if (status.toLowerCase() === 'graded') {
        queryBuilder.andWhere('instance.status = :gradedStatus', {
          gradedStatus: ExamInstanceStatus.GRADED,
        });
      } else if (status.toLowerCase() === 'pending') {
        queryBuilder.andWhere('instance.status = :submittedStatus', {
          submittedStatus: ExamInstanceStatus.SUBMITTED,
        });
      }
    }

    // Order by submission date (newest first), then by attempt number (highest first)
    queryBuilder
      .orderBy('instance.submittedAt', 'DESC')
      .addOrderBy('instance.attemptNumber', 'DESC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    const instances = await queryBuilder.getMany();

    // Map to response DTOs
    const items: LearnerExamSubmissionItemDto[] = instances.map((instance) => {
      // Determine status more accurately
      const hasQuestionLevelGrading =
        instance.grading &&
        Object.keys(instance.grading).length > 0 &&
        Object.values(instance.grading).some(
          (g: any) => g.awardedMarks !== undefined || g.points !== undefined,
        );

      const hasBeenManuallyGraded =
        instance.gradedAt !== null && instance.gradedAt !== undefined;

      const isPracticum =
        instance.exam?.examCategory === ExamCategory.PRACTICUM;

      let isGraded = false;
      if (instance.status === ExamInstanceStatus.GRADED) {
        if (isPracticum) {
          isGraded = hasBeenManuallyGraded || hasQuestionLevelGrading;
        } else {
          isGraded =
            hasBeenManuallyGraded ||
            instance.score !== null ||
            (instance.percentage !== null && instance.percentage !== undefined);
        }
      }

      const displayStatus = isGraded ? 'Graded' : 'Pending';

      // Format grade
      let grade: string | null = null;
      if (instance.score !== null && instance.score !== undefined) {
        grade = String(instance.score);
      } else if (
        instance.percentage !== null &&
        instance.percentage !== undefined
      ) {
        grade = `${instance.percentage}%`;
      }

      // Get assessment type from exam category
      const assessmentType =
        instance.exam?.examCategory === ExamCategory.PRACTICUM
          ? 'Practicum'
          : instance.exam?.examCategory === ExamCategory.PROCTORED
            ? 'Proctored'
            : instance.exam?.examCategory || 'Assessment';

      // Get course name and ID - prefer course relation if loaded
      let courseName = 'Unknown Course';
      let courseId = instance.exam?.courseId || '';
      
      if (instance.exam?.course) {
        // Course relation is loaded - use it for both name and ID
        courseName = instance.exam.course.title || 'Unknown Course';
        courseId = instance.exam.course.courseId || instance.exam.courseId || courseId;
      } else if (instance.exam?.courseId) {
        // Course relation not loaded, but we have courseId from exam
        courseId = instance.exam.courseId;
        // Course name will remain "Unknown Course" since relation isn't loaded
      }

      return {
        instanceId: instance.instanceId,
        courseName,
        courseId,
        assessmentType,
        submittedAt: instance.submittedAt || instance.createdAt,
        grade,
        status: displayStatus,
        attemptNumber: instance.attemptNumber,
        examId: instance.examId,
        examTitle: instance.exam?.title || 'Unknown Exam',
      };
    });

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get learner's own exam submission detail
   */
  async getMySubmissionDetail(
    instanceId: string,
    userId: string,
  ): Promise<PracticumSubmissionDetailResponseDto> {
    const instance = await this.examInstanceRepository.findOne({
      where: { instanceId },
      relations: ['exam', 'user', 'exam.course', 'exam.course.instructor'],
    });

    if (!instance) {
      throw new NotFoundException('Exam submission not found');
    }

    // Verify ownership
    if (instance.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to view this submission',
      );
    }

    // Verify exam is practicum
    if (instance.exam.examCategory !== ExamCategory.PRACTICUM) {
      throw new BadRequestException(
        'This endpoint is only for practicum exam submissions',
      );
    }

    // Extract questions from exam.problem
    const questions: QuestionDetailDto[] = [];
    if (instance.exam.problem?.questions) {
      const problemQuestions = instance.exam.problem.questions;
      for (const question of problemQuestions) {
        const questionId = question.id || question.order?.toString() || '';
        const userAnswer = instance.answers?.[questionId] || null;
        const grading = instance.grading?.[questionId] || null;
        const awardedMarks =
          grading?.awardedMarks !== undefined
            ? grading.awardedMarks
            : grading?.points !== undefined
              ? grading.points
              : null;

        questions.push({
          id: questionId,
          content: question.content || '',
          maxMarks: question.marks || 0,
          awardedMarks,
          order: question.order || 0,
          required: question.required !== false,
          userAnswer,
          grading,
        });
      }

      // Sort by order
      questions.sort((a, b) => a.order - b.order);
    }

    // Extract rubric
    let rubric: RubricInfoDto | null = null;
    if (instance.exam.rubric) {
      const rubricData = instance.exam.rubric;
      rubric = {
        criteria: rubricData.criteria || rubricData,
        totalPoints: rubricData.totalPoints || instance.exam.examScore || 100,
      };
    }

    // Build response
    const learner: LearnerInfoDto = {
      userId: instance.user.userId,
      fullName: `${instance.user.firstName || ''} ${instance.user.lastName || ''}`.trim() ||
        instance.user.email ||
        'Unknown',
      email: instance.user.email,
    };

    const exam: ExamInfoDto = {
      examId: instance.exam.examId,
      title: instance.exam.title,
      duration: instance.exam.duration,
      passingScore: Number(instance.exam.passingScore),
      maxAttempts: instance.exam.maxAttempts,
      examScore: Number(instance.exam.examScore || 100),
    };

    const submission: SubmissionInfoDto = {
      attemptNumber: instance.attemptNumber,
      submittedAt: instance.submittedAt || instance.createdAt,
      gradedAt: instance.gradedAt,
      score: instance.score ? Number(instance.score) : null,
      percentage: instance.percentage ? Number(instance.percentage) : null,
      passed: instance.passed,
      status: instance.status,
      answers: instance.answers,
      grading: instance.grading,
      feedback: instance.feedback,
    };

    const summary: SummaryInfoDto = {
      duration: instance.exam.duration,
      questionsCount: questions.length,
      maxMarks: Number(instance.exam.examScore || 100),
      passingScore: Number(instance.exam.passingScore),
      maxAttempts:
        instance.exam.maxAttempts === -1
          ? 'Unlimited'
          : String(instance.exam.maxAttempts),
    };

    return {
      instanceId: instance.instanceId,
      learner,
      exam,
      submission,
      questions,
      rubric,
      summary,
    };
  }

  /**
   * Grade a submission manually
   */
  async gradeSubmission(
    instanceId: string,
    gradeDto: GradeSubmissionDto,
    currentUser?: any,
  ): Promise<GradeSubmissionResponseDto> {
    const instance = await this.examInstanceRepository.findOne({
      where: { instanceId },
      relations: ['exam', 'exam.course', 'exam.course.instructor'],
    });

    if (!instance) {
      throw new NotFoundException('Exam submission not found');
    }

    // Check permissions
    if (currentUser) {
      const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);
      const isOrgAdmin =
        currentUser?.userOrganizations?.some(
          (uo: any) => uo.isAdmin === true || uo.role === 'admin',
        ) || false;

      if (!isSuperadmin && !isOrgAdmin) {
        // Instructors can grade submissions from:
        // 1. Exams they created
        // 2. Exams where they are set as instructor
        // 3. Exams from courses where they are assigned as instructor
        const isExamCreator = instance.exam.createdBy === currentUser.userId;
        const isExamInstructor = instance.exam.instructorId === currentUser.userId;
        const isCourseInstructor = instance.exam.course?.instructor?.userId === currentUser.userId;
        
        if (!isExamCreator && !isExamInstructor && !isCourseInstructor) {
          throw new ForbiddenException(
            'You do not have permission to grade this submission',
          );
        }
      }
    }

    // Validate submission status
    if (
      instance.status !== ExamInstanceStatus.SUBMITTED &&
      instance.status !== ExamInstanceStatus.GRADED
    ) {
      throw new BadRequestException(
        'Can only grade submitted or already graded submissions',
      );
    }

    // Get questions from exam
    const questionMap = new Map();

    // For practicum exams, use problem.questions
    if (instance.exam.examCategory === ExamCategory.PRACTICUM) {
      if (!instance.exam.problem?.questions) {
        throw new BadRequestException(
          'Practicum exam must have questions in problem field',
        );
      }
      for (const q of instance.exam.problem.questions) {
        // Use id if available, otherwise use order as string
        const qId = q.id || (q.order !== undefined ? String(q.order) : '');
        if (qId) {
          questionMap.set(qId, q);
        }
      }
    } else {
      // For other exam types, use exam.questions relation (if loaded)
      if (instance.exam.questions && instance.exam.questions.length > 0) {
        for (const q of instance.exam.questions) {
          questionMap.set(q.questionId, q);
        }
      } else {
        throw new BadRequestException(
          'Exam must have questions to grade',
        );
      }
    }

    // Validate all required questions have grades
    const requiredQuestions = Array.from(questionMap.values()).filter(
      (q: any) => q.required !== false,
    );
    const gradedQuestionIds = new Set(
      gradeDto.questionGrades.map((g) => g.questionId),
    );

    for (const reqQ of requiredQuestions) {
      const qId = reqQ.id || reqQ.questionId || reqQ.order?.toString() || '';
      if (!gradedQuestionIds.has(qId)) {
        throw new BadRequestException(
          `Required question ${qId} must have marks assigned`,
        );
      }
    }

    // Validate marks and calculate total
    let totalScore = 0;
    const grading: Record<string, any> = {};

    for (const questionGrade of gradeDto.questionGrades) {
      const question = questionMap.get(questionGrade.questionId);
      if (!question) {
        throw new BadRequestException(
          `Question ${questionGrade.questionId} not found in exam`,
        );
      }

      const maxMarks =
        question.marks || question.points || question.maxPoints || 0;

      if (questionGrade.awardedMarks < 0 || questionGrade.awardedMarks > maxMarks) {
        throw new BadRequestException(
          `Awarded marks for question ${questionGrade.questionId} must be between 0 and ${maxMarks}`,
        );
      }

      totalScore += questionGrade.awardedMarks;

      grading[questionGrade.questionId] = {
        awardedMarks: questionGrade.awardedMarks,
        maxMarks,
        feedback: questionGrade.feedback || null,
      };
    }

    // Calculate percentage
    const maxMarks = Number(instance.exam.examScore || 100);
    const percentage = maxMarks > 0 ? (totalScore / maxMarks) * 100 : 0;

    // Determine if passed
    const passingScore = Number(instance.exam.passingScore);
    const passed = percentage >= passingScore;

    // Update instance
    instance.score = totalScore;
    instance.percentage = percentage;
    instance.passed = passed;
    instance.status = ExamInstanceStatus.GRADED;
    instance.gradedAt = new Date();
    instance.feedback = gradeDto.overallFeedback || instance.feedback || null;
    instance.grading = grading;

    await this.examInstanceRepository.save(instance);

    return {
      instanceId: instance.instanceId,
      score: totalScore,
      percentage,
      passed,
      status: 'Graded',
      gradedAt: instance.gradedAt,
      feedback: instance.feedback,
    };
  }
}

