import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Not, In } from 'typeorm';
import {
  Exam,
  ExamStatus,
  ExamCategory,
  ExamSubtype,
} from '../entities/exam.entity';
import { ExamQuestion } from '../entities/exam-question.entity';
import { ExamRubric } from '../entities/exam-rubric.entity';
import { ExamTimeslot, TimeslotStatus } from '../entities/exam-timeslot.entity';
import { ExamBooking, BookingStatus } from '../entities/exam-booking.entity';
import {
  ExamInstance,
  ExamInstanceStatus,
} from '../entities/exam-instance.entity';
import {
  ExamAttempt,
  ExamAttemptStatus,
} from '../entities/exam-attempt.entity';
import { CourseProgress } from '../../learner/resources/entities/course-progress.entity';
import { Course } from '../../courses/entities/course.entity';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../../courses/entities/course-enrollment.entity';
import { CreateExamDto } from '../dto/create-exam.dto';
import { UpdateExamDto } from '../dto/update-exam.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { CreateRubricDto } from '../dto/create-rubric.dto';
import { PublishExamDto } from '../dto/publish-exam.dto';
import { UpcomingExamResponseDto } from '../dto/upcoming-exams-response.dto';
import { PastExamResponseDto } from '../dto/past-exams-response.dto';
import { UserBookingResponseDto } from '../dto/user-booking-response.dto';
import { StartExamDto } from '../dto/start-exam.dto';
import { SubmitAnswerDto } from '../dto/submit-answer.dto';
import { NavigateExamDto } from '../dto/navigate-exam.dto';
import { SubmitExamDto, ExamResultResponseDto } from '../dto/submit-exam.dto';
import { ExamSessionResponseDto } from '../dto/exam-question-response.dto';
import { ExamSummaryDto } from '../dto/exam-summary.dto';
import { StartExamAttemptDto } from '../dto/start-exam-attempt.dto';
import {
  StartExamAttemptResponseDto,
  ExamAttemptsSummaryDto,
} from '../dto/exam-attempts-response.dto';
import {
  TimeslotPaginationDto,
  TimeslotSortBy,
  SortOrder,
} from '../dto/timeslot-pagination.dto';
import { PaginatedTimeslotsResponseDto } from '../dto/paginated-timeslots-response.dto';
import {
  ExamReviewResponseDto,
  ExamReviewQuestionDto,
} from '../dto/exam-review-response.dto';
import { QuestionLibraryService } from '../../question-library/question-library.service';
import { User } from '../../users/entities/user.entity';
import { UserFilterUtils } from '../../../common/utils/user-filter.utils';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class ExamsService {
  private readonly logger = new Logger(ExamsService.name);

  constructor(
    @InjectRepository(Exam)
    private readonly examRepository: Repository<Exam>,
    @InjectRepository(ExamQuestion)
    private readonly questionRepository: Repository<ExamQuestion>,
    @InjectRepository(ExamRubric)
    private readonly rubricRepository: Repository<ExamRubric>,
    @InjectRepository(ExamTimeslot)
    private readonly timeslotRepository: Repository<ExamTimeslot>,
    @InjectRepository(ExamBooking)
    private readonly bookingRepository: Repository<ExamBooking>,
    @InjectRepository(ExamInstance)
    private readonly examInstanceRepository: Repository<ExamInstance>,
    @InjectRepository(CourseProgress)
    private readonly courseProgressRepository: Repository<CourseProgress>,
    @InjectRepository(CourseEnrollment)
    private readonly courseEnrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(ExamAttempt)
    private readonly examAttemptRepository: Repository<ExamAttempt>,
    private readonly dataSource: DataSource,
    private readonly questionLibraryService: QuestionLibraryService,
  ) {}

  // Helper method to safely convert date to string format
  private formatDateForResponse(date: any): string {
    if (date instanceof Date) {
      return date.toISOString().split('T')[0];
    }
    // If it's already a string, return as is
    if (typeof date === 'string') {
      return date;
    }
    // Fallback: try to create a Date object
    try {
      return new Date(date).toISOString().split('T')[0];
    } catch {
      return String(date);
    }
  }

  /**
   * Returns YYYY-MM-DD (UTC) for a date/datetime for timezone-safe date comparison.
   * Used to validate that timeslot date matches exam start date for practicum exams.
   */
  private toDateOnlyUtc(value: Date | string): string {
    const d = typeof value === 'string' ? new Date(value) : value;
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, '0');
    const day = String(d.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /**
   * For practicum exams, validates that the given date (date part) equals the exam's start date.
   * Throws BadRequestException if exam has no examDate or dates do not match.
   */
  private validateTimeslotDateMatchesExamDate(
    exam: Exam,
    slotDate: Date | string,
  ): void {
    if (exam.examCategory !== ExamCategory.PRACTICUM) {
      return;
    }
    if (!exam.examDate) {
      throw new BadRequestException(
        'Set the exam start date in the Exam Details tab before creating or updating timeslots.',
      );
    }
    const examDateStr = this.toDateOnlyUtc(exam.examDate);
    const slotDateStr = this.toDateOnlyUtc(slotDate);
    if (examDateStr !== slotDateStr) {
      throw new BadRequestException(
        'Timeslot date must match the exam start date.',
      );
    }
  }

  // Apply safe defaults for pre/post assessments
  private applyAssessmentDefaults(createExamDto: CreateExamDto): CreateExamDto {
    const isAssessment =
      createExamDto.examCategory === ExamCategory.PRE_ASSESSMENT ||
      createExamDto.examCategory === ExamCategory.POST_ASSESSMENT;

    if (!isAssessment) {
      return createExamDto;
    }

    // Safe defaults for assessments
    const assessmentDefaults = {
      examSubtype: null, // Pre/Post assessments don't have subtypes
      maxAttempts: 1,
      passingScore: 0, // 0% means no passing score required
      examScore: 100, // Standard total score
      examDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year from now
    };

    // Apply defaults only for fields that are not provided
    return {
      ...assessmentDefaults,
      ...createExamDto,
    };
  }

  // Exam CRUD Operations
  async create(
    createExamDto: CreateExamDto,
    createdByUserId?: string,
    instructorId?: string,
  ): Promise<Exam> {
    try {
      // Apply safe defaults for assessments
      const processedDto = this.applyAssessmentDefaults(createExamDto);

      // Validate exam type specific requirements
      this.validateExamTypeRequirements(processedDto);

      // Validate pre/post assessment constraints
      await this.validateAssessmentConstraints(processedDto);

      // Handle organizationId assignment
      let organizationId: string | null = null;

      // Exams are always linked to a course, so get organizationId from course
      const course = await this.courseRepository.findOne({
        where: { courseId: processedDto.courseId },
        select: ['courseId', 'organizationId'],
      });

      if (!course) {
        throw new NotFoundException(
          `Course with ID ${processedDto.courseId} not found`,
        );
      }

      // If organizationId is provided in DTO (super admin), validate it matches course's organizationId
      if (processedDto.organizationId) {
        if (
          course.organizationId &&
          processedDto.organizationId !== course.organizationId
        ) {
          throw new BadRequestException(
            'Organization ID must match the course\'s organization ID',
          );
        }
        organizationId = processedDto.organizationId;
      } else {
        // Use course's organizationId
        organizationId = course.organizationId;
      }

      const exam = this.examRepository.create({
        ...processedDto,
        createdBy: createdByUserId,
        instructorId: instructorId || createdByUserId, // Use provided instructorId or default to creator
        examDate: processedDto.examDate
          ? new Date(processedDto.examDate)
          : new Date(),
        organizationId,
      });

      return await this.examRepository.save(exam);
    } catch (error) {
      this.logger.error(`Failed to create exam: ${error.message}`, error.stack);
      if (
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create exam');
    }
  }

  async findAll(
    params: {
      page?: number;
      limit?: number;
      search?: string;
      status?: ExamStatus;
      examCategory?: ExamCategory;
      examSubtype?: ExamSubtype;
      courseId?: string;
      instructorId?: string;
      hasValidTimeslots?: boolean;
    },
    user?: User,
  ): Promise<{ items: Exam[]; total: number }> {
    try {
      console.log('🔍 ExamsService.findAll called with user:', JSON.stringify(user, null, 2));
      const {
        page = 1,
        limit = 10,
        search = '',
        status,
        examCategory,
        examSubtype,
        courseId,
        instructorId,
        hasValidTimeslots,
      } = params;
      const skip = (page - 1) * limit;

      // Check if user is superadmin - check both permission and role name as fallback
      const isSuperadmin = user
        ? (UserFilterUtils.isSuperadmin(user) ||
            user.roles?.some((role: any) => {
              if (typeof role === 'string') {
                return role === 'superadmin';
              }
              return role?.name === 'superadmin';
            }))
        : false;
      const userId = user?.userId;
      console.log(`🔍 User ID: ${userId}, isSuperadmin: ${isSuperadmin}`);
      if (isSuperadmin) {
        this.logger.log(`🔑 Superadmin detected: ${userId} - will see all exams across all organizations`);
      } else {
        this.logger.log(
          `🔍 User ${userId} is NOT superadmin. Permissions: ${JSON.stringify(user?.permissions)}, Roles: ${JSON.stringify(user?.roles)}`,
        );
      }

      // Check if user is an organization admin
      // This can be determined by:
      // 1. userOrganizations with isAdmin = true (check both entity and mapped object structure)
      // 2. userOrganizations role field equals 'admin'
      // 3. roles array containing 'admin' role name (baseRole check - JWT payload has role names as strings)
      const isOrgAdmin = user
        ? (() => {
            // Check userOrganizations for isAdmin flag or admin role
            if (user.userOrganizations && Array.isArray(user.userOrganizations)) {
              const hasAdminOrg = user.userOrganizations.some((userOrg: any) => {
                // Handle both entity objects and mapped objects from JWT
                const isAdmin = userOrg.isAdmin === true || userOrg.role === 'admin';
                if (isAdmin) {
                  this.logger.log(
                    `✅ Admin detected via userOrganizations: ${JSON.stringify(userOrg)}`,
                  );
                }
                return isAdmin;
              });
              if (hasAdminOrg) return true;
            }

            // Check TenantFilterUtils (handles entity structure)
            if (TenantFilterUtils.isOrganizationAdmin(user)) {
              this.logger.log('✅ Admin detected via TenantFilterUtils.isOrganizationAdmin');
              return true;
            }

            // Check roles array for 'admin' role name
            if (user.roles && Array.isArray(user.roles)) {
              const hasAdminRole = user.roles.some((role: any) => {
                // Handle both string role names (from JWT) and Role entities (if loaded)
                if (typeof role === 'string') {
                  return role === 'admin';
                }
                return role?.persona === 'admin' || role?.name === 'admin';
              });
              if (hasAdminRole) {
                this.logger.log(`✅ Admin detected via roles: ${JSON.stringify(user.roles)}`);
                return true;
              }
            }

            this.logger.log(
              `❌ User ${userId} is NOT an org admin. userOrganizations: ${JSON.stringify(user.userOrganizations)}, roles: ${JSON.stringify(user.roles)}`,
            );
            return false;
          })()
        : false;

      const queryBuilder = this.examRepository.createQueryBuilder('exam');
      let needsCourseJoin = false;

      // Apply user-based filtering
      if (userId && !isSuperadmin) {
        if (isOrgAdmin) {
          // Org admins see all exams in their organization(s)
          const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);
          this.logger.log(
            `🔍 Org admin detected. User: ${userId}, Organization IDs: ${JSON.stringify(organizationIds)}`,
          );
          if (organizationIds.length > 0) {
            // Filter by exam.organizationId OR course.organizationId (in case exam.organizationId is null)
            // Use COALESCE to handle null exam.organizationId by falling back to course.organizationId
            queryBuilder
              .leftJoin('exam.course', 'course')
              .andWhere(
                '(COALESCE(exam.organizationId, course.organizationId) IN (:...organizationIds))',
                { organizationIds },
              );
            needsCourseJoin = true;
            this.logger.log(
              `✅ Applied organization filter for org admin: ${organizationIds.join(', ')}`,
            );
            // Log the SQL query for debugging
            const sql = queryBuilder.getSql();
            this.logger.log(`🔍 SQL Query: ${sql}`);
            this.logger.log(`🔍 SQL Parameters: ${JSON.stringify(queryBuilder.getParameters())}`);
          } else {
            // If no organization IDs found, fall back to user's own exams and courses they teach
            this.logger.warn(
              `⚠️ Org admin user ${userId} has no organization IDs, falling back to own exams and courses they teach`,
            );
            // Use subquery to check if user is instructor of the course
            queryBuilder.andWhere(
              `(exam.created_by = :userId OR exam.instructorId = :userId OR exam.courseId IN (
                SELECT course_id FROM course WHERE instructor_id = :userId
              ))`,
              { userId },
            );
          }
        } else {
          // Regular users (instructors) see:
          // 1. Exams they created
          // 2. Exams where they are set as instructor
          // 3. Exams from courses where they are assigned as instructor
          this.logger.log(`👤 Regular user detected: ${userId}`);
          // Use subquery to check if user is instructor of the course
          // This is more reliable than joining since we can reference the column directly
          const whereCondition = `(exam.created_by = :userId OR exam.instructorId = :userId OR exam.courseId IN (
            SELECT course_id FROM course WHERE instructor_id = :userId
          ))`;
          this.logger.log(`🔍 Applying where condition for regular user: ${whereCondition}`);
          this.logger.log(`🔍 User ID being used: ${userId}`);
          queryBuilder.andWhere(whereCondition, { userId });
        }
      }

      if (search) {
        queryBuilder.andWhere(
          'exam.title ILIKE :search OR exam.description ILIKE :search',
          { search: `%${search}%` },
        );
      }

      if (status) {
        queryBuilder.andWhere('exam.status = :status', { status });
      }

      if (examCategory) {
        // Support comma-separated values (e.g. "pre_assessment,post_assessment")
        const categories = typeof examCategory === 'string'
          ? examCategory.split(',').map((c) => c.trim()).filter(Boolean)
          : [examCategory];
        if (categories.length > 1) {
          queryBuilder.andWhere('exam.examCategory IN (:...examCategories)', {
            examCategories: categories,
          });
        } else if (categories.length === 1) {
          queryBuilder.andWhere('exam.examCategory = :examCategory', {
            examCategory: categories[0],
          });
        }
      }

      if (examSubtype) {
        queryBuilder.andWhere('exam.examSubtype = :examSubtype', {
          examSubtype,
        });
      }

      if (courseId) {
        queryBuilder.andWhere('exam.courseId = :courseId', { courseId });
      }

      // Only apply instructorId filter if it's different from the current user
      // (when filtering for a specific instructor, not the current user)
      // The main user filter already handles showing exams for the current user
      if (instructorId && instructorId !== userId) {
        this.logger.log(`🔍 Additional instructorId filter applied for different instructor: ${instructorId}`);
        queryBuilder.andWhere('exam.instructorId = :instructorId', {
          instructorId,
        });
      } else if (instructorId && instructorId === userId) {
        this.logger.log(`🔍 instructorId parameter matches current user, skipping redundant filter`);
      } else {
        this.logger.log(`🔍 No instructorId parameter provided, skipping instructorId filter`);
      }

      // Filter exams with valid timeslots
      if (hasValidTimeslots) {
        queryBuilder
          .leftJoin('exam.timeslots', 'timeslot')
          .andWhere('timeslot.examId IS NOT NULL')
          .andWhere('timeslot.status = :timeslotStatus', {
            timeslotStatus: TimeslotStatus.AVAILABLE,
          })
          .andWhere('timeslot.currentBookings < timeslot.maxCapacity')
          .andWhere('timeslot.date > :currentDate', {
            currentDate: new Date().toISOString().split('T')[0],
          })
          .groupBy('exam.examId');
      }

      // Log the final query for debugging
      const finalSql = queryBuilder.getSql();
      const finalParams = queryBuilder.getParameters();
      this.logger.log(`🔍 Final SQL Query: ${finalSql}`);
      this.logger.log(`🔍 Final SQL Parameters: ${JSON.stringify(finalParams)}`);

      const [items, total] = await queryBuilder
        .skip(skip)
        .take(limit)
        .orderBy('exam.createdAt', 'DESC')
        .getManyAndCount();
      
      this.logger.log(`🔍 Query returned ${total} total exams, ${items.length} items`);

      // Get question counts and students taken counts for all exams in one query
      const questionCountMap = new Map<string, number>();
      const studentsTakenMap = new Map<string, number>();

      if (items.length > 0) {
        const examIds = items.map((exam) => exam.examId);

        // Get question counts
        const questionCounts = await this.questionRepository
          .createQueryBuilder('question')
          .select('question.examId', 'examId')
          .addSelect('COUNT(question.questionId)', 'count')
          .where('question.examId IN (:...examIds)', { examIds })
          .groupBy('question.examId')
          .getRawMany();

        // Get students assigned counts (distinct students who have been assigned/booked for each exam)
        // Count from ExamBooking, excluding cancelled bookings
        const studentsTakenCounts = await this.bookingRepository
          .createQueryBuilder('booking')
          .select('booking.examId', 'examId')
          .addSelect('COUNT(DISTINCT booking.userId)', 'count')
          .where('booking.examId IN (:...examIds)', { examIds })
          .andWhere('booking.status != :cancelledStatus', {
            cancelledStatus: BookingStatus.CANCELLED,
          })
          .groupBy('booking.examId')
          .getRawMany();

        // Populate maps
        questionCounts.forEach((item: any) => {
          questionCountMap.set(item.examId, parseInt(item.count, 10));
        });

        studentsTakenCounts.forEach((item: any) => {
          studentsTakenMap.set(item.examId, parseInt(item.count, 10));
        });
      }

      // Check for existing post-assessments for pre-assessment exams
      const preAssessmentExams = items.filter(
        (exam) => exam.examCategory === ExamCategory.PRE_ASSESSMENT,
      );

      let coursesWithPostAssessment = new Set<string>();
      if (preAssessmentExams.length > 0) {
        const courseIds = preAssessmentExams.map((exam) => exam.courseId);

        // Find all post-assessments for these courses
        const postAssessments = await this.examRepository.find({
          where: {
            courseId: In(courseIds),
            examCategory: ExamCategory.POST_ASSESSMENT,
          },
          select: ['courseId'],
        });

        coursesWithPostAssessment = new Set(
          postAssessments.map((exam) => exam.courseId),
        );
      }

      // Add questionCount, studentsTaken, and canGeneratePostAssessment to each exam
      const examsWithCounts = items.map((exam) => {
        const examWithCounts: any = {
          ...exam,
          questionCount: questionCountMap.get(exam.examId) || 0,
          studentsTaken: studentsTakenMap.get(exam.examId) || 0,
        };

        // Add canGeneratePostAssessment flag for pre-assessments
        if (exam.examCategory === ExamCategory.PRE_ASSESSMENT) {
          examWithCounts.canGeneratePostAssessment =
            !coursesWithPostAssessment.has(exam.courseId);
        } else {
          examWithCounts.canGeneratePostAssessment = false;
        }

        return examWithCounts;
      });

      return { items: examsWithCounts, total };
    } catch (error) {
      this.logger.error(`Failed to fetch exams: ${error.message}`, error.stack);
      throw new InternalServerErrorException('Failed to fetch exams');
    }
  }

  async findOne(examId: string, user?: User): Promise<Exam> {
    try {
      const exam = await this.examRepository.findOne({
        where: { examId },
        // Temporarily remove relations to avoid database column issues
        // relations: ['questions', 'rubrics'],
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Check if user has access to this exam
      if (user) {
        const isSuperadmin = UserFilterUtils.isSuperadmin(user);
        const userId = user.userId;

        if (!isSuperadmin) {
          if (exam.createdBy !== userId && exam.instructorId !== userId) {
            throw new NotFoundException(`Exam with ID ${examId} not found`);
          }
        }
      }

      return exam;
    } catch (error) {
      this.logger.error(`Failed to fetch exam: ${error.message}`, error.stack);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to fetch exam');
    }
  }

  async getExamSummary(examId: string): Promise<ExamSummaryDto> {
    try {
      // Get exam details
      const exam = await this.examRepository.findOne({
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Get total question count
      const totalQuestions = await this.questionRepository.count({
        where: { examId },
      });

      // Calculate total exam score (sum of all question points)
      const questionScores = await this.questionRepository
        .createQueryBuilder('question')
        .select('SUM(question.points)', 'totalScore')
        .where('question.examId = :examId', { examId })
        .getRawOne();

      const totalExamScore = parseInt(questionScores?.totalScore) || 0;

      const summary: ExamSummaryDto = {
        duration: exam.duration,
        totalQuestions,
        totalExamScore,
        passingScore: exam.passingScore,
        maxAttempts: exam.maxAttempts,
      };

      return summary;
    } catch (error) {
      this.logger.error(
        `Failed to fetch exam summary: ${error.message}`,
        error.stack,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to fetch exam summary');
    }
  }

  async update(examId: string, updateExamDto: UpdateExamDto): Promise<Exam> {
    try {
      const exam = await this.findOne(examId);

      // TODO: Uncomment this validation later if needed
      // Check if exam is published and prevent updates
      // if (exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot update a published exam');
      // }

      // Check for title conflict if title is being updated
      if (updateExamDto.title && updateExamDto.title !== exam.title) {
        const existingExam = await this.examRepository.findOne({
          where: { title: updateExamDto.title },
        });

        if (existingExam) {
          throw new ConflictException('Exam with this title already exists');
        }
      }

      // Validate exam type specific requirements if exam category is being updated
      if (updateExamDto.examCategory) {
        this.validateExamTypeRequirements({ ...exam, ...updateExamDto });
      }

      // Validate pre/post assessment constraints if exam category is being updated
      if (updateExamDto.examCategory || updateExamDto.courseId) {
        await this.validateAssessmentConstraints(
          { ...exam, ...updateExamDto },
          examId,
        );
      }

      Object.assign(exam, updateExamDto);

      if (updateExamDto.examDate) {
        exam.examDate = new Date(updateExamDto.examDate);
      }

      return await this.examRepository.save(exam);
    } catch (error) {
      this.logger.error(`Failed to update exam: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update exam');
    }
  }

  async remove(examId: string): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Step 1: Find the exam with all related data
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
        relations: ['questions', 'rubrics'],
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Step 2: Validate if exam can be deleted
      if (exam.status === ExamStatus.PUBLISHED) {
        // Check if there are any student attempts (you can add this check later)
        // For now, we'll allow deletion but log a warning
        this.logger.warn(`Deleting published exam: ${exam.title} (${examId})`);
      }

      // Step 3: Delete all related questions
      if (exam.questions && exam.questions.length > 0) {
        this.logger.log(
          `Deleting ${exam.questions.length} questions for exam ${examId}`,
        );
        await queryRunner.manager.remove(ExamQuestion, exam.questions);
      }

      // Step 4: Delete all related rubrics
      if (exam.rubrics && exam.rubrics.length > 0) {
        this.logger.log(
          `Deleting ${exam.rubrics.length} rubrics for exam ${examId}`,
        );
        await queryRunner.manager.remove(ExamRubric, exam.rubrics);
      }

      // Step 5: Delete the exam itself
      await queryRunner.manager.remove(Exam, exam);

      // Step 6: Commit the transaction
      await queryRunner.commitTransaction();

      this.logger.log(
        `Exam ${examId} (${exam.title}) deleted successfully with all related data`,
      );
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to delete exam ${examId}: ${error.message}`,
        error.stack,
      );

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to delete exam');
    } finally {
      // Release the query runner
      await queryRunner.release();
    }
  }

  // Question Management
  async addQuestion(
    examId: string,
    createQuestionDto: CreateQuestionDto,
  ): Promise<ExamQuestion> {
    try {
      const exam = await this.findOne(examId);

      if (exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException(
          'Cannot add questions to a published exam',
        );
      }

      // Validate question based on exam category
      this.validateQuestionForExamType(
        exam.examCategory,
        createQuestionDto,
        exam.examSubtype,
      );

      // For the new structure, we need to create the question in the library first
      // Then link it to the exam
      const questionLibrary =
        await this.questionLibraryService.create(createQuestionDto);

      const question = this.questionRepository.create({
        examId,
        questionLibraryId: questionLibrary.questionId,
        order: createQuestionDto.order || 1,
        points: createQuestionDto.points || 1,
      });

      return await this.questionRepository.save(question);
    } catch (error) {
      this.logger.error(
        `Failed to add question: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to add question');
    }
  }

  async updateQuestion(
    questionId: string,
    updateQuestionDto: Partial<CreateQuestionDto>,
  ): Promise<ExamQuestion> {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['exam'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${questionId} not found`);
      }

      // TODO: Uncomment this validation later if needed
      // if (question.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot update questions in a published exam');
      // }

      // Validate question based on exam category if question type is being updated
      if (updateQuestionDto.questionType) {
        this.validateQuestionForExamType(
          question.exam.examCategory,
          {
            ...question,
            ...updateQuestionDto,
          },
          question.exam.examSubtype,
        );
      }

      // Persist question content (options, questionText, etc.) to the question library
      const libraryFields = [
        'questionText',
        'questionType',
        'difficultyLevel',
        'category',
        'points',
        'options',
        'correctAnswer',
        'explanation',
        'isRequired',
      ] as const;
      const libraryUpdate: Record<string, unknown> = {};
      for (const key of libraryFields) {
        if (updateQuestionDto[key] !== undefined) {
          libraryUpdate[key] = updateQuestionDto[key];
        }
      }
      if (Object.keys(libraryUpdate).length > 0) {
        await this.questionLibraryService.update(
          question.questionLibraryId,
          libraryUpdate,
        );
      }

      // Persist exam-question-only fields (order, points on the exam link)
      const examQuestionUpdate: Partial<ExamQuestion> = {};
      if (updateQuestionDto.order !== undefined) {
        examQuestionUpdate.order = updateQuestionDto.order;
      }
      if (updateQuestionDto.points !== undefined) {
        examQuestionUpdate.points = updateQuestionDto.points;
      }
      Object.assign(question, examQuestionUpdate);
      const saved = await this.questionRepository.save(question);

      // Return with questionLibrary loaded so response includes updated options/content
      const withLibrary = await this.questionRepository.findOne({
        where: { questionId: saved.questionId },
        relations: ['questionLibrary'],
      });
      return withLibrary ?? saved;
    } catch (error) {
      this.logger.error(
        `Failed to update question: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update question');
    }
  }

  async removeQuestion(questionId: string): Promise<void> {
    try {
      const question = await this.questionRepository.findOne({
        where: { questionId },
        relations: ['exam'],
      });

      if (!question) {
        throw new NotFoundException(`Question with ID ${questionId} not found`);
      }

      // TODO: Uncomment this validation later if needed
      // if (question.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot remove questions from a published exam');
      // }

      await this.questionRepository.remove(question);
    } catch (error) {
      this.logger.error(
        `Failed to remove question: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to remove question');
    }
  }

  // Rubric Management (Only for Practicum exams)
  async addRubric(
    examId: string,
    createRubricDto: CreateRubricDto,
  ): Promise<ExamRubric> {
    try {
      const exam = await this.findOne(examId);

      // Only allow rubrics for Practicum exams
      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'Rubrics are only allowed for Practicum exams',
        );
      }

      if (exam.status === ExamStatus.PUBLISHED) {
        throw new BadRequestException('Cannot add rubrics to a published exam');
      }

      const rubric = this.rubricRepository.create({
        ...createRubricDto,
        examId,
      });

      return await this.rubricRepository.save(rubric);
    } catch (error) {
      this.logger.error(`Failed to add rubric: ${error.message}`, error.stack);
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to add rubric');
    }
  }

  async updateRubric(
    rubricId: string,
    updateRubricDto: Partial<CreateRubricDto>,
  ): Promise<ExamRubric> {
    try {
      const rubric = await this.rubricRepository.findOne({
        where: { rubricId },
        relations: ['exam'],
      });

      if (!rubric) {
        throw new NotFoundException(`Rubric with ID ${rubricId} not found`);
      }

      if (rubric.exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'Rubrics are only allowed for Practicum exams',
        );
      }

      // TODO: Uncomment this validation later if needed
      // if (rubric.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot update rubrics in a published exam');
      // }

      Object.assign(rubric, updateRubricDto);
      return await this.rubricRepository.save(rubric);
    } catch (error) {
      this.logger.error(
        `Failed to update rubric: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update rubric');
    }
  }

  async removeRubric(rubricId: string): Promise<void> {
    try {
      const rubric = await this.rubricRepository.findOne({
        where: { rubricId },
        relations: ['exam'],
      });

      if (!rubric) {
        throw new NotFoundException(`Rubric with ID ${rubricId} not found`);
      }

      if (rubric.exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'Rubrics are only allowed for Practicum exams',
        );
      }

      // TODO: Uncomment this validation later if needed
      // if (rubric.exam.status === ExamStatus.PUBLISHED) {
      //   throw new BadRequestException('Cannot remove rubrics from a published exam');
      // }

      await this.rubricRepository.remove(rubric);
    } catch (error) {
      this.logger.error(
        `Failed to remove rubric: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to remove rubric');
    }
  }

  // Publishing and Scheduling
  async publishExam(
    examId: string,
    publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    // Use database transaction to ensure data consistency
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException('Exam not found');
      }

      // Validate exam based on exam category
      if (exam.examCategory === ExamCategory.PRACTICUM) {
        // For practicum exams, check for questions and criteria
        const hasQuestions =
          exam.problem &&
          typeof exam.problem === 'object' &&
          exam.problem.questions &&
          Array.isArray(exam.problem.questions) &&
          exam.problem.questions.length > 0;

        const hasCriteria =
          exam.rubric &&
          typeof exam.rubric === 'object' &&
          exam.rubric.criteria &&
          Array.isArray(exam.rubric.criteria) &&
          exam.rubric.criteria.length > 0;

        // Support legacy format for backward compatibility
        const hasLegacyProblem = exam.problem && !hasQuestions;
        const hasLegacyRubric = exam.rubric && !hasCriteria;

        if (!hasQuestions && !hasLegacyProblem) {
          throw new BadRequestException(
            'Cannot publish practicum exam without assessment questions',
          );
        }
        if (!hasCriteria && !hasLegacyRubric) {
          throw new BadRequestException(
            'Cannot publish practicum exam without rubric criteria',
          );
        }
      } else {
        // For other exam types (Proctored, Practice Assignment), check for questions
        const questionCount = await queryRunner.manager.count(ExamQuestion, {
          where: { examId },
        });

        if (questionCount === 0) {
          throw new BadRequestException(
            'Cannot publish exam without questions',
          );
        }
      }

      // Validate exam type specific requirements for publishing
      this.validateExamForPublishing(exam);

      // Update exam status
      exam.status = publishExamDto.status;
      exam.isActive = publishExamDto.isActive ?? true;

      if (publishExamDto.status === ExamStatus.PUBLISHED) {
        exam.publishedAt = new Date();
      } else if (
        publishExamDto.status === ExamStatus.SCHEDULED &&
        publishExamDto.scheduledFor
      ) {
        exam.scheduledFor = new Date(publishExamDto.scheduledFor);
      }

      const savedExam = await queryRunner.manager.save(Exam, exam);

      // Commit transaction
      await queryRunner.commitTransaction();

      this.logger.log(
        `Exam ${examId} published successfully with status: ${publishExamDto.status}`,
      );

      return savedExam;
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to publish exam: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to publish exam');
    } finally {
      // Release query runner
      await queryRunner.release();
    }
  }

  // Helper methods for validation
  private validateExamTypeRequirements(examData: any): void {
    const { examCategory, examSubtype } = examData;

    // Pre-Assessment and Post-Assessment should not have subtypes
    if (
      examCategory === ExamCategory.PRE_ASSESSMENT ||
      examCategory === ExamCategory.POST_ASSESSMENT
    ) {
      if (examSubtype) {
        throw new BadRequestException(
          `${examCategory === ExamCategory.PRE_ASSESSMENT ? 'Pre-Assessment' : 'Post-Assessment'} exams cannot have a subtype. They are standalone assessment types.`,
        );
      }
    }

    // Practicum, Proctored, and Practice Assignment must have valid subtypes
    if (
      examCategory === ExamCategory.PRACTICUM ||
      examCategory === ExamCategory.PROCTORED ||
      examCategory === ExamCategory.PRACTICE_ASSIGNMENT
    ) {
      if (!examSubtype) {
        throw new BadRequestException(
          `${examCategory} exams must have a subtype (final, midterm, quiz, assignment, practical, project, or homework).`,
        );
      }

      // Validate subtype is one of the allowed values
      const validSubtypes = [
        ExamSubtype.FINAL,
        ExamSubtype.MIDTERM,
        ExamSubtype.QUIZ,
        ExamSubtype.ASSIGNMENT,
        ExamSubtype.PRACTICAL,
        ExamSubtype.PROJECT,
        ExamSubtype.HOMEWORK,
      ];

      if (!validSubtypes.includes(examSubtype)) {
        throw new BadRequestException(
          `Invalid subtype for ${examCategory} exam. Allowed subtypes are: final, midterm, quiz, assignment, practical, project, homework.`,
        );
      }
    }
  }

  private async validateAssessmentConstraints(
    examData: any,
    examId?: string,
  ): Promise<void> {
    const { examCategory, courseId } = examData;

    // Check if this is a pre or post assessment
    if (
      examCategory === ExamCategory.PRE_ASSESSMENT ||
      examCategory === ExamCategory.POST_ASSESSMENT
    ) {
      // Check if one already exists for this course
      const existingAssessment = await this.examRepository.findOne({
        where: {
          courseId: courseId,
          examCategory: examCategory,
          ...(examId && { examId: Not(examId) }), // Exclude current exam when updating
        },
      });

      if (existingAssessment) {
        const assessmentType =
          examCategory === ExamCategory.PRE_ASSESSMENT
            ? 'Pre-assessment'
            : 'Post-assessment';
        throw new ConflictException(
          `A ${assessmentType} already exists for this course. Only one ${assessmentType.toLowerCase()} is allowed per course.`,
        );
      }
    }
  }

  private validateQuestionForExamType(
    examCategory: ExamCategory,
    questionData: any,
    examSubtype?: ExamSubtype | null,
  ): void {
    // For Proctored, Practice Assignment, Pre-Assessment, and Post-Assessment exams, ensure difficulty level is set
    if (
      (examCategory === ExamCategory.PROCTORED ||
        examCategory === ExamCategory.PRACTICE_ASSIGNMENT ||
        examCategory === ExamCategory.PRE_ASSESSMENT ||
        examCategory === ExamCategory.POST_ASSESSMENT) &&
      !questionData.difficultyLevel
    ) {
      throw new BadRequestException(
        'Difficulty level is required for Proctored, Practice Assignment, Pre-Assessment, and Post-Assessment exams',
      );
    }

    // Validate question types based on exam category
    if (
      examCategory === ExamCategory.PROCTORED ||
      examCategory === ExamCategory.PRACTICE_ASSIGNMENT ||
      examCategory === ExamCategory.PRE_ASSESSMENT ||
      examCategory === ExamCategory.POST_ASSESSMENT
    ) {
      // Base allowed types for regular exams
      const baseAllowedTypes = [
        'multiple_choice',
        'true_false',
        'short_answer',
        'fill_in_the_blank',
        'numerical',
      ];

      // Additional allowed types for pre/post assessments
      const assessmentAllowedTypes = [
        'likert_scale',
        'ranking',
        'rating',
        'single_choice',
        'text',
        'long_text',
      ];

      // Determine allowed types based on exam category
      const isAssessment =
        examCategory === ExamCategory.PRE_ASSESSMENT ||
        examCategory === ExamCategory.POST_ASSESSMENT;
      const allowedTypes = isAssessment
        ? [...baseAllowedTypes, ...assessmentAllowedTypes]
        : baseAllowedTypes;

      if (!allowedTypes.includes(questionData.questionType)) {
        const categoryInfo = isAssessment
          ? ' (assessments support advanced question types)'
          : '';
        throw new BadRequestException(
          `Question type ${questionData.questionType} is not allowed for ${examCategory} exams${categoryInfo}`,
        );
      }
    }
  }

  private async validateExamForPublishing(exam: Exam): Promise<void> {
    // For Proctored, Practice Assignment, Pre-Assessment, and Post-Assessment exams, ensure questions exist
    if (
      exam.examCategory === ExamCategory.PROCTORED ||
      exam.examCategory === ExamCategory.PRACTICE_ASSIGNMENT ||
      exam.examCategory === ExamCategory.PRE_ASSESSMENT ||
      exam.examCategory === ExamCategory.POST_ASSESSMENT
    ) {
      const questions = await this.getQuestions(exam.examId);
      if (questions.length === 0) {
        throw new BadRequestException(
          'Proctored, Practice Assignment, and Assessment exams must have at least one question',
        );
      }
    }
  }

  // Practicum-specific methods
  async updatePracticumProblem(examId: string, problemData: any): Promise<any> {
    try {
      this.logger.log(`Updating practicum problem for exam ${examId}`);
      this.logger.log(`Problem data: ${JSON.stringify(problemData)}`);

      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for practicum exams',
        );
      }

      // Ensure questions array exists and assign IDs if missing
      const questions = problemData.questions || [];
      
      // Validate that all questions have marks assigned
      const questionsWithoutMarks = questions.filter(
        (q: any) => q.marks === undefined || q.marks === null,
      );
      if (questionsWithoutMarks.length > 0) {
        throw new BadRequestException({
          message: 'All questions must have marks assigned',
          error: 'Bad Request',
          details: {
            questionsWithoutMarks: questionsWithoutMarks.length,
            totalQuestions: questions.length,
          },
        });
      }

      // Calculate total marks assigned
      const totalMarks = questions.reduce(
        (sum: number, q: any) => sum + (q.marks || 0),
        0,
      );

      // Validate that total marks don't exceed exam score
      if (totalMarks > exam.examScore) {
        const exceededBy = totalMarks - exam.examScore;
        throw new BadRequestException({
          message: `Total marks assigned (${totalMarks}) exceeds exam total marks (${exam.examScore}). Exceeded by ${exceededBy} marks.`,
          error: 'Bad Request',
          details: {
            totalAssignedMarks: totalMarks,
            totalAllowedMarks: exam.examScore,
            exceededBy: exceededBy,
            remainingMarks: 0,
          },
        });
      }

      const processedQuestions = questions.map((question: any, index: number) => {
        // Generate ID if not provided
        if (!question.id) {
          question.id = `question-${Date.now()}-${index}`;
        }
        // Ensure order is set
        if (question.order === undefined || question.order === null) {
          question.order = index + 1;
        }
        // Default required to true if not specified
        if (question.required === undefined || question.required === null) {
          question.required = true;
        }
        // Ensure marks is a number
        if (typeof question.marks !== 'number') {
          question.marks = Number(question.marks);
        }
        return question;
      });

      const processedData = {
        questions: processedQuestions,
      };

      // Save problem data to database
      const updateResult = await this.examRepository.update(examId, {
        problem: processedData,
        updatedAt: new Date(),
      });

      this.logger.log(`Update result: ${JSON.stringify(updateResult)}`);

      if (updateResult.affected === 0) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Calculate remaining marks for response
      const remainingMarks = exam.examScore - totalMarks;

      return {
        message: 'Problem updated successfully',
        problemData: processedData,
        examId,
        updatedAt: new Date(),
        marksSummary: {
          totalAssignedMarks: totalMarks,
          totalAllowedMarks: exam.examScore,
          remainingMarks: remainingMarks,
        },
      };
    } catch (error) {
      this.logger.error(
        `Failed to update practicum problem: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to update practicum problem: ${error.message}`,
      );
    }
  }

  async updatePracticumRubric(examId: string, rubricData: any): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for practicum exams',
        );
      }

      // Ensure criteria array exists and assign IDs if missing
      const criteria = rubricData.criteria || [];
      const processedCriteria = criteria.map((criterion: any, index: number) => {
        // Generate ID if not provided
        if (!criterion.id) {
          criterion.id = `criterion-${Date.now()}-${index}`;
        }
        // Ensure order is set
        if (criterion.order === undefined || criterion.order === null) {
          criterion.order = index + 1;
        }
        return criterion;
      });

      const processedData = {
        criteria: processedCriteria,
      };

      // Save rubric data to database
      const updatedExam = await this.examRepository.update(examId, {
        rubric: processedData,
        updatedAt: new Date(),
      });

      return { message: 'Rubric updated successfully', rubricData: processedData };
    } catch (error) {
      this.logger.error(
        `Failed to update practicum rubric: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to update practicum rubric',
      );
    }
  }

  async getPracticumExamPreview(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for practicum exams',
        );
      }

      // Check for questions in new format
      const hasQuestions =
        exam.problem &&
        typeof exam.problem === 'object' &&
        exam.problem.questions &&
        Array.isArray(exam.problem.questions) &&
        exam.problem.questions.length > 0;

      // Check for criteria in new format
      const hasCriteria =
        exam.rubric &&
        typeof exam.rubric === 'object' &&
        exam.rubric.criteria &&
        Array.isArray(exam.rubric.criteria) &&
        exam.rubric.criteria.length > 0;

      // Count questions
      const questionCount = hasQuestions
        ? exam.problem.questions.length
        : exam.problem
          ? 1
          : 0; // Legacy format counts as 1

      // Get problem details - support both new and legacy formats
      let problemDetails: any = null;
      let questionsList: any[] = [];
      let requiredQuestionsCount = 0;
      let totalAssignedMarks = 0;

      if (exam.problem) {
        if (hasQuestions) {
          // New format - extract question details
          questionsList = exam.problem.questions.map((q: any, index: number) => ({
            id: q.id || `question-${index + 1}`,
            order: q.order || index + 1,
            content: q.content || '',
            required: q.required !== undefined ? q.required : true,
            marks: q.marks !== undefined && q.marks !== null ? Number(q.marks) : 0,
            contentPreview: q.content
              ? q.content.substring(0, 100) + (q.content.length > 100 ? '...' : '')
              : '',
          }));
          requiredQuestionsCount = questionsList.filter((q) => q.required).length;
          
          // Calculate total assigned marks
          totalAssignedMarks = questionsList.reduce(
            (sum: number, q: any) => sum + (q.marks || 0),
            0,
          );

          problemDetails = {
            questionCount: exam.problem.questions.length,
            requiredCount: requiredQuestionsCount,
            optionalCount: exam.problem.questions.length - requiredQuestionsCount,
            questions: questionsList,
          };
        } else {
          // Legacy format - no marks assigned
          problemDetails = {
            questionCount: 1,
            requiredCount: 1,
            optionalCount: 0,
            questions: [
              {
                id: 'legacy-question-1',
                order: 1,
                content: exam.problem.description || exam.problem.title || 'Legacy problem',
                required: true,
                marks: 0, // Legacy format has no marks
                contentPreview: (exam.problem.description || exam.problem.title || '').substring(0, 100),
              },
            ],
            legacyFormat: true,
            title: exam.problem.title,
            description: exam.problem.description,
          };
          // For legacy format, totalAssignedMarks remains 0
        }
      }

      // Calculate remaining marks after processing questions
      const remainingMarks = (exam.examScore || 0) - totalAssignedMarks;

      const summary = {
        duration: exam.duration,
        problems: questionCount,
        maxMarks: exam.examScore || 0, // Use actual exam score
        totalAssignedMarks: totalAssignedMarks,
        remainingMarks: remainingMarks,
        passingScore: exam.passingScore,
        attempts:
          exam.maxAttempts === -1 ? 'Unlimited' : exam.maxAttempts.toString(),
      };

      // Get rubric details - support both new and legacy formats
      let rubricDetails: any = null;
      let criteriaList: any[] = [];

      if (exam.rubric) {
        if (hasCriteria) {
          // New format - extract criteria details
          criteriaList = exam.rubric.criteria.map((c: any, index: number) => ({
            id: c.id || `criterion-${index + 1}`,
            order: c.order || index + 1,
            content: c.content || '',
            contentPreview: c.content
              ? c.content.substring(0, 100) + (c.content.length > 100 ? '...' : '')
              : '',
          }));

          rubricDetails = {
            criteriaCount: exam.rubric.criteria.length,
            criteria: criteriaList,
          };
        } else {
          // Legacy format - convert criteria object to array
          criteriaList = [];
          if (exam.rubric.criteria && typeof exam.rubric.criteria === 'object') {
            let order = 1;
            for (const [key, value] of Object.entries(exam.rubric.criteria)) {
              if (value && typeof value === 'object' && 'criteria' in value) {
                const criterionContent = (value as any).criteria || key;
                criteriaList.push({
                  id: `legacy-criterion-${key}`,
                  order: order++,
                  content: criterionContent,
                  contentPreview: criterionContent.substring(0, 100) + (criterionContent.length > 100 ? '...' : ''),
                  maxPoints: (value as any).maxPoints,
                });
              }
            }
          }

          rubricDetails = {
            criteriaCount: criteriaList.length,
            criteria: criteriaList,
            legacyFormat: true,
            title: exam.rubric.title,
            instructions: exam.rubric.instructions,
            totalPoints: exam.rubric.totalPoints,
          };
        }
      }

      const missingFields: string[] = [];
      const validationMessages: string[] = [];

      if (!hasQuestions && !exam.problem) {
        missingFields.push('assessment');
        validationMessages.push('Assessment questions are required');
      } else if (hasQuestions && exam.problem.questions.length === 0) {
        missingFields.push('assessment');
        validationMessages.push('At least one assessment question is required');
      }

      if (!hasCriteria && !exam.rubric) {
        missingFields.push('rubric');
        validationMessages.push('Rubric criteria are required');
      } else if (hasCriteria && exam.rubric.criteria.length === 0) {
        missingFields.push('rubric');
        validationMessages.push('At least one rubric criterion is required');
      }

      // Marks validation
      const marksExceeded = totalAssignedMarks > (exam.examScore || 0);
      const marksExceededBy = marksExceeded
        ? totalAssignedMarks - (exam.examScore || 0)
        : 0;
      const marksValid = !marksExceeded;

      // Add marks validation message if needed
      if (marksExceeded) {
        validationMessages.push(
          `Total marks assigned (${totalAssignedMarks}) exceeds exam total marks (${exam.examScore || 0}). Exceeded by ${marksExceededBy} marks.`,
        );
      }

      const validation = {
        hasProblem: hasQuestions || !!exam.problem,
        hasRubric: hasCriteria || !!exam.rubric,
        isComplete:
          (hasQuestions || !!exam.problem) &&
          (hasCriteria || !!exam.rubric) &&
          marksValid,
        missingFields,
        messages: validationMessages,
        marksValid: marksValid,
        totalAssignedMarks: totalAssignedMarks,
        remainingMarks: remainingMarks,
        marksExceeded: marksExceeded,
        marksExceededBy: marksExceededBy,
        details: {
          assessment: {
            exists: hasQuestions || !!exam.problem,
            questionCount: problemDetails?.questionCount || 0,
            requiredCount: problemDetails?.requiredCount || 0,
            optionalCount: problemDetails?.optionalCount || 0,
            status: (hasQuestions || !!exam.problem)
              ? problemDetails?.questionCount > 0
                ? 'complete'
                : 'incomplete'
              : 'missing',
          },
          rubric: {
            exists: hasCriteria || !!exam.rubric,
            criteriaCount: rubricDetails?.criteriaCount || 0,
            status: (hasCriteria || !!exam.rubric)
              ? rubricDetails?.criteriaCount > 0
                ? 'complete'
                : 'incomplete'
              : 'missing',
          },
        },
      };

      return {
        examId: exam.examId,
        examTitle: exam.title,
        examDescription: exam.description,
        summary,
        assessment: problemDetails,
        rubric: rubricDetails,
        validation,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get practicum exam preview: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get practicum exam preview',
      );
    }
  }

  async startPracticumExam(examId: string, userId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for practicum exams',
        );
      }

      if (exam.status !== 'published') {
        throw new BadRequestException('Exam is not published yet');
      }

      // For now, we'll create a simple instance object
      // In a full implementation, you'd have a PracticumInstance entity
      const instance = {
        instanceId: `instance-${Date.now()}`,
        examId: exam.examId,
        userId,
        problem: exam.problem,
        duration: exam.duration,
        startedAt: new Date(),
        status: 'started',
      };

      return instance;
    } catch (error) {
      this.logger.error(
        `Failed to start practicum exam: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to start practicum exam');
    }
  }

  async submitPracticumSolution(
    instanceId: string,
    submissionData: any,
    userId: string,
  ): Promise<any> {
    try {
      // For now, we'll simulate instance retrieval
      // In a full implementation, you'd query the PracticumInstance entity
      const instance = {
        instanceId,
        examId: 'exam-123', // This would come from the actual instance
        userId,
        status: 'submitted',
        submittedAt: new Date(),
        timeSpent: submissionData.timeSpent,
        solution: submissionData.solution,
        language: submissionData.language,
      };

      return instance;
    } catch (error) {
      this.logger.error(
        `Failed to submit practicum solution: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to submit practicum solution',
      );
    }
  }

  async getMyPracticumInstances(userId: string): Promise<any[]> {
    try {
      // For now, we'll return an empty array
      // In a full implementation, you'd query the PracticumInstance entity
      return [];
    } catch (error) {
      this.logger.error(
        `Failed to get practicum instances: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get practicum instances',
      );
    }
  }

  async gradePracticumInstance(
    instanceId: string,
    gradingData: any,
    graderId: string,
  ): Promise<any> {
    try {
      // For now, we'll simulate grading
      // In a full implementation, you'd update the PracticumInstance entity
      const gradedInstance = {
        instanceId,
        examId: 'exam-123', // This would come from the actual instance
        status: 'graded',
        score: gradingData.totalScore,
        percentage: (gradingData.totalScore / 100) * 100,
        passed: gradingData.totalScore >= 70,
        feedback: gradingData.feedback,
        gradedAt: new Date(),
        gradedBy: graderId,
        rubricScores: gradingData.scores,
      };

      return gradedInstance;
    } catch (error) {
      this.logger.error(
        `Failed to grade practicum instance: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to grade practicum instance',
      );
    }
  }

  async getPracticumExamAnalytics(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for practicum exams',
        );
      }

      // For now, we'll return mock analytics
      // In a full implementation, you'd calculate real analytics from instances
      return {
        examId: exam.examId,
        title: exam.title,
        totalAttempts: 25,
        completedAttempts: 22,
        gradedAttempts: 20,
        averageScore: 78.5,
        passRate: 85.0,
        status: exam.status,
        rubricBreakdown: exam.rubric
          ? {
              functionality: { averageScore: 32.5, maxPoints: 40 },
              codeQuality: { averageScore: 24.2, maxPoints: 30 },
              documentation: { averageScore: 15.8, maxPoints: 20 },
              efficiency: { averageScore: 8.0, maxPoints: 10 },
            }
          : null,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get practicum exam analytics: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get practicum exam analytics',
      );
    }
  }

  async checkPracticumFields(): Promise<any> {
    try {
      // Try to query the exam table to see if practicum fields exist
      const exam = await this.examRepository.findOne({
        where: {},
        select: ['examId', 'title', 'problem', 'rubric', 'examScore'],
      });

      return {
        hasProblemField: 'problem' in (exam || {}),
        hasRubricField: 'rubric' in (exam || {}),
        hasExamScoreField: 'examScore' in (exam || {}),
        examExists: !!exam,
      };
    } catch (error) {
      this.logger.error(
        `Failed to check practicum fields: ${error.message}`,
        error.stack,
      );
      throw error;
    }
  }

  async getCompletePracticumExam(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for practicum exams',
        );
      }

      // Get preview data
      const preview = await this.getPracticumExamPreview(examId);

      // Get actual problem data from database or use default
      let problemData: any = {
        questions: [],
      };

      // Try to get actual problem data from database
      try {
        if (exam.problem && typeof exam.problem === 'object') {
          // Check if it's the new format (with questions array)
          if (exam.problem.questions && Array.isArray(exam.problem.questions)) {
            problemData = {
              questions: exam.problem.questions,
            };
          } else {
            // Legacy format - convert to new format
            // If old format exists, create a single question from it
            const legacyQuestion = {
              id: 'legacy-question-1',
              content: exam.problem.description || exam.problem.title || 'Assessment Problem',
              required: true,
              order: 1,
              marks: 0, // Legacy format has no marks
            };
            problemData = {
              questions: [legacyQuestion],
            };
          }
        }
      } catch (error) {
        this.logger.warn(
          `Could not load problem data from database: ${error.message}`,
        );
      }

      // Get actual rubric data from database or use default
      let rubricData: any = {
        criteria: [],
      };

      // Try to get actual rubric data from database
      try {
        if (exam.rubric && typeof exam.rubric === 'object') {
          // Check if it's the new format (with criteria array)
          if (exam.rubric.criteria && Array.isArray(exam.rubric.criteria)) {
            rubricData = {
              criteria: exam.rubric.criteria,
            };
          } else {
            // Legacy format - convert to new format
            // If old format exists, convert criteria object to array
            const criteriaArray: any[] = [];
            if (exam.rubric.criteria && typeof exam.rubric.criteria === 'object') {
              let order = 1;
              for (const [key, value] of Object.entries(exam.rubric.criteria)) {
                if (value && typeof value === 'object' && 'criteria' in value) {
                  criteriaArray.push({
                    id: `legacy-criterion-${key}`,
                    content: (value as any).criteria || key,
                    order: order++,
                  });
                }
              }
            }
            rubricData = {
              criteria: criteriaArray.length > 0 ? criteriaArray : [],
            };
          }
        }
      } catch (error) {
        this.logger.warn(
          `Could not load rubric data from database: ${error.message}`,
        );
      }

      // Build complete response
      const completeExam = {
        // Basic exam details (Tab 1)
        examId: exam.examId,
        title: exam.title,
        description: exam.description,
        courseId: exam.courseId,
        duration: exam.duration,
        examCategory: exam.examCategory,
        examSubtype: exam.examSubtype,
        examScore: exam.examScore,
        passingScore: exam.passingScore,
        examDate: exam.examDate,
        maxAttempts: exam.maxAttempts,
        instructions: exam.instructions,
        status: exam.status,
        publishedAt: exam.publishedAt,
        scheduledFor: exam.scheduledFor,
        isActive: exam.isActive,
        createdAt: exam.createdAt,
        updatedAt: exam.updatedAt,

        // Problem details (Tab 2) - actual data from database
        problem: problemData,

        // Rubric details (Tab 3) - actual data from database
        rubric: rubricData,

        // Preview data (Tab 4)
        preview: preview,

        // Additional metadata
        metadata: {
          isComplete: preview.validation.isComplete,
          missingFields: preview.validation.missingFields,
          canPublish: preview.validation.isComplete && exam.status === 'draft',
          lastUpdated: exam.updatedAt,
        },
      };

      return completeExam;
    } catch (error) {
      this.logger.error(
        `Failed to get complete practicum exam: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get complete practicum exam',
      );
    }
  }

  // Proctored-specific methods
  async getProctoredExamPreview(examId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory === ExamCategory.PRACTICUM) {
        throw new BadRequestException(
          'This endpoint is only for proctored or practice assignment exams',
        );
      }

      // Get questions count
      const questionCount = await this.questionRepository.count({
        where: { examId },
      });

      const summary = {
        duration: exam.duration,
        questions: questionCount,
        maxMarks: 0, // Will be calculated from questions
        passingScore: exam.passingScore,
        attempts:
          exam.maxAttempts === -1 ? 'Unlimited' : exam.maxAttempts.toString(),
      };

      const missingFields: string[] = [];
      if (questionCount === 0) missingFields.push('questions');

      const validation = {
        hasQuestions: questionCount > 0,
        allQuestionsHaveDifficulty: true, // Will be checked when questions are loaded
        isComplete: questionCount > 0,
        missingFields,
      };

      return {
        examId: exam.examId,
        summary,
        validation,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get proctored exam preview: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get proctored exam preview',
      );
    }
  }

  async startProctoredExam(examId: string, userId: string): Promise<any> {
    try {
      const exam = await this.findOne(examId);

      if (exam.examCategory !== ExamCategory.PROCTORED) {
        throw new BadRequestException(
          'This endpoint is only for proctored exams',
        );
      }

      if (exam.status !== 'published') {
        throw new BadRequestException('Exam is not published yet');
      }

      // For now, we'll create a simple instance object
      // In a full implementation, you'd have a ProctoredInstance entity
      const instance = {
        instanceId: `instance-${Date.now()}`,
        examId: exam.examId,
        userId,
        questions: [], // Will be loaded from exam questions
        duration: exam.duration,
        startedAt: new Date(),
        status: 'started',
      };

      return instance;
    } catch (error) {
      this.logger.error(
        `Failed to start proctored exam: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to start proctored exam');
    }
  }

  async submitProctoredExam(
    instanceId: string,
    submissionData: any,
    userId: string,
  ): Promise<any> {
    try {
      // For now, we'll simulate instance submission
      // In a full implementation, you'd query the ProctoredInstance entity
      const submission = {
        instanceId,
        examId: 'exam-123', // This would come from the actual instance
        userId,
        status: 'submitted',
        submittedAt: new Date(),
        timeSpent: submissionData.timeSpent,
        answers: submissionData.answers,
        score: 0, // Will be calculated based on answers
      };

      return submission;
    } catch (error) {
      this.logger.error(
        `Failed to submit proctored exam: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to submit proctored exam');
    }
  }

  async getMyProctoredInstances(userId: string): Promise<any[]> {
    try {
      // For now, we'll return mock data
      // In a full implementation, you'd query the ProctoredInstance entity
      return [
        {
          instanceId: 'instance-1',
          examId: 'exam-123',
          examTitle: 'Sample Proctored Exam',
          status: 'completed',
          startedAt: new Date(),
          submittedAt: new Date(),
          score: 85,
        },
      ];
    } catch (error) {
      this.logger.error(
        `Failed to get proctored instances: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get proctored instances',
      );
    }
  }

  async getQuestions(examId: string): Promise<ExamQuestion[]> {
    try {
      const exam = await this.findOne(examId);

      const questions = await this.questionRepository.find({
        where: { examId },
        order: { order: 'ASC' },
        relations: ['questionLibrary'],
      });

      return questions;
    } catch (error) {
      this.logger.error(
        `Failed to get questions: ${error.message}`,
        error.stack,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get questions');
    }
  }

  async getQuestionsByCategory(
    examId: string,
    category: string,
  ): Promise<ExamQuestion[]> {
    try {
      const exam = await this.findOne(examId);

      // For the new structure, we need to get questions from the library by category
      // and then filter by exam
      const questions = await this.questionRepository
        .createQueryBuilder('eq')
        .leftJoinAndSelect('eq.questionLibrary', 'ql')
        .where('eq.examId = :examId', { examId })
        .andWhere('ql.category = :category', { category })
        .orderBy('eq.order', 'ASC')
        .getMany();

      return questions;
    } catch (error) {
      this.logger.error(
        `Failed to get questions by category: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      throw new InternalServerErrorException(
        'Failed to get questions by category',
      );
    }
  }

  async getQuestionCategories(): Promise<any> {
    try {
      // Return hardcoded categories for now to ensure it works
      const categories = [
        { key: 'GENERAL', value: 'general', label: 'General' },
        { key: 'SCIENCE', value: 'science', label: 'Science' },
        { key: 'MATHEMATICS', value: 'mathematics', label: 'Mathematics' },
        { key: 'PROGRAMMING', value: 'programming', label: 'Programming' },
        { key: 'LITERATURE', value: 'literature', label: 'Literature' },
        { key: 'HISTORY', value: 'history', label: 'History' },
        { key: 'GEOGRAPHY', value: 'geography', label: 'Geography' },
        { key: 'PHYSICS', value: 'physics', label: 'Physics' },
        { key: 'CHEMISTRY', value: 'chemistry', label: 'Chemistry' },
        { key: 'BIOLOGY', value: 'biology', label: 'Biology' },
        {
          key: 'COMPUTER_SCIENCE',
          value: 'computer_science',
          label: 'Computer Science',
        },
        { key: 'BUSINESS', value: 'business', label: 'Business' },
        { key: 'ECONOMICS', value: 'economics', label: 'Economics' },
        { key: 'PSYCHOLOGY', value: 'psychology', label: 'Psychology' },
        { key: 'SOCIOLOGY', value: 'sociology', label: 'Sociology' },
        { key: 'OTHER', value: 'other', label: 'Other' },
      ];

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

  async getQuestionsFromLibrary(params: {
    page?: number;
    limit?: number;
    search?: string;
    questionType?: string;
    difficultyLevel?: string;
    category?: string;
  }): Promise<any> {
    try {
      return await this.questionLibraryService.findAll({
        page: params.page,
        limit: params.limit,
        search: params.search,
        questionType: params.questionType as any,
        difficultyLevel: params.difficultyLevel as any,
        category: params.category as any,
        isActive: true,
      });
    } catch (error) {
      this.logger.error(
        `Failed to get questions from library: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get questions from library',
      );
    }
  }

  async duplicateExam(examId: string, newTitle?: string): Promise<Exam> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Step 1: Find the original exam with all related data
      const originalExam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
        relations: ['questions', 'rubrics'],
      });

      if (!originalExam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Step 2: Create a copy of the exam
      const duplicatedExam = queryRunner.manager.create(Exam, {
        title: newTitle || `${originalExam.title} (Copy)`,
        description: originalExam.description,
        examCategory: originalExam.examCategory,
        examSubtype: originalExam.examSubtype,
        maxAttempts: originalExam.maxAttempts,
        courseId: originalExam.courseId,
        passingScore: originalExam.passingScore,
        duration: originalExam.duration,
        examDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
        instructions: originalExam.instructions,
        status: ExamStatus.DRAFT, // Always start as draft
        isActive: false, // Always start as inactive
        createdBy: originalExam.createdBy, // Copy the creator
        instructorId: originalExam.instructorId, // Copy the instructor (required field)
        problem: originalExam.problem, // Copy practicum problem
        rubric: originalExam.rubric, // Copy practicum rubric
        examScore: originalExam.examScore, // Copy exam score
      });

      // Step 3: Save the duplicated exam
      const savedExam = await queryRunner.manager.save(Exam, duplicatedExam);
      this.logger.log(
        `Created duplicated exam: ${savedExam.examId} (${savedExam.title})`,
      );

      // Step 4: Duplicate all questions
      if (originalExam.questions && originalExam.questions.length > 0) {
        this.logger.log(
          `Duplicating ${originalExam.questions.length} questions`,
        );

        // For the new structure, we'll skip duplicating questions for now
        // as it requires complex logic to handle the question library
        this.logger.log(
          'Skipping question duplication - use question library instead',
        );
      }

      // Step 5: Duplicate all rubrics
      if (originalExam.rubrics && originalExam.rubrics.length > 0) {
        this.logger.log(`Duplicating ${originalExam.rubrics.length} rubrics`);

        for (const originalRubric of originalExam.rubrics) {
          const duplicatedRubric = queryRunner.manager.create(ExamRubric, {
            examId: savedExam.examId,
            title: originalRubric.title,
            description: originalRubric.description,
            criteria: originalRubric.criteria,
            instructions: originalRubric.instructions,
            isActive: originalRubric.isActive,
          });

          await queryRunner.manager.save(ExamRubric, duplicatedRubric);
        }
      }

      // Step 6: Commit the transaction
      await queryRunner.commitTransaction();

      // Step 7: Return the duplicated exam with relations
      const finalExam = await this.examRepository.findOne({
        where: { examId: savedExam.examId },
        relations: ['questions', 'rubrics'],
      });

      if (!finalExam) {
        throw new InternalServerErrorException(
          'Failed to retrieve duplicated exam',
        );
      }

      this.logger.log(
        `Exam duplication completed successfully: ${savedExam.examId}`,
      );
      return finalExam;
    } catch (error) {
      // Rollback transaction on error
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to duplicate exam ${examId}: ${error.message}`,
        error.stack,
      );

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to duplicate exam');
    } finally {
      // Release the query runner
      await queryRunner.release();
    }
  }

  // Exam Timeslot Management

  /**
   * Create a single timeslot for an exam
   */
  async createExamTimeslot(
    examId: string,
    createTimeslotDto: any,
  ): Promise<ExamTimeslot> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verify exam exists
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Validate timeslot data
      if (!createTimeslotDto.date) {
        throw new BadRequestException('Date is required');
      }

      if (!createTimeslotDto.startTime || !createTimeslotDto.endTime) {
        throw new BadRequestException('Start time and end time are required');
      }

      // Check if start time is before end time
      if (createTimeslotDto.startTime >= createTimeslotDto.endTime) {
        throw new BadRequestException('Start time must be before end time');
      }

      // Check if date is in the future
      const slotDate = new Date(createTimeslotDto.date);
      if (slotDate <= new Date()) {
        throw new BadRequestException('Date must be in the future');
      }

      // For practicum exams, timeslot date must match exam start date
      this.validateTimeslotDateMatchesExamDate(exam, createTimeslotDto.date);

      // Check for duplicate timeslots within the same exam (same date + time)
      const duplicateTimeslot = await queryRunner.manager.findOne(
        ExamTimeslot,
        {
          where: {
            examId,
            date: new Date(createTimeslotDto.date),
            startTime: createTimeslotDto.startTime,
            endTime: createTimeslotDto.endTime,
          },
        },
      );

      if (duplicateTimeslot) {
        throw new BadRequestException(
          `Timeslot with same date and time already exists for this exam`,
        );
      }

      // Create timeslot
      const timeslot = queryRunner.manager.create(ExamTimeslot, {
        examId,
        date: new Date(createTimeslotDto.date),
        startTime: createTimeslotDto.startTime,
        endTime: createTimeslotDto.endTime,
        maxCapacity: createTimeslotDto.maxCapacity,
        status: createTimeslotDto.status || TimeslotStatus.AVAILABLE,
      });

      const savedTimeslot = await queryRunner.manager.save(
        ExamTimeslot,
        timeslot,
      );

      await queryRunner.commitTransaction();

      this.logger.log(
        `Created timeslot ${savedTimeslot.timeslotId} for exam ${examId}`,
      );

      return savedTimeslot;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to create timeslot for exam ${examId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to create exam timeslot');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Create multiple timeslots for an exam
   */
  async createMultipleExamTimeslots(
    examId: string,
    timeslots: any[],
  ): Promise<ExamTimeslot[]> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verify exam exists
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      const createdTimeslots: ExamTimeslot[] = [];
      const errors: string[] = [];

      // Validate all timeslots first
      for (let i = 0; i < timeslots.length; i++) {
        const timeslotDto = timeslots[i];

        // Validate date format
        if (!timeslotDto.date) {
          errors.push(`Timeslot ${i + 1}: Date is required`);
        }

        // Validate time format (HH:MM)
        if (!timeslotDto.startTime || !timeslotDto.endTime) {
          errors.push(
            `Timeslot ${i + 1}: Start time and end time are required`,
          );
        }

        // Check if start time is before end time
        if (timeslotDto.startTime >= timeslotDto.endTime) {
          errors.push(`Timeslot ${i + 1}: Start time must be before end time`);
        }

        // Check if date is in the future
        const slotDate = new Date(timeslotDto.date);
        if (slotDate <= new Date()) {
          errors.push(`Timeslot ${i + 1}: Date must be in the future`);
        }

        // For practicum exams, each timeslot date must match exam start date
        if (exam.examCategory === ExamCategory.PRACTICUM) {
          try {
            this.validateTimeslotDateMatchesExamDate(exam, timeslotDto.date);
          } catch (e) {
            if (e instanceof BadRequestException) {
              errors.push(`Timeslot ${i + 1}: ${e.message}`);
            } else {
              throw e;
            }
          }
        }

        // TODO: Overlapping validation removed - different exams can have timeslots at same time
        // User-level booking conflict validation will be handled during booking process
      }

      if (errors.length > 0) {
        throw new BadRequestException(
          `Validation errors: ${errors.join('; ')}`,
        );
      }

      // Create all timeslots
      for (const timeslotDto of timeslots) {
        // Check for duplicate timeslots within the same exam (same date + time)
        const duplicateTimeslot = await queryRunner.manager.findOne(
          ExamTimeslot,
          {
            where: {
              examId,
              date: new Date(timeslotDto.date),
              startTime: timeslotDto.startTime,
              endTime: timeslotDto.endTime,
            },
          },
        );

        if (duplicateTimeslot) {
          throw new BadRequestException(
            `Timeslot with same date and time already exists for this exam`,
          );
        }

        // Creating timeslot with new date + time format

        const timeslot = queryRunner.manager.create(ExamTimeslot, {
          examId,
          date: new Date(timeslotDto.date),
          startTime: timeslotDto.startTime,
          endTime: timeslotDto.endTime,
          maxCapacity: timeslotDto.maxCapacity,
          status: timeslotDto.status || TimeslotStatus.AVAILABLE,
        });

        const savedTimeslot = await queryRunner.manager.save(
          ExamTimeslot,
          timeslot,
        );
        createdTimeslots.push(savedTimeslot);
      }

      await queryRunner.commitTransaction();

      this.logger.log(
        `Created ${createdTimeslots.length} timeslots for exam ${examId}`,
      );

      return createdTimeslots;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to create multiple timeslots for exam ${examId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to create exam timeslots');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Generate timeslots automatically based on date range and time parameters
   */
  async generateExamTimeslots(
    examId: string,
    generationDto: any,
  ): Promise<ExamTimeslot[]> {
    try {
      // Verify exam exists
      const exam = await this.findOne(examId);

      // For practicum exams, start date and end date must match exam start date
      if (exam.examCategory === ExamCategory.PRACTICUM) {
        this.validateTimeslotDateMatchesExamDate(
          exam,
          generationDto.startDate,
        );
        const examDateStr = this.toDateOnlyUtc(exam.examDate!);
        const endDateStr = this.toDateOnlyUtc(generationDto.endDate);
        if (examDateStr !== endDateStr) {
          throw new BadRequestException(
            'Generate timeslots end date must match the exam start date.',
          );
        }
      }

      const timeslots: any[] = [];
      const startDate = new Date(generationDto.startDate);
      const endDate = new Date(generationDto.endDate);
      const daysOfWeek = generationDto.daysOfWeek || [1, 2, 3, 4, 5]; // Monday to Friday

      // Generate timeslots for each day in the range
      for (
        let currentDate = new Date(startDate);
        currentDate <= endDate;
        currentDate.setDate(currentDate.getDate() + 1)
      ) {
        const dayOfWeek = currentDate.getDay();

        // Skip if this day is not included
        if (!daysOfWeek.includes(dayOfWeek)) {
          continue;
        }

        // Parse start and end times
        const [startHour, startMinute] = generationDto.startTime
          .split(':')
          .map(Number);
        const [endHour, endMinute] = generationDto.endTime
          .split(':')
          .map(Number);

        let currentTime = new Date(currentDate);
        currentTime.setHours(startHour, startMinute, 0, 0);

        const dayEndTime = new Date(currentDate);
        dayEndTime.setHours(endHour, endMinute, 0, 0);

        // Generate slots for this day
        while (currentTime < dayEndTime) {
          const slotStart = new Date(currentTime);
          const slotEnd = new Date(
            currentTime.getTime() + generationDto.slotDuration * 60 * 1000,
          );

          // Check if the slot end time exceeds the day's end time
          if (slotEnd > dayEndTime) {
            break;
          }

          const timeslotData = {
            date: currentDate.toISOString().split('T')[0], // YYYY-MM-DD format
            startTime: `${String(slotStart.getHours()).padStart(2, '0')}:${String(slotStart.getMinutes()).padStart(2, '0')}`, // HH:MM format
            endTime: `${String(slotEnd.getHours()).padStart(2, '0')}:${String(slotEnd.getMinutes()).toString().padStart(2, '0')}`, // HH:MM format
            maxCapacity: generationDto.maxCapacity,
            status: TimeslotStatus.AVAILABLE,
          };

          // Generated timeslot with date + time format

          timeslots.push(timeslotData);

          // Move to next slot (including break time; default 0 = no break)
          currentTime = new Date(
            slotEnd.getTime() + (generationDto.breakTime ?? 0) * 60 * 1000,
          );
        }
      }

      if (timeslots.length === 0) {
        throw new BadRequestException(
          'No valid timeslots could be generated with the provided parameters',
        );
      }

      this.logger.log(
        `Generated ${timeslots.length} timeslots for exam ${examId}`,
      );

      // Create all generated timeslots
      return this.createMultipleExamTimeslots(examId, timeslots);
    } catch (error) {
      this.logger.error(
        `Failed to generate timeslots for exam ${examId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to generate exam timeslots',
      );
    }
  }

  /**
   * Update an existing timeslot
   */
  async updateExamTimeslot(
    timeslotId: string,
    updateData: Partial<any>,
  ): Promise<ExamTimeslot> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const timeslot = await queryRunner.manager.findOne(ExamTimeslot, {
        where: { timeslotId },
      });

      if (!timeslot) {
        throw new NotFoundException(`Timeslot with ID ${timeslotId} not found`);
      }

      // Check if there are existing bookings
      if (
        timeslot.currentBookings > 0 &&
        (updateData.startTime || updateData.endTime || updateData.maxCapacity)
      ) {
        throw new BadRequestException(
          'Cannot modify timeslot details when there are existing bookings',
        );
      }

      // Validate new times if provided
      if (updateData.startTime || updateData.endTime) {
        const startTime = updateData.startTime || timeslot.startTime;
        const endTime = updateData.endTime || timeslot.endTime;

        if (startTime >= endTime) {
          throw new BadRequestException('Start time must be before end time');
        }

        // For time validation, we need to check if the date is in the future
        if (updateData.date) {
          const slotDate = new Date(updateData.date);
          if (slotDate <= new Date()) {
            throw new BadRequestException('Date must be in the future');
          }
        }
      }

      // When date is being updated, for practicum exams it must match exam start date
      if (updateData.date) {
        const exam = await queryRunner.manager.findOne(Exam, {
          where: { examId: timeslot.examId },
        });
        if (exam) {
          this.validateTimeslotDateMatchesExamDate(exam, updateData.date);
        }
      }

      // Update timeslot
      Object.assign(timeslot, updateData);

      // No need to convert times to Date objects anymore - they're stored as TIME type

      const updatedTimeslot = await queryRunner.manager.save(
        ExamTimeslot,
        timeslot,
      );

      await queryRunner.commitTransaction();

      this.logger.log(`Updated timeslot ${timeslotId}`);

      return updatedTimeslot;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to update timeslot ${timeslotId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to update exam timeslot');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Delete a timeslot
   */
  async deleteExamTimeslot(timeslotId: string): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const timeslot = await queryRunner.manager.findOne(ExamTimeslot, {
        where: { timeslotId },
      });

      if (!timeslot) {
        throw new NotFoundException(`Timeslot with ID ${timeslotId} not found`);
      }

      // Check if there are existing bookings
      if (timeslot.currentBookings > 0) {
        throw new BadRequestException(
          'Cannot delete timeslot with existing bookings',
        );
      }

      await queryRunner.manager.remove(ExamTimeslot, timeslot);

      await queryRunner.commitTransaction();

      this.logger.log(`Deleted timeslot ${timeslotId}`);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to delete timeslot ${timeslotId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to delete exam timeslot');
    } finally {
      await queryRunner.release();
    }
  }

  async getExamTimeslotsByCourse(
    courseId: string,
    paginationDto: TimeslotPaginationDto = new TimeslotPaginationDto(),
  ): Promise<PaginatedTimeslotsResponseDto> {
    try {
      // Ensure default values
      const page = paginationDto.page || 1;
      const limit = paginationDto.limit || 10;
      const sortBy = paginationDto.sortBy || TimeslotSortBy.DATE;
      const sortOrder = paginationDto.sortOrder || SortOrder.DESC;

      // First, get all published exams for the course
      const exams = await this.examRepository
        .createQueryBuilder('exam')
        .where('exam.courseId = :courseId', { courseId })
        .andWhere('exam.status = :status', { status: ExamStatus.PUBLISHED })
        .andWhere('exam.isActive = :isActive', { isActive: true })
        .getMany();

      if (exams.length === 0) {
        return {
          data: [],
          page,
          limit,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
          nextPage: null,
          prevPage: null,
          startItem: 0,
          endItem: 0,
        };
      }

      // Get timeslots for all exams in this course with pagination
      const examIds = exams.map((exam) => exam.examId);
      const queryBuilder = this.timeslotRepository
        .createQueryBuilder('timeslot')
        .where('timeslot.examId IN (:...examIds)', { examIds })
        .andWhere('timeslot.status = :status', { status: 'available' })
        .andWhere('timeslot.date >= :today', {
          today: new Date().toISOString().split('T')[0],
        });

      // Apply filters
      if (paginationDto.status) {
        queryBuilder.andWhere('timeslot.status = :status', {
          status: paginationDto.status,
        });
      }

      if (paginationDto.date) {
        queryBuilder.andWhere('timeslot.date = :date', {
          date: new Date(paginationDto.date),
        });
      }

      if (paginationDto.startTime) {
        queryBuilder.andWhere('timeslot.startTime >= :startTime', {
          startTime: paginationDto.startTime,
        });
      }

      if (paginationDto.endTime) {
        queryBuilder.andWhere('timeslot.endTime <= :endTime', {
          endTime: paginationDto.endTime,
        });
      }

      if (paginationDto.minCapacity !== undefined) {
        queryBuilder.andWhere('timeslot.maxCapacity >= :minCapacity', {
          minCapacity: paginationDto.minCapacity,
        });
      }

      if (paginationDto.maxCapacity !== undefined) {
        queryBuilder.andWhere('timeslot.maxCapacity <= :maxCapacity', {
          maxCapacity: paginationDto.maxCapacity,
        });
      }

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply sorting
      queryBuilder.orderBy(`timeslot.${sortBy}`, sortOrder);

      // Apply pagination
      queryBuilder.skip((page - 1) * limit).take(limit);

      const timeslots = await queryBuilder.getMany();

      // Transform timeslots to include computed fields
      const transformedTimeslots = timeslots.map((timeslot) => ({
        timeslotId: timeslot.timeslotId,
        examId: timeslot.examId,
        date: String(timeslot.date).split('T')[0],
        startTime: timeslot.startTime,
        endTime: timeslot.endTime,
        maxCapacity: timeslot.maxCapacity,
        currentBookings: timeslot.currentBookings,
        status: timeslot.status,
        createdAt: timeslot.createdAt,
        updatedAt: timeslot.updatedAt,
        availableSpots: timeslot.maxCapacity - timeslot.currentBookings,
      }));

      // Calculate pagination metadata
      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;
      const nextPage = hasNextPage ? page + 1 : null;
      const prevPage = hasPrevPage ? page - 1 : null;
      const startItem = (page - 1) * limit + 1;
      const endItem = Math.min(page * limit, total);

      return {
        data: transformedTimeslots,
        page,
        limit,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage,
        nextPage,
        prevPage,
        startItem,
        endItem,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get exam timeslots for course ${courseId}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to get exam timeslots');
    }
  }

  async getExamTimeslots(
    examId: string,
    paginationDto: TimeslotPaginationDto = new TimeslotPaginationDto(),
  ): Promise<PaginatedTimeslotsResponseDto> {
    try {
      const exam = await this.findOne(examId);

      // Ensure default values
      const page = paginationDto.page || 1;
      const limit = paginationDto.limit || 10;
      const sortBy = paginationDto.sortBy || TimeslotSortBy.DATE;
      const sortOrder = paginationDto.sortOrder || SortOrder.DESC;

      // Build query with filters
      const queryBuilder = this.timeslotRepository
        .createQueryBuilder('timeslot')
        .where('timeslot.examId = :examId', { examId });

      // Apply filters
      if (paginationDto.status) {
        queryBuilder.andWhere('timeslot.status = :status', {
          status: paginationDto.status,
        });
      }

      if (paginationDto.date) {
        queryBuilder.andWhere('timeslot.date = :date', {
          date: new Date(paginationDto.date),
        });
      }

      if (paginationDto.startTime) {
        queryBuilder.andWhere('timeslot.startTime >= :startTime', {
          startTime: paginationDto.startTime,
        });
      }

      if (paginationDto.endTime) {
        queryBuilder.andWhere('timeslot.endTime <= :endTime', {
          endTime: paginationDto.endTime,
        });
      }

      if (paginationDto.minCapacity !== undefined) {
        queryBuilder.andWhere('timeslot.maxCapacity >= :minCapacity', {
          minCapacity: paginationDto.minCapacity,
        });
      }

      if (paginationDto.maxCapacity !== undefined) {
        queryBuilder.andWhere('timeslot.maxCapacity <= :maxCapacity', {
          maxCapacity: paginationDto.maxCapacity,
        });
      }

      // Get total count for pagination
      const total = await queryBuilder.getCount();

      // Apply sorting
      queryBuilder.orderBy(`timeslot.${sortBy}`, sortOrder);

      // Apply pagination
      queryBuilder.skip((page - 1) * limit).take(limit);

      const timeslots = await queryBuilder.getMany();

      // Transform timeslots to include computed fields
      const transformedTimeslots = timeslots.map((timeslot) => ({
        timeslotId: timeslot.timeslotId,
        examId: timeslot.examId,
        date: String(timeslot.date).split('T')[0],
        startTime: timeslot.startTime,
        endTime: timeslot.endTime,
        maxCapacity: timeslot.maxCapacity,
        currentBookings: timeslot.currentBookings,
        status: timeslot.status,
        createdAt: timeslot.createdAt,
        updatedAt: timeslot.updatedAt,
        availableSpots: timeslot.maxCapacity - timeslot.currentBookings,
      }));

      // Calculate pagination metadata
      const totalPages = Math.ceil(total / limit);
      const hasNextPage = page < totalPages;
      const hasPrevPage = page > 1;
      const nextPage = hasNextPage ? page + 1 : null;
      const prevPage = hasPrevPage ? page - 1 : null;
      const startItem = (page - 1) * limit + 1;
      const endItem = Math.min(page * limit, total);

      return {
        data: transformedTimeslots,
        page,
        limit,
        total,
        totalPages,
        hasNextPage,
        hasPrevPage,
        nextPage,
        prevPage,
        startItem,
        endItem,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get timeslots for exam ${examId}: ${error.message}`,
        error.stack,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to get exam timeslots');
    }
  }

  // Exam Booking Management
  async bookExamTimeslot(
    userId: string,
    courseId: string,
    examId: string,
    timeslotId: string | null | undefined,
    bookingDetails?: Record<string, any>,
  ): Promise<ExamBooking> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Check if exam exists and belongs to the course
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId, courseId },
      });

      if (!exam) {
        throw new NotFoundException('Exam not found for this course');
      }

      // Check if this is a pre-assessment or post-assessment
      const isPreAssessment = exam.examCategory === ExamCategory.PRE_ASSESSMENT;
      const isPostAssessment =
        exam.examCategory === ExamCategory.POST_ASSESSMENT;
      const isAssessment = isPreAssessment || isPostAssessment;

      // For assessments, allow booking regardless of status or isActive flag
      // (they're meant to be available immediately, even in DRAFT status)
      // For regular exams, they must be published and active
      if (!isAssessment) {
        if (exam.status !== ExamStatus.PUBLISHED || !exam.isActive) {
          const statusDetails = `Exam status: ${exam.status}, isActive: ${exam.isActive}`;
          this.logger.warn(
            `Exam ${examId} is not available for booking. ${statusDetails}`,
          );
          throw new BadRequestException(
            `Exam is not available for booking. Status: ${exam.status}, Active: ${exam.isActive}. The exam must be published and active to be booked.`,
          );
        }
      }
      // Assessments can be booked in any status (DRAFT, PUBLISHED, etc.) and regardless of isActive flag

      // For assessments, enrollment is not required (they can take it before enrolling)
      // For regular exams, enrollment is required
      if (!isAssessment) {
        const enrollment = await queryRunner.manager.findOne(CourseEnrollment, {
          where: {
            userId,
            courseId,
            enrollmentStatus: In([
              EnrollmentStatus.ENROLLED,
              EnrollmentStatus.COMPLETED,
            ]),
          },
        });

        if (!enrollment) {
          throw new BadRequestException(
            'User is not enrolled in this course or enrollment is not active',
          );
        }
      }

      // For assessments, timeslotId is optional
      // For regular exams, timeslotId is required
      if (!isAssessment) {
        if (!timeslotId || timeslotId.trim() === '') {
          throw new BadRequestException(
            'timeslotId is required for regular exams',
          );
        }
      }

      let timeslot: ExamTimeslot | null = null;

      // Only validate timeslot if it's provided (or required for regular exams)
      if (timeslotId && timeslotId.trim() !== '') {
        // Check if timeslot exists and is available
        timeslot = await queryRunner.manager.findOne(ExamTimeslot, {
          where: { timeslotId, examId },
        });

        if (!timeslot) {
          throw new NotFoundException('Timeslot not found');
        }

        if (timeslot.status !== 'available') {
          throw new BadRequestException('Timeslot is not available');
        }

        if (timeslot.currentBookings >= timeslot.maxCapacity) {
          throw new BadRequestException('Timeslot is fully booked');
        }

        // Check if timeslot date is in the past
        const now = new Date();
        const timeslotDate = new Date(timeslot.date);
        if (timeslotDate <= now) {
          throw new BadRequestException('Cannot book past timeslots');
        }
      }

      // Check if user already has a booking for this timeslot (only if timeslot is provided)
      let existingTimeslotBooking: ExamBooking | null = null;
      if (timeslotId && timeslotId.trim() !== '') {
        existingTimeslotBooking = await queryRunner.manager.findOne(
          ExamBooking,
          {
            where: { userId, timeslotId },
          },
        );

        if (
          existingTimeslotBooking &&
          existingTimeslotBooking.status !== BookingStatus.CANCELLED
        ) {
          throw new ConflictException(
            'User already has a booking for this timeslot',
          );
        }
      }

      // Check if user already has a booking for this exam
      // For assessments without timeslots, check for any booking with null timeslotId
      // For regular exams, check for any booking
      const existingExamBookingQuery: any = { userId, examId };

      // For assessments without timeslots, also check that timeslotId is null
      if (isAssessment && (!timeslotId || timeslotId.trim() === '')) {
        existingExamBookingQuery.timeslotId = null;
      }

      const existingExamBooking = await queryRunner.manager.findOne(
        ExamBooking,
        {
          where: existingExamBookingQuery,
          relations: ['exam', 'timeslot', 'course'],
        },
      );

      // For assessments, if a booking already exists, return it instead of throwing an error
      // This allows users to click "Begin" multiple times and just start the exam
      if (
        isAssessment &&
        existingExamBooking &&
        existingExamBooking.status !== BookingStatus.CANCELLED
      ) {
        await queryRunner.rollbackTransaction();
        this.logger.log(
          `User ${userId} already has a booking for assessment ${examId}, returning existing booking`,
        );
        return existingExamBooking;
      }

      // For regular exams, prevent multiple bookings
      if (
        !isAssessment &&
        existingExamBooking &&
        existingExamBooking.status !== BookingStatus.CANCELLED
      ) {
        throw new ConflictException(
          'User already has an active booking for this exam',
        );
      }

      // If user has a cancelled booking for the same exam, they can only reactivate that specific booking
      // or book a different timeslot for the same exam (which would be a reschedule scenario)
      if (
        existingExamBooking &&
        existingExamBooking.status === BookingStatus.CANCELLED
      ) {
        // For pre-assessments without timeslots, allow reactivation if both are null
        // For regular exams, only allow reactivation if it's the same timeslot
        const isSameTimeslot =
          !timeslotId && !existingExamBooking.timeslotId
            ? true
            : existingExamBooking.timeslotId === timeslotId;

        if (!isSameTimeslot) {
          throw new ConflictException(
            'You have a cancelled booking for this exam. Please reschedule your existing booking instead of creating a new one.',
          );
        }
      }

      // Check for user-level time conflicts - user cannot book overlapping timeslots
      // Only check if timeslot is provided (skip for pre-assessments without timeslots)
      if (timeslotId && timeslotId.trim() !== '' && timeslot) {
        const userActiveBookings = await queryRunner.manager
          .createQueryBuilder(ExamBooking, 'booking')
          .leftJoinAndSelect('booking.timeslot', 'timeslot')
          .where('booking.userId = :userId', { userId })
          .andWhere('booking.status != :cancelledStatus', {
            cancelledStatus: BookingStatus.CANCELLED,
          })
          .andWhere('booking.timeslotId IS NOT NULL')
          .getMany();

        // Check if any existing booking conflicts with the new timeslot
        for (const existingBooking of userActiveBookings) {
          const existingTimeslot = existingBooking.timeslot;

          // Skip if it's the same timeslot (already handled above)
          if (!existingTimeslot || existingTimeslot.timeslotId === timeslotId) {
            continue;
          }

          // Ensure dates are Date objects before calling getTime()
          const existingTimeslotDate = new Date(existingTimeslot.date);
          const newTimeslotDate = new Date(timeslot.date);

          // Check if dates are the same
          if (existingTimeslotDate.getTime() === newTimeslotDate.getTime()) {
            // Check if times overlap
            const existingStart = existingTimeslot.startTime;
            const existingEnd = existingTimeslot.endTime;
            const newStart = timeslot.startTime;
            const newEnd = timeslot.endTime;

            // Check for time overlap (HH:MM format)
            if (
              (newStart < existingEnd && newStart >= existingStart) ||
              (newEnd > existingStart && newEnd <= existingEnd) ||
              (newStart <= existingStart && newEnd >= existingEnd)
            ) {
              throw new ConflictException(
                `You already have a booking at ${existingStart}-${existingEnd} on ${existingTimeslotDate.toDateString()}. ` +
                  `Cannot book overlapping timeslot ${newStart}-${newEnd}.`,
              );
            }
          }
        }
      }

      let savedBooking: ExamBooking;

      // If user has a cancelled booking for this exact timeslot AND same exam, reactivate it
      if (
        existingTimeslotBooking &&
        existingTimeslotBooking.status === BookingStatus.CANCELLED &&
        existingTimeslotBooking.examId === examId
      ) {
        // Update the existing cancelled booking
        existingTimeslotBooking.status = BookingStatus.BOOKED;
        existingTimeslotBooking.bookingDate = new Date();
        existingTimeslotBooking.bookingDetails = bookingDetails || null;

        savedBooking = await queryRunner.manager.save(
          ExamBooking,
          existingTimeslotBooking,
        );

        this.logger.log(
          `Reactivated cancelled booking ${existingTimeslotBooking.bookingId} for user ${userId}`,
        );
      } else {
        // Create a new booking
        const newBooking = queryRunner.manager.create(ExamBooking, {
          userId,
          courseId,
          examId,
          timeslotId:
            timeslotId && timeslotId.trim() !== '' ? timeslotId : null,
          status: isAssessment ? BookingStatus.BOOKED : BookingStatus.BOOKED, // Assessments are immediately available
          bookingDate: new Date(),
          bookingDetails: bookingDetails || null,
        });

        savedBooking = await queryRunner.manager.save(ExamBooking, newBooking);

        this.logger.log(
          `Created new booking ${savedBooking.bookingId} for user ${userId}${isAssessment ? ' (assessment)' : ''}`,
        );
      }

      // Update timeslot capacity (only if timeslot exists)
      if (timeslotId && timeslotId.trim() !== '' && timeslot) {
        await queryRunner.manager.update(ExamTimeslot, timeslotId, {
          currentBookings: () => 'currentBookings + 1',
        });
      }

      // Commit transaction
      await queryRunner.commitTransaction();

      this.logger.log(
        `User ${userId} booked ${timeslotId ? `timeslot ${timeslotId}` : 'pre-assessment'} for exam ${examId}`,
      );

      // Return booking with relations
      const bookingWithRelations = await this.bookingRepository.findOne({
        where: { bookingId: savedBooking.bookingId },
        relations: ['exam', 'timeslot', 'course'],
      });

      if (!bookingWithRelations) {
        throw new InternalServerErrorException(
          'Failed to retrieve created booking',
        );
      }

      return bookingWithRelations;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to book timeslot: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to book exam timeslot');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Reschedule an existing exam booking to a different timeslot
   * - No time restrictions - can reschedule anytime
   * - No date restrictions - can reschedule to any timeslot (including past ones)
   * - Allows rescheduling for any booking status (booked, cancelled, completed, etc.)
   * - Always resets status to 'booked' when rescheduling
   * - Updates the existing booking with new timeslot
   * - Handles capacity updates for old and new timeslots
   */
  async rescheduleExamBooking(
    userId: string,
    bookingId: string,
    newTimeslotId: string,
  ): Promise<ExamBooking> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Get the existing booking
      const existingBooking = await queryRunner.manager.findOne(ExamBooking, {
        where: { bookingId, userId },
        relations: ['timeslot', 'exam', 'course'],
      });

      if (!existingBooking) {
        throw new NotFoundException('Booking not found');
      }

      // Allow rescheduling for any booking status (booked, cancelled, completed, etc.)
      // Remove 24-hour restriction - users can reschedule anytime
      const now = new Date();

      // Get the new timeslot
      const newTimeslot = await queryRunner.manager.findOne(ExamTimeslot, {
        where: { timeslotId: newTimeslotId, examId: existingBooking.examId },
      });

      if (!newTimeslot) {
        throw new NotFoundException('New timeslot not found');
      }

      // Check if user is trying to reschedule to the same timeslot
      if (newTimeslotId === existingBooking.timeslotId) {
        throw new BadRequestException('Cannot reschedule to the same timeslot');
      }

      if (newTimeslot.status !== 'available') {
        throw new BadRequestException('New timeslot is not available');
      }

      if (newTimeslot.currentBookings >= newTimeslot.maxCapacity) {
        throw new BadRequestException('New timeslot is fully booked');
      }

      // Allow rescheduling to past timeslots - users can choose any available timeslot
      // No date restrictions - users can reschedule to any timeslot they want

      // Check for time conflicts with other user bookings
      const userActiveBookings = await queryRunner.manager.find(ExamBooking, {
        where: {
          userId,
          status: Not(BookingStatus.CANCELLED),
          bookingId: Not(bookingId), // Exclude current booking
        },
        relations: ['timeslot'],
      });

      for (const otherBooking of userActiveBookings) {
        const otherTimeslot = otherBooking.timeslot;

        // Skip if timeslot is null (shouldn't happen due to query filter, but safety check)
        if (!otherTimeslot) {
          continue;
        }

        const otherDate = new Date(otherTimeslot.date);
        const newDate = new Date(newTimeslot.date);

        // Check if dates are the same
        if (otherDate.getTime() === newDate.getTime()) {
          // Check if times overlap
          const otherStart = otherTimeslot.startTime;
          const otherEnd = otherTimeslot.endTime;
          const newStart = newTimeslot.startTime;
          const newEnd = newTimeslot.endTime;

          if (
            (newStart < otherEnd && newStart >= otherStart) ||
            (newEnd > otherStart && newEnd <= otherEnd) ||
            (newStart <= otherStart && newEnd >= otherEnd)
          ) {
            throw new ConflictException(
              `You already have a booking at ${otherStart}-${otherEnd} on ${otherDate.toDateString()}. ` +
                `Cannot reschedule to overlapping timeslot ${newStart}-${newEnd}.`,
            );
          }
        }
      }

      // Store the old timeslot ID before updating
      const oldTimeslotId = existingBooking.timeslotId;

      this.logger.log(
        `Rescheduling booking ${bookingId} from timeslot ${oldTimeslotId} to ${newTimeslotId}`,
      );

      // Decrease capacity for old timeslot
      await queryRunner.manager.update(ExamTimeslot, oldTimeslotId, {
        currentBookings: () => 'currentBookings - 1',
      });

      // Increase capacity for new timeslot
      await queryRunner.manager.update(ExamTimeslot, newTimeslotId, {
        currentBookings: () => 'currentBookings + 1',
      });

      // Update the existing booking directly with new values
      const updatedBookingDetails = {
        ...existingBooking.bookingDetails,
        rescheduledAt: new Date(),
        previousTimeslotId: oldTimeslotId,
      };

      // Use a more direct approach to update the booking
      // Always set status to 'booked' when rescheduling (regardless of previous status)
      await queryRunner.manager
        .createQueryBuilder()
        .update(ExamBooking)
        .set({
          timeslotId: newTimeslotId,
          status: BookingStatus.BOOKED, // Reset status to booked when rescheduling
          bookingDate: new Date(),
          bookingDetails: updatedBookingDetails,
        })
        .where('bookingId = :bookingId', { bookingId })
        .execute();

      // Fetch the updated booking to verify changes
      const updatedBooking = await queryRunner.manager.findOne(ExamBooking, {
        where: { bookingId },
      });

      if (!updatedBooking) {
        throw new InternalServerErrorException(
          'Failed to retrieve updated booking after reschedule',
        );
      }

      this.logger.log(
        `After update - updatedBooking.timeslotId: ${updatedBooking.timeslotId}`,
      );
      this.logger.log(`Expected timeslotId: ${newTimeslotId}`);
      this.logger.log(
        `Timeslot IDs match: ${updatedBooking.timeslotId === newTimeslotId}`,
      );

      this.logger.log(
        `After save - updatedBooking.timeslotId: ${updatedBooking.timeslotId}`,
      );

      // Verify the update was successful
      if (updatedBooking.timeslotId !== newTimeslotId) {
        throw new InternalServerErrorException(
          'Failed to update timeslot ID during reschedule',
        );
      }

      // Commit transaction
      await queryRunner.commitTransaction();

      this.logger.log(
        `User ${userId} rescheduled booking ${bookingId} to timeslot ${newTimeslotId}`,
      );
      this.logger.log(
        `Updated booking timeslotId: ${updatedBooking.timeslotId}`,
      );
      this.logger.log(`Updated booking status: ${updatedBooking.status}`);

      // Instead of querying again, get the relations separately and build the response
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId: existingBooking.examId },
      });
      const course = await queryRunner.manager.findOne(Course, {
        where: { courseId: existingBooking.courseId },
      });
      const timeslotData = await queryRunner.manager.findOne(ExamTimeslot, {
        where: { timeslotId: newTimeslotId },
      });

      if (!exam || !course || !timeslotData) {
        throw new InternalServerErrorException(
          'Failed to retrieve related data',
        );
      }

      // Build the response manually with updated data
      const bookingWithRelations = {
        ...updatedBooking,
        exam,
        course,
        timeslot: timeslotData,
      };

      this.logger.log(
        `Manual response - booking timeslotId: ${bookingWithRelations.timeslotId}`,
      );

      return bookingWithRelations;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to reschedule booking: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to reschedule exam booking',
      );
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get available timeslots for rescheduling a specific exam
   * - Excludes the current timeslot
   * - Shows all available timeslots (including past ones)
   * - No date restrictions - users can choose any timeslot
   * - Includes capacity information
   */
  async getAvailableTimeslotsForReschedule(
    userId: string,
    bookingId: string,
  ): Promise<{
    currentTimeslot: any;
    availableTimeslots: any[];
  }> {
    try {
      // Get the current booking
      const currentBooking = await this.bookingRepository.findOne({
        where: { bookingId, userId },
        relations: ['timeslot', 'exam'],
      });

      if (!currentBooking) {
        throw new NotFoundException('Booking not found');
      }

      // Allow rescheduling for any booking status (booked, cancelled, completed, etc.)
      // Remove 24-hour restriction - users can reschedule anytime
      const now = new Date();

      // Get all available timeslots for the same exam, excluding current one
      // Note: If currentBooking has no timeslot (pre-assessment), show all available timeslots
      const whereCondition: any = {
        examId: currentBooking.examId,
        status: TimeslotStatus.AVAILABLE,
      };

      if (currentBooking.timeslotId) {
        whereCondition.timeslotId = Not(currentBooking.timeslotId);
      }

      const availableTimeslots = await this.timeslotRepository.find({
        where: whereCondition,
        order: {
          date: 'ASC',
          startTime: 'ASC',
        },
      });

      // Include all available timeslots (including past ones) - no date restrictions
      const validTimeslots = availableTimeslots.map((timeslot) => ({
        timeslotId: timeslot.timeslotId,
        date: timeslot.date,
        startTime: timeslot.startTime,
        endTime: timeslot.endTime,
        maxCapacity: timeslot.maxCapacity,
        currentBookings: timeslot.currentBookings,
        availableSpots: timeslot.maxCapacity - timeslot.currentBookings,
      }));

      return {
        currentTimeslot: currentBooking.timeslot
          ? {
              timeslotId: currentBooking.timeslot.timeslotId,
              date: currentBooking.timeslot.date,
              startTime: currentBooking.timeslot.startTime,
              endTime: currentBooking.timeslot.endTime,
            }
          : null,
        availableTimeslots: validTimeslots,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get available timeslots for reschedule: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to get available timeslots for reschedule',
      );
    }
  }

  async getUserExamBookings(
    userId: string,
    courseId?: string,
  ): Promise<UserBookingResponseDto[]> {
    try {
      const whereCondition: any = { userId };
      if (courseId) {
        whereCondition.courseId = courseId;
      }

      // Use find with relations instead of query builder to avoid potential issues with null joins
      const bookings = await this.bookingRepository.find({
        where: whereCondition,
        relations: ['exam', 'timeslot', 'course', 'exam.questions'],
        order: {
          bookingDate: 'DESC',
        },
      });

      const now = new Date();

      // Check which exams have been completed by the user
      const examIds = bookings.map((b) => b.exam.examId);
      
      // If no bookings, return empty array early to avoid SQL syntax errors
      if (examIds.length === 0) {
        return [];
      }
      
      // Check ExamInstance for completed exams
      const completedInstances = await this.examInstanceRepository.find({
        where: {
          examId: In(examIds),
          userId,
          status: In([
            ExamInstanceStatus.SUBMITTED,
            ExamInstanceStatus.GRADED,
          ]),
        },
        select: ['examId', 'status'],
      });

      // Check ExamAttempt for completed exams (newer flow)
      const completedAttempts = await this.examAttemptRepository.find({
        where: {
          examId: In(examIds),
          userId,
          status: In([
            ExamAttemptStatus.COMPLETED,
            ExamAttemptStatus.SUBMITTED,
          ]),
        },
        select: ['examId', 'status'],
      });

      // Create a map of examId -> completion status
      const completedExamsMap = new Map<string, boolean>();
      completedInstances.forEach((instance) => {
        completedExamsMap.set(instance.examId, true);
      });
      completedAttempts.forEach((attempt) => {
        completedExamsMap.set(attempt.examId, true);
      });

      // Check attempt counts from both ExamInstance and ExamAttempt
      const instanceAttemptCounts = await this.examInstanceRepository
        .createQueryBuilder('instance')
        .select('instance.examId', 'examId')
        .addSelect('COUNT(*)', 'attemptCount')
        .where('instance.examId IN (:...examIds)', { examIds })
        .andWhere('instance.userId = :userId', { userId })
        .groupBy('instance.examId')
        .getRawMany();

      const attemptAttemptCounts = await this.examAttemptRepository
        .createQueryBuilder('attempt')
        .select('attempt.examId', 'examId')
        .addSelect('COUNT(*)', 'attemptCount')
        .where('attempt.examId IN (:...examIds)', { examIds })
        .andWhere('attempt.userId = :userId', { userId })
        .groupBy('attempt.examId')
        .getRawMany();

      // Combine attempt counts from both sources
      const maxAttemptsMap = new Map<string, number>();
      instanceAttemptCounts.forEach((row) => {
        const current = maxAttemptsMap.get(row.examId) || 0;
        maxAttemptsMap.set(row.examId, current + parseInt(row.attemptCount, 10));
      });
      attemptAttemptCounts.forEach((row) => {
        const current = maxAttemptsMap.get(row.examId) || 0;
        maxAttemptsMap.set(row.examId, current + parseInt(row.attemptCount, 10));
      });

      // Filter out bookings where exam has been completed or max attempts reached
      const filteredBookings = bookings.filter((booking) => {
        // Check if exam has been completed
        if (completedExamsMap.has(booking.exam.examId)) {
          return false; // Exclude completed exams
        }

        // Check if max attempts reached
        const attemptCount = maxAttemptsMap.get(booking.exam.examId) || 0;
        const maxAttempts = booking.exam.maxAttempts;
        if (maxAttempts !== null && maxAttempts !== -1 && attemptCount >= maxAttempts) {
          return false; // Exclude if max attempts reached
        }

        return true; // Include this booking
      });

      // Transform bookings to response DTOs with computed fields as top-level properties
      const responseBookings = filteredBookings.map((booking) => {
        // Calculate question count
        const questionCount = booking.exam.questions?.length || 0;

        // Calculate days until exam and permissions
        let daysUntilExam = 0;
        let canStart = false;
        let canCancel = false;
        let canReschedule = false;
        let examStartTime: Date | null = null;
        let examEndTime: Date | null = null;

        if (booking.timeslot) {
          // Regular exam with timeslot
          const examDate = new Date(booking.timeslot.date);
          const [startHour, startMinute] = booking.timeslot.startTime
            .split(':')
            .map(Number);
          const [endHour, endMinute] = booking.timeslot.endTime
            .split(':')
            .map(Number);

          examStartTime = new Date(examDate);
          examStartTime.setHours(startHour, startMinute, 0, 0);

          examEndTime = new Date(examDate);
          examEndTime.setHours(endHour, endMinute, 0, 0);

          daysUntilExam = Math.max(
            0,
            Math.ceil(
              (examStartTime.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
            ),
          );

          // canStart: true if current time is between exam start time and end time, and booking status is "booked"
          canStart =
            booking.status === BookingStatus.BOOKED &&
            now.getTime() >= examStartTime.getTime() &&
            now.getTime() <= examEndTime.getTime();

          // canCancel: true if booking is "booked" and exam is more than 1 day away
          canCancel =
            booking.status === BookingStatus.BOOKED && daysUntilExam > 1;

          // canReschedule: true if booking is "booked" and exam is more than 1 day away
          canReschedule =
            booking.status === BookingStatus.BOOKED && daysUntilExam > 1;
        } else {
          // Pre-assessment without timeslot
          // For pre-assessments, canStart is typically true if status is booked
          canStart = booking.status === BookingStatus.BOOKED;
          // Pre-assessments can usually be cancelled/rescheduled anytime
          canCancel = booking.status === BookingStatus.BOOKED;
          canReschedule = booking.status === BookingStatus.BOOKED;
        }

        // requiresOnlinePresence: true if exam.examCategory === "proctored"
        const requiresOnlinePresence =
          booking.exam.examCategory === ExamCategory.PROCTORED;

        return {
          bookingId: booking.bookingId,
          status: booking.status,
          bookingDate:
            booking.bookingDate instanceof Date
              ? booking.bookingDate.toISOString()
              : booking.bookingDate, // Will be converted by TimezoneInterceptor
          questionCount,
          canStart,
          canCancel,
          canReschedule,
          daysUntilExam,
          requiresOnlinePresence,
          course: {
            courseId: booking.course.courseId,
            title: booking.course.title || 'Untitled Course',
            imageUrl: booking.course.imageUrl || undefined,
          },
          exam: {
            examId: booking.exam.examId,
            title: booking.exam.title,
            description: booking.exam.description || undefined,
            examType: booking.exam.examCategory,
            examCategory: booking.exam.examCategory,
            duration: booking.exam.duration,
            maxAttempts: booking.exam.maxAttempts,
            instructions: booking.exam.instructions || undefined,
            passingScore: Number(booking.exam.passingScore),
          },
          timeslot: booking.timeslot
            ? {
                timeslotId: booking.timeslot.timeslotId,
                date:
                  typeof booking.timeslot.date === 'string'
                    ? booking.timeslot.date
                    : booking.timeslot.date.toISOString().split('T')[0], // Will be converted by TimezoneInterceptor
                startTime: booking.timeslot.startTime,
                endTime: booking.timeslot.endTime,
                status: booking.timeslot.status,
              }
            : null,
        } as UserBookingResponseDto;
      });

      // Sort bookings: regular exams with timeslots first (by date/time), then pre-assessments (by booking date)
      responseBookings.sort((a, b) => {
        try {
          // If both have timeslots, sort by timeslot date and time
          if (a.timeslot && b.timeslot && a.timeslot.date && b.timeslot.date) {
            const dateA = new Date(a.timeslot.date).getTime();
            const dateB = new Date(b.timeslot.date).getTime();

            if (dateA !== dateB) {
              return dateA - dateB;
            }

            // Same date, sort by start time if available
            if (a.timeslot.startTime && b.timeslot.startTime) {
              return a.timeslot.startTime.localeCompare(b.timeslot.startTime);
            }
          }

          // If only one has timeslot, put the one with timeslot first
          if (a.timeslot && !b.timeslot) return -1;
          if (!a.timeslot && b.timeslot) return 1;

          // Both are pre-assessments or missing timeslot data, sort by booking date (newest first)
          const dateA = new Date(a.bookingDate).getTime();
          const dateB = new Date(b.bookingDate).getTime();
          return dateB - dateA;
        } catch (error) {
          // If sorting fails, just return 0 (maintain order)
          this.logger.warn(`Error sorting bookings: ${error.message}`);
          return 0;
        }
      });

      return responseBookings;
    } catch (error) {
      this.logger.error(
        `Failed to get user bookings: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get user exam bookings',
      );
    }
  }

  async cancelExamBooking(
    userId: string,
    bookingId: string,
  ): Promise<ExamBooking> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Find the booking
      const booking = await queryRunner.manager.findOne(ExamBooking, {
        where: { bookingId, userId },
        relations: ['timeslot'],
      });

      if (!booking) {
        throw new NotFoundException('Booking not found');
      }

      if (booking.status !== BookingStatus.BOOKED) {
        throw new BadRequestException('Only active bookings can be cancelled');
      }

      // For pre-assessments without timeslots, allow cancellation anytime
      if (!booking.timeslot) {
        // Pre-assessment without timeslot - can cancel immediately
      } else {
        // Regular exam with timeslot - check if it's too late to cancel (e.g., less than 24 hours before exam)
        const examDateTime = new Date(booking.timeslot.date);
        const [startHour, startMinute] = booking.timeslot.startTime
          .split(':')
          .map(Number);
        examDateTime.setHours(startHour, startMinute, 0, 0);
        const hoursUntilExam =
          (examDateTime.getTime() - new Date().getTime()) / (1000 * 60 * 60);
        if (hoursUntilExam < 24) {
          throw new BadRequestException(
            'Cannot cancel booking less than 24 hours before exam',
          );
        }
      }

      // Update booking status
      await queryRunner.manager.update(ExamBooking, bookingId, {
        status: BookingStatus.CANCELLED,
        updatedAt: new Date(),
      });

      // Update timeslot capacity
      await queryRunner.manager.update(ExamTimeslot, booking.timeslotId, {
        currentBookings: () => 'currentBookings - 1',
      });

      await queryRunner.commitTransaction();

      this.logger.log(`User ${userId} cancelled booking ${bookingId}`);

      // Return updated booking
      const updatedBooking = await this.bookingRepository.findOne({
        where: { bookingId },
        relations: ['exam', 'timeslot', 'course'],
      });

      if (!updatedBooking) {
        throw new InternalServerErrorException(
          'Failed to retrieve cancelled booking',
        );
      }

      return updatedBooking;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to cancel booking: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to cancel exam booking');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get available exams for a course that the user can take
   * - Only published exams
   * - Only from courses the user is enrolled in
   * - Excluding exams the user has already attempted/booked
   */
  async getAvailableExamsForCourse(
    userId: string,
    courseId: string,
    search?: string,
  ): Promise<Exam[]> {
    try {
      // First, check if user is enrolled in the course
      const enrollment = await this.courseEnrollmentRepository.findOne({
        where: {
          userId,
          courseId,
          enrollmentStatus: In([
            EnrollmentStatus.ENROLLED,
            EnrollmentStatus.COMPLETED,
          ]),
        },
      });

      if (!enrollment) {
        throw new BadRequestException(
          'User is not enrolled in this course or enrollment is not active',
        );
      }

      // Get exams that user has active bookings for (exclude cancelled bookings)
      const userActiveBookings = await this.bookingRepository.find({
        where: {
          userId,
          courseId,
          status: Not(BookingStatus.CANCELLED), // Exclude cancelled bookings
        },
        select: ['examId'],
      });

      const activeBookingExamIds = userActiveBookings.map(
        (booking) => booking.examId,
      );

      // Build query for available exams
      const queryBuilder = this.examRepository
        .createQueryBuilder('exam')
        .where('exam.courseId = :courseId', { courseId })
        .andWhere('exam.status = :status', { status: ExamStatus.PUBLISHED })
        .andWhere('exam.isActive = :isActive', { isActive: true })
        .andWhere('exam.examDate >= :today', {
          today: new Date().toISOString().split('T')[0],
        });

      // Exclude exams with active bookings (allow cancelled bookings to be rebooked)
      if (activeBookingExamIds.length > 0) {
        queryBuilder.andWhere('exam.examId NOT IN (:...activeBookingExamIds)', {
          activeBookingExamIds,
        });
      }

      // Add search filter if provided
      if (search && search.trim()) {
        queryBuilder.andWhere(
          '(LOWER(exam.title) LIKE LOWER(:search) OR LOWER(exam.description) LIKE LOWER(:search))',
          { search: `%${search.trim()}%` },
        );
      }

      // Order by exam date
      queryBuilder.orderBy('exam.examDate', 'ASC');

      const availableExams = await queryBuilder.getMany();

      this.logger.log(
        `Found ${availableExams.length} available exams for user ${userId} in course ${courseId} (excluded ${activeBookingExamIds.length} with active bookings)`,
      );

      return availableExams;
    } catch (error) {
      this.logger.error(
        `Failed to get available exams: ${error.message}`,
        error.stack,
      );

      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to retrieve available exams',
      );
    }
  }

  /**
   * Get upcoming booked exams for a user
   * - Only booked status exams
   * - Only future timeslots
   * - Include computed fields for UI display
   */
  async getUpcomingBookedExams(
    userId: string,
    filters?: {
      courseId?: string;
      examTitle?: string;
      courseTitle?: string;
    },
  ): Promise<UpcomingExamResponseDto[]> {
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];

      // Build query with filters - use more flexible date/time filtering
      const queryBuilder = this.bookingRepository
        .createQueryBuilder('booking')
        .leftJoinAndSelect('booking.exam', 'exam')
        .leftJoinAndSelect('booking.course', 'course')
        .leftJoinAndSelect('booking.timeslot', 'timeslot')
        .leftJoinAndSelect('exam.questions', 'questions')
        // Join with course enrollments to ensure user is still enrolled
        .leftJoin(
          'course_enrollments',
          'enrollment',
          'enrollment.course_id = booking.courseId AND enrollment.user_id = booking.userId',
        )
        .where('booking.userId = :userId', { userId })
        .andWhere('booking.status = :status', { status: BookingStatus.BOOKED })
        .andWhere(
          // Show all future dates, and for today show all timeslots
          // This allows rescheduled exams to appear properly
          'timeslot.date >= :today',
          { today },
        )
        // Only show exams for courses where user is enrolled or has completed
        .andWhere(
          'enrollment.enrollment_status IN (:...validEnrollmentStatuses)',
          {
            validEnrollmentStatuses: [
              EnrollmentStatus.ENROLLED,
              EnrollmentStatus.COMPLETED,
            ],
          },
        )
        // Exclude exams that have already been attempted by the user
        .andWhere(
          'NOT EXISTS (SELECT 1 FROM exam_instances ei WHERE ei."examId" = exam."examId" AND ei."userId" = :userId AND ei.status IN (:...attemptedStatuses))',
          {
            userId,
            attemptedStatuses: ['started', 'submitted', 'graded'],
          },
        );

      // Apply filters
      if (filters?.courseId) {
        queryBuilder.andWhere('course.courseId = :courseId', {
          courseId: filters.courseId,
        });
      }

      if (filters?.examTitle) {
        queryBuilder.andWhere('exam.title ILIKE :examTitle', {
          examTitle: `%${filters.examTitle}%`,
        });
      }

      if (filters?.courseTitle) {
        queryBuilder.andWhere('course.title ILIKE :courseTitle', {
          courseTitle: `%${filters.courseTitle}%`,
        });
      }

      const bookings = await queryBuilder
        .orderBy('timeslot.date', 'ASC')
        .addOrderBy('timeslot.startTime', 'ASC')
        .getMany();

      // Debug: Log what bookings were found
      this.logger.log(`Found ${bookings.length} bookings for user ${userId}`);
      bookings.forEach((booking) => {
        if (booking.timeslot) {
          this.logger.log(
            `Booking ${booking.bookingId}: date=${booking.timeslot.date}, time=${booking.timeslot.startTime}, status=${booking.status}`,
          );
        } else {
          this.logger.log(
            `Booking ${booking.bookingId}: pre-assessment (no timeslot), status=${booking.status}`,
          );
        }
      });

      // Ensure we get fresh data by using a raw query approach

      // Transform bookings to response DTOs with computed fields
      const upcomingExams = bookings
        .filter((booking) => booking.timeslot !== null) // Filter out pre-assessments without timeslots
        .map((booking) => {
          const now = new Date();

          // At this point, booking.timeslot is guaranteed to be non-null due to filter
          const timeslot = booking.timeslot!;

          // Debug: Log the type and value of the date field
          this.logger.log(
            `Date field type: ${typeof timeslot.date}, value: ${timeslot.date}`,
          );

          // Combine date and time to create proper datetime
          const examDate = new Date(timeslot.date);
          const [startHour, startMinute] = timeslot.startTime
            .split(':')
            .map(Number);
          examDate.setHours(startHour, startMinute, 0, 0);

          const daysUntilExam = Math.ceil(
            (examDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
          );

          // Allow start from 15 min before slot until end of exam (slot start + duration).
          // Previously canStart required now < examDate, so short exams (e.g. 1 min) could never be started at/after the slot time.
          const examDurationMs = (booking.exam.duration || 0) * 60 * 1000;
          const windowStart = examDate.getTime() - 15 * 60 * 1000; // 15 min before
          const windowEnd = examDate.getTime() + examDurationMs; // end of exam
          const canStart =
            daysUntilExam <= 1 && // Within 24 hours of exam
            now.getTime() >= windowStart && // At or after 15 min before start
            now.getTime() <= windowEnd; // At or before end of exam (allows starting during the exam window)

          const canCancel = daysUntilExam > 1; // Can cancel if more than 24 hours away
          const canReschedule = daysUntilExam > 1; // Can reschedule if more than 24 hours away

          return {
            bookingId: booking.bookingId,
            status: booking.status,
            bookingDate:
              booking.bookingDate instanceof Date
                ? booking.bookingDate.toISOString()
                : booking.bookingDate, // Will be converted by TimezoneInterceptor
            course: {
              courseId: booking.course.courseId,
              title: booking.course.title || 'Untitled Course',
              imageUrl: booking.course.imageUrl || undefined,
            },
            exam: {
              examId: booking.exam.examId,
              title: booking.exam.title,
              description: booking.exam.description || undefined,
              examCategory: booking.exam.examCategory,
              examSubtype: booking.exam.examSubtype,
              duration: booking.exam.duration,
              maxAttempts: booking.exam.maxAttempts,
              instructions: booking.exam.instructions || undefined,
              passingScore: Number(booking.exam.passingScore),
            },
            timeslot: {
              timeslotId: booking.timeslotId, // Use the booking's timeslotId directly
              date:
                typeof timeslot.date === 'string'
                  ? timeslot.date
                  : timeslot.date.toISOString().split('T')[0], // Will be converted by TimezoneInterceptor
              startTime: timeslot.startTime,
              endTime: timeslot.endTime,
              status: timeslot.status,
            },
            computed: {
              questionCount: booking.exam.questions?.length || 0,
              canStart,
              canCancel,
              canReschedule,
              daysUntilExam,
              requiresOnlinePresence: true, // Based on exam type, could be configurable
            },
          };
        });

      this.logger.log(
        `Found ${upcomingExams.length} upcoming exams for user ${userId}`,
      );

      return upcomingExams as unknown as UpcomingExamResponseDto[];
    } catch (error) {
      this.logger.error(
        `Failed to get upcoming exams for user ${userId}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve upcoming exams',
      );
    }
  }

  /**
   * Get past/completed booked exams for a user
   * - Includes completed, cancelled, no_show status exams
   * - Includes booked exams where time has passed
   * - Include computed fields for UI display
   */
  async getPastBookedExams(
    userId: string,
    filters?: {
      courseId?: string;
      examTitle?: string;
      courseTitle?: string;
      status?: BookingStatus[];
    },
  ): Promise<PastExamResponseDto[]> {
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0];

      // Build query with filters
      const queryBuilder = this.bookingRepository
        .createQueryBuilder('booking')
        .leftJoinAndSelect('booking.exam', 'exam')
        .leftJoinAndSelect('booking.course', 'course')
        .leftJoinAndSelect('booking.timeslot', 'timeslot')
        .leftJoinAndSelect('exam.questions', 'questions')
        .where('booking.userId = :userId', { userId });

      // Apply status filter or default to all past statuses
      const pastStatuses = filters?.status || [
        BookingStatus.COMPLETED,
        BookingStatus.CANCELLED,
        BookingStatus.NO_SHOW,
      ];

      queryBuilder.andWhere(
        '(booking.status IN (:...pastStatuses) OR (timeslot.date < :today) OR EXISTS (SELECT 1 FROM exam_instances ei WHERE ei."examId" = exam."examId" AND ei."userId" = :userId AND ei.status IN (:...attemptedStatuses)))',
        {
          pastStatuses,
          today,
          userId,
          attemptedStatuses: ['started', 'submitted', 'graded'],
        },
      );

      // Apply other filters
      if (filters?.courseId) {
        queryBuilder.andWhere('course.courseId = :courseId', {
          courseId: filters.courseId,
        });
      }

      if (filters?.examTitle) {
        queryBuilder.andWhere('exam.title ILIKE :examTitle', {
          examTitle: `%${filters.examTitle}%`,
        });
      }

      if (filters?.courseTitle) {
        queryBuilder.andWhere('course.title ILIKE :courseTitle', {
          courseTitle: `%${filters.courseTitle}%`,
        });
      }

      const bookings = await queryBuilder
        .orderBy('timeslot.date', 'DESC')
        .addOrderBy('timeslot.startTime', 'DESC')
        .getMany();

      // Transform bookings to response DTOs with computed fields
      // Filter out pre-assessments without timeslots (they're handled separately)
      const pastExams = bookings
        .filter((booking) => booking.timeslot !== null)
        .map((booking) => {
          if (!booking.timeslot) {
            return null; // Should not happen due to filter, but TypeScript needs this
          }

          const examDate = new Date(booking.timeslot.date);
          const [startHour, startMinute] = booking.timeslot.startTime
            .split(':')
            .map(Number);
          examDate.setHours(startHour, startMinute, 0, 0);

          const daysSinceExam = Math.ceil(
            (now.getTime() - examDate.getTime()) / (1000 * 60 * 60 * 24),
          );

          // Calculate permissions based on timing and status
          const canRetake =
            booking.status === BookingStatus.COMPLETED && daysSinceExam <= 30; // Can retake if completed within 30 days

          const canViewResults = booking.status === BookingStatus.COMPLETED;
          const canBookAgain =
            booking.status === BookingStatus.CANCELLED ||
            booking.status === BookingStatus.NO_SHOW;

          return {
            bookingId: booking.bookingId,
            status: booking.status,
            bookingDate: booking.bookingDate,
            course: {
              courseId: booking.course.courseId,
              title: booking.course.title || 'Untitled Course',
              imageUrl: booking.course.imageUrl || undefined,
            },
            exam: {
              examId: booking.exam.examId,
              title: booking.exam.title,
              description: booking.exam.description || undefined,
              examCategory: booking.exam.examCategory,
              examSubtype: booking.exam.examSubtype,
              duration: booking.exam.duration,
              maxAttempts: booking.exam.maxAttempts,
              instructions: booking.exam.instructions || undefined,
              passingScore: Number(booking.exam.passingScore),
            },
            timeslot: {
              timeslotId: booking.timeslot.timeslotId,
              date:
                typeof booking.timeslot.date === 'string'
                  ? booking.timeslot.date
                  : booking.timeslot.date.toISOString().split('T')[0], // Handle both string and Date types
              startTime: booking.timeslot.startTime,
              endTime: booking.timeslot.endTime,
              status: booking.timeslot.status,
            },
            computed: {
              questionCount: booking.exam.questions?.length || 0,
              canRetake,
              canViewResults,
              canBookAgain,
              daysSinceExam,
              requiresOnlinePresence: true, // Based on exam type, could be configurable
            },
          };
        })
        .filter((exam) => exam !== null) as PastExamResponseDto[];

      this.logger.log(
        `Found ${pastExams.length} past exams for user ${userId}`,
      );

      return pastExams;
    } catch (error) {
      this.logger.error(
        `Failed to get past exams for user ${userId}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to retrieve past exams');
    }
  }

  /**
   * EXAM ATTEMPT FLOW METHODS
   */

  /**
   * Start an exam attempt for a user
   */
  async startExam(
    userId: string,
    startExamDto: StartExamDto,
  ): Promise<ExamSessionResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verify user has a valid booking for this exam
      // Load exam with appropriate relations based on exam type
      const booking = await queryRunner.manager.findOne(ExamBooking, {
        where: {
          bookingId: startExamDto.bookingId,
          userId,
          examId: startExamDto.examId,
          status: BookingStatus.BOOKED,
        },
        relations: [
          'exam',
          'exam.questions',
          'exam.questions.questionLibrary',
          'timeslot',
        ],
      });

      // For practicum exams, ensure problem field is loaded
      if (booking?.exam?.examCategory === ExamCategory.PRACTICUM) {
        // Reload exam with problem field if not already loaded
        if (!booking.exam.problem) {
          const examWithProblem = await queryRunner.manager.findOne(Exam, {
            where: { examId: booking.exam.examId },
          });
          if (examWithProblem) {
            booking.exam.problem = examWithProblem.problem;
          }
        }
      }

      if (!booking) {
        throw new BadRequestException('Valid exam booking not found');
      }

      // Verify exam has questions/assessment
      // For practicum exams, check problem.questions; for others, check exam.questions
      if (booking.exam.examCategory === ExamCategory.PRACTICUM) {
        // Practicum exams: check for questions in problem field
        const hasQuestions =
          booking.exam.problem &&
          typeof booking.exam.problem === 'object' &&
          booking.exam.problem.questions &&
          Array.isArray(booking.exam.problem.questions) &&
          booking.exam.problem.questions.length > 0;

        this.logger.log(
          `Practicum exam ${booking.exam.examId} has ${hasQuestions ? booking.exam.problem.questions.length : 0} assessment questions`,
        );

        if (!hasQuestions) {
          throw new BadRequestException(
            'This exam has no assessment questions available. Please contact your instructor.',
          );
        }
      } else {
        // Other exam types: check exam.questions
        this.logger.log(
          `Exam ${booking.exam.examId} has ${booking.exam.questions?.length || 0} questions`,
        );
        if (!booking.exam.questions || booking.exam.questions.length === 0) {
          throw new BadRequestException(
            'This exam has no questions available. Please contact your instructor.',
          );
        }
      }

      // Check if exam can be started (within allowed time window)
      const now = new Date();

      // For pre-assessments without timeslots, allow immediate start
      if (!booking.timeslot) {
        // Pre-assessment without timeslot - can start immediately
        // No time window restrictions
      } else {
        // Regular exam with timeslot - check time window
        // Combine date and time to create proper datetime
        const timeslotDate = new Date(booking.timeslot.date);
        const [startHour, startMinute] = booking.timeslot.startTime
          .split(':')
          .map(Number);
        timeslotDate.setHours(startHour, startMinute, 0, 0);

        const allowedStartTime = new Date(
          timeslotDate.getTime() - 15 * 60 * 1000,
        ); // 15 minutes before

        // if (now < allowedStartTime) {
        //   throw new BadRequestException('Exam cannot be started yet. Please wait until 15 minutes before the scheduled time.');
        // }

        // Temporarily disabled for testing
        // if (now > timeslotDate) {
        //   throw new BadRequestException('Exam start time has passed');
        // }
      }

      // Check for existing active instance
      const existingInstance = await queryRunner.manager.findOne(ExamInstance, {
        where: {
          userId,
          examId: startExamDto.examId,
          status: In([
            ExamInstanceStatus.STARTED,
            ExamInstanceStatus.IN_PROGRESS,
          ]),
        },
      });

      if (existingInstance) {
        // Resume existing exam
        return this.getExamSession(existingInstance.instanceId, userId);
      }

      // Check attempt limits
      const attemptCount = await queryRunner.manager.count(ExamInstance, {
        where: { userId, examId: startExamDto.examId },
      });

      if (attemptCount >= booking.exam.maxAttempts) {
        throw new BadRequestException('Maximum exam attempts exceeded');
      }

      // Create new exam instance
      const newInstance = queryRunner.manager.create(ExamInstance, {
        examId: startExamDto.examId,
        userId,
        attemptNumber: attemptCount + 1,
        status: ExamInstanceStatus.STARTED,
        startedAt: now,
        currentQuestionIndex: 1,
        answers: {},
      });

      const savedInstance = await queryRunner.manager.save(
        ExamInstance,
        newInstance,
      );

      await queryRunner.commitTransaction();

      this.logger.log(
        `User ${userId} started exam ${startExamDto.examId}, instance ${savedInstance.instanceId}`,
      );

      return this.getExamSession(savedInstance.instanceId, userId);
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Failed to start exam: ${error.message}`, error.stack);

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to start exam');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get current exam session state
   */
  async getExamSession(
    instanceId: string,
    userId: string,
  ): Promise<ExamSessionResponseDto> {
    try {
      const instance = await this.examInstanceRepository.findOne({
        where: { instanceId, userId },
        relations: ['exam', 'exam.questions', 'exam.questions.questionLibrary'],
      });

      // For practicum exams, ensure problem field is loaded
      if (instance?.exam?.examCategory === ExamCategory.PRACTICUM) {
        // Reload exam with problem field if not already loaded
        if (!instance.exam.problem) {
          const examWithProblem = await this.examRepository.findOne({
            where: { examId: instance.exam.examId },
          });
          if (examWithProblem) {
            instance.exam.problem = examWithProblem.problem;
          }
        }
      }

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      if (
        instance.status === ExamInstanceStatus.SUBMITTED ||
        instance.status === ExamInstanceStatus.GRADED
      ) {
        throw new BadRequestException('Exam has already been submitted');
      }

      // Check if exam has expired
      if (instance.isExpired) {
        // Auto-submit expired exam
        await this.autoSubmitExpiredExam(instance);
        throw new BadRequestException('Exam time has expired');
      }

      // Check if exam has questions/assessment
      // For practicum exams, check problem.questions; for others, check exam.questions
      if (instance.exam.examCategory === ExamCategory.PRACTICUM) {
        // Practicum exams: check for questions in problem field
        const hasQuestions =
          instance.exam.problem &&
          typeof instance.exam.problem === 'object' &&
          instance.exam.problem.questions &&
          Array.isArray(instance.exam.problem.questions) &&
          instance.exam.problem.questions.length > 0;

        this.logger.log(
          `getExamSession: Practicum exam ${instance.exam.examId} has ${hasQuestions ? instance.exam.problem.questions.length : 0} assessment questions`,
        );

        if (!hasQuestions) {
          throw new BadRequestException(
            'This exam has no assessment questions available. Please contact your instructor.',
          );
        }
      } else {
        // Other exam types: check exam.questions
        this.logger.log(
          `getExamSession: Exam ${instance.exam.examId} has ${instance.exam.questions?.length || 0} questions`,
        );
        if (!instance.exam.questions || instance.exam.questions.length === 0) {
          throw new BadRequestException(
            'This exam has no questions available. Please contact your instructor.',
          );
        }
      }

      // Get questions based on exam type
      let questions: any[] = [];
      
      if (instance.exam.examCategory === ExamCategory.PRACTICUM) {
        // Practicum exams: get questions from problem.questions
        const problemQuestions = instance.exam.problem?.questions || [];
        questions = problemQuestions
          .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
          .map((q: any) => ({
            questionId: q.id || `question-${q.order || 0}`,
            questionText: q.content || '',
            questionType: 'text', // Practicum questions are text-based
            options: null,
            points: 0, // Practicum questions don't have points in the same way
            order: q.order || 0,
            isRequired: q.required !== undefined ? q.required : true,
            userAnswer: instance.answers?.[q.id || `question-${q.order || 0}`] || null,
          }));
      } else {
        // Other exam types: get questions from exam.questions
        questions = instance.exam.questions
          .sort((a, b) => a.order - b.order)
          .map((eq) => ({
            ...eq.questionLibrary,
            order: eq.order,
            points: eq.points,
            userAnswer: instance.answers?.[eq.questionLibrary.questionId] || null,
          }));
      }

      // Validate currentQuestionIndex
      if (
        instance.currentQuestionIndex < 1 ||
        instance.currentQuestionIndex > questions.length
      ) {
        // Reset to first question if index is invalid
        instance.currentQuestionIndex = 1;
        await this.examInstanceRepository.save(instance);
      }

      const currentQuestion = questions[instance.currentQuestionIndex - 1];
      if (!currentQuestion) {
        throw new BadRequestException(
          `Invalid question index: ${instance.currentQuestionIndex}. Exam has ${questions.length} questions.`,
        );
      }

      const answeredCount = Object.keys(instance.answers || {}).length;

      return {
        instanceId: instance.instanceId,
        exam: {
          examId: instance.exam.examId,
          title: instance.exam.title,
          description: instance.exam.description,
          duration: instance.exam.duration,
          totalQuestions: questions.length,
          passingScore: Number(instance.exam.passingScore),
          instructions: instance.exam.instructions,
        },
        currentQuestion: {
          questionId: currentQuestion.questionId,
          questionText: currentQuestion.questionText,
          questionType: currentQuestion.questionType,
          options: currentQuestion.options,
          points: currentQuestion.points,
          order: currentQuestion.order,
          isRequired: currentQuestion.isRequired,
          userAnswer: currentQuestion.userAnswer,
        },
        session: {
          startedAt: instance.startedAt,
          remainingTimeMinutes: instance.remainingTimeInMinutes,
          currentQuestionIndex: instance.currentQuestionIndex,
          totalQuestions: questions.length,
          answeredQuestions: answeredCount,
          canGoBack: instance.currentQuestionIndex > 1,
          canGoForward: instance.currentQuestionIndex < questions.length,
        },
        navigation: {
          hasPrevious: instance.currentQuestionIndex > 1,
          hasNext: instance.currentQuestionIndex < questions.length,
          canSubmit: answeredCount >= questions.length * 0.5, // Allow submit when 50% answered
        },
      };
    } catch (error) {
      this.logger.error(
        `Failed to get exam session: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to retrieve exam session');
    }
  }

  /**
   * Submit answer for current question
   */
  async submitAnswer(
    instanceId: string,
    userId: string,
    submitAnswerDto: SubmitAnswerDto,
  ): Promise<ExamSessionResponseDto> {
    try {
      const instance = await this.examInstanceRepository.findOne({
        where: { instanceId, userId },
        relations: ['exam'],
      });

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      // For practicum exams, ensure problem field is loaded
      if (instance.exam.examCategory === ExamCategory.PRACTICUM) {
        if (!instance.exam.problem) {
          const examWithProblem = await this.examRepository.findOne({
            where: { examId: instance.exam.examId },
          });
          if (examWithProblem) {
            instance.exam.problem = examWithProblem.problem;
          }
        }
      }

      if (
        instance.status === ExamInstanceStatus.SUBMITTED ||
        instance.status === ExamInstanceStatus.GRADED
      ) {
        throw new BadRequestException('Exam has already been submitted');
      }

      if (instance.isExpired) {
        await this.autoSubmitExpiredExam(instance);
        throw new BadRequestException('Exam time has expired');
      }

      // Update answers
      const currentAnswers = instance.answers || {};
      currentAnswers[submitAnswerDto.questionId] = {
        answer: submitAnswerDto.answer,
        timeSpent: submitAnswerDto.timeSpent || 0,
        submittedAt: new Date(),
      };

      instance.answers = currentAnswers;
      instance.status = ExamInstanceStatus.IN_PROGRESS;

      await this.examInstanceRepository.save(instance);

      this.logger.log(
        `User ${userId} submitted answer for question ${submitAnswerDto.questionId}`,
      );

      return this.getExamSession(instanceId, userId);
    } catch (error) {
      this.logger.error(
        `Failed to submit answer: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to submit answer');
    }
  }

  /**
   * Navigate between questions
   */
  async navigateExam(
    instanceId: string,
    userId: string,
    navigateDto: NavigateExamDto,
  ): Promise<ExamSessionResponseDto> {
    try {
      const instance = await this.examInstanceRepository.findOne({
        where: { instanceId, userId },
        relations: ['exam', 'exam.questions'],
      });

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      // For practicum exams, ensure problem field is loaded
      if (instance.exam.examCategory === ExamCategory.PRACTICUM) {
        if (!instance.exam.problem) {
          const examWithProblem = await this.examRepository.findOne({
            where: { examId: instance.exam.examId },
          });
          if (examWithProblem) {
            instance.exam.problem = examWithProblem.problem;
          }
        }
      }

      if (
        instance.status === ExamInstanceStatus.SUBMITTED ||
        instance.status === ExamInstanceStatus.GRADED
      ) {
        throw new BadRequestException('Exam has already been submitted');
      }

      // Get total questions based on exam type
      let totalQuestions = 0;
      if (instance.exam.examCategory === ExamCategory.PRACTICUM) {
        // Practicum exams: get count from problem.questions
        totalQuestions =
          instance.exam.problem?.questions?.length || 0;
      } else {
        // Other exam types: get count from exam.questions
        totalQuestions = instance.exam.questions?.length || 0;
      }
      let newQuestionIndex = instance.currentQuestionIndex;

      switch (navigateDto.direction) {
        case 'previous':
          newQuestionIndex = Math.max(1, instance.currentQuestionIndex - 1);
          break;
        case 'next':
          newQuestionIndex = Math.min(
            totalQuestions,
            instance.currentQuestionIndex + 1,
          );
          break;
        case 'specific':
          if (
            !navigateDto.questionNumber ||
            navigateDto.questionNumber < 1 ||
            navigateDto.questionNumber > totalQuestions
          ) {
            throw new BadRequestException('Invalid question number');
          }
          newQuestionIndex = navigateDto.questionNumber;
          break;
      }

      instance.currentQuestionIndex = newQuestionIndex;
      await this.examInstanceRepository.save(instance);

      return this.getExamSession(instanceId, userId);
    } catch (error) {
      this.logger.error(
        `Failed to navigate exam: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to navigate exam');
    }
  }

  /**
   * Submit final exam
   */
  async submitExam(
    instanceId: string,
    userId: string,
    submitExamDto: SubmitExamDto,
  ): Promise<ExamResultResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const instance = await queryRunner.manager.findOne(ExamInstance, {
        where: { instanceId, userId },
        relations: [
          'exam',
          'exam.questions',
          'exam.questions.questionLibrary',
          'exam.course',
          'user',
        ],
      });

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      if (
        instance.status === ExamInstanceStatus.SUBMITTED ||
        instance.status === ExamInstanceStatus.GRADED
      ) {
        throw new BadRequestException('Exam has already been submitted');
      }

      const now = new Date();
      const timeSpent = Math.floor(
        (now.getTime() - instance.startedAt.getTime()) / (1000 * 60),
      ); // in minutes

      // Mark as submitted
      instance.status = ExamInstanceStatus.SUBMITTED;
      instance.submittedAt = now;
      instance.timeSpent = timeSpent;
      instance.isLate = submitExamDto.isForceSubmit || false;

      await queryRunner.manager.save(ExamInstance, instance);

      // Only auto-grade non-practicum exams (proctored, practice_assignment, pre_assessment, post_assessment)
      // Practicum exams must be graded manually by instructors
      const isPracticum = instance.exam.examCategory === ExamCategory.PRACTICUM;
      
      let gradingResult: ExamResultResponseDto;
      
      if (isPracticum) {
        // For practicum exams, don't auto-grade - just return submission confirmation
        // The exam will remain in SUBMITTED status until manually graded
        const totalAttempts = await queryRunner.manager.count(ExamInstance, {
          where: { userId: instance.userId, examId: instance.examId },
        });

        const remainingAttempts = Math.max(
          0,
          instance.exam.maxAttempts - totalAttempts,
        );

        gradingResult = {
          instanceId: instance.instanceId,
          exam: {
            examId: instance.exam.examId,
            title: instance.exam.title,
          },
          course: {
            courseId: instance.exam.course?.courseId || '',
            title: instance.exam.course?.title || 'Unknown Course',
          },
          user: {
            userId: instance.user?.userId || '',
            firstName: instance.user?.firstName || '',
            lastName: instance.user?.lastName || '',
            username: instance.user?.username || '',
          },
          result: {
            score: 0, // Placeholder - will be set when manually graded
            percentage: 0, // Placeholder - will be set when manually graded
            passed: false, // Placeholder - will be set when manually graded
            totalQuestions: instance.exam.questions?.length || 0,
            correctAnswers: 0, // Not applicable for practicum (manual grading)
            timeSpent: instance.timeSpent || 0,
            submittedAt: instance.submittedAt,
            feedback: 'Your submission has been received and will be graded by an instructor. Results will be available once grading is complete.',
          },
          nextActions: {
            canRetake: remainingAttempts > 0,
            remainingAttempts,
            canViewAnswers: false, // Can't view until manually graded
          },
        };

        this.logger.log(
          `User ${userId} submitted practicum exam ${instance.examId} - awaiting manual grading`,
        );
      } else {
        // Auto-grade non-practicum exams (proctored, practice_assignment, etc.)
        gradingResult = await this.gradeExam(instance, queryRunner);

        this.logger.log(
          `User ${userId} submitted exam ${instance.examId}, score: ${gradingResult.result.percentage}%`,
        );
      }

      await queryRunner.commitTransaction();

      return gradingResult;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Failed to submit exam: ${error.message}`, error.stack);

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to submit exam');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Grade an exam automatically
   */
  private async gradeExam(
    instance: ExamInstance,
    queryRunner?: any,
  ): Promise<ExamResultResponseDto> {
    const manager = queryRunner?.manager || this.examInstanceRepository.manager;

    try {
      const questions = instance.exam.questions.sort(
        (a, b) => a.order - b.order,
      );
      let totalScore = 0;
      let maxScore = 0;
      let correctAnswers = 0;

      const grading: Record<string, any> = {};

      for (const examQuestion of questions) {
        const question = examQuestion.questionLibrary;
        const userAnswer = instance.answers?.[question.questionId];
        const maxPoints = examQuestion.points;

        maxScore += maxPoints;

        if (userAnswer) {
          const isCorrect = this.checkAnswer(question, userAnswer.answer);
          const points = isCorrect ? maxPoints : 0;

          totalScore += points;
          if (isCorrect) correctAnswers++;

          grading[question.questionId] = {
            userAnswer: userAnswer.answer,
            correctAnswer: question.correctAnswer,
            isCorrect,
            points,
            maxPoints,
            timeSpent: userAnswer.timeSpent || 0,
          };
        } else {
          grading[question.questionId] = {
            userAnswer: null,
            correctAnswer: question.correctAnswer,
            isCorrect: false,
            points: 0,
            maxPoints,
            timeSpent: 0,
          };
        }
      }

      const percentage = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
      const passed = percentage >= Number(instance.exam.passingScore);

      // Update instance with grading results
      instance.score = totalScore;
      instance.percentage = percentage;
      instance.passed = passed;
      instance.grading = grading;
      instance.status = ExamInstanceStatus.GRADED;
      instance.gradedAt = new Date();

      await manager.save(ExamInstance, instance);

      // Check remaining attempts
      const totalAttempts = await manager.count(ExamInstance, {
        where: { userId: instance.userId, examId: instance.examId },
      });

      const remainingAttempts = Math.max(
        0,
        instance.exam.maxAttempts - totalAttempts,
      );

      return {
        instanceId: instance.instanceId,
        exam: {
          examId: instance.exam.examId,
          title: instance.exam.title,
        },
        course: {
          courseId: instance.exam.course?.courseId || '',
          title: instance.exam.course?.title || 'Unknown Course',
        },
        user: {
          userId: instance.user?.userId || '',
          firstName: instance.user?.firstName || '',
          lastName: instance.user?.lastName || '',
          username: instance.user?.username || '',
        },
        result: {
          score: totalScore,
          percentage: Number(percentage.toFixed(2)),
          passed,
          totalQuestions: questions.length,
          correctAnswers,
          timeSpent: instance.timeSpent || 0,
          submittedAt: instance.submittedAt,
          feedback: this.generateFeedback(percentage, passed),
        },
        nextActions: {
          canRetake: !passed && remainingAttempts > 0,
          remainingAttempts,
          canViewAnswers: true,
        },
      };
    } catch (error) {
      this.logger.error(`Failed to grade exam: ${error.message}`, error.stack);
      throw error;
    }
  }

  /**
   * Check if user's answer is correct
   */
  private checkAnswer(question: any, userAnswer: any): boolean {
    if (!userAnswer || !question.correctAnswer) return false;

    // Handle different correct answer formats
    let correctAnswer = question.correctAnswer;

    // If correctAnswer is an object with an 'answer' property, extract it
    if (
      typeof correctAnswer === 'object' &&
      correctAnswer.answer !== undefined
    ) {
      correctAnswer = correctAnswer.answer;
    }

    switch (question.questionType) {
      case 'multiple_choice':
        return String(userAnswer).trim() === String(correctAnswer).trim();

      case 'true_false':
        // Handle boolean comparisons more flexibly
        const userBool = String(userAnswer).toLowerCase().trim();
        const correctBool = String(correctAnswer).toLowerCase().trim();
        return userBool === correctBool;

      case 'essay':
      case 'short_answer':
        // For text answers, basic string comparison (in real scenario, might need AI grading)
        return (
          String(userAnswer).toLowerCase().trim() ===
          String(correctAnswer).toLowerCase().trim()
        );

      case 'numerical':
        const userNum = parseFloat(userAnswer);
        const correctNum = parseFloat(correctAnswer);
        return !isNaN(userNum) && !isNaN(correctNum) && userNum === correctNum;

      case 'fill_in_the_blank':
        return (
          String(userAnswer).toLowerCase().trim() ===
          String(correctAnswer).toLowerCase().trim()
        );

      default:
        // Fallback: try string comparison
        return String(userAnswer).trim() === String(correctAnswer).trim();
    }
  }

  /**
   * Generate feedback based on exam results
   */
  private generateFeedback(percentage: number, passed: boolean): string {
    if (passed) {
      if (percentage >= 90) {
        return 'Excellent work! You have demonstrated a strong understanding of the material.';
      } else if (percentage >= 80) {
        return 'Good job! You have a solid grasp of the concepts.';
      } else {
        return 'Well done! You have met the passing requirements.';
      }
    } else {
      return 'Unfortunately, you did not meet the passing requirements. Please review the material and try again.';
    }
  }

  /**
   * Auto-submit expired exam
   */
  private async autoSubmitExpiredExam(instance: ExamInstance): Promise<void> {
    try {
      instance.status = ExamInstanceStatus.SUBMITTED;
      instance.submittedAt = new Date();
      instance.isLate = true;

      const timeSpent = Math.floor(
        (instance.submittedAt.getTime() - instance.startedAt.getTime()) /
          (1000 * 60),
      );
      instance.timeSpent = timeSpent;

      await this.examInstanceRepository.save(instance);

      this.logger.log(
        `Auto-submitted expired exam instance ${instance.instanceId}`,
      );
    } catch (error) {
      this.logger.error(
        `Failed to auto-submit expired exam: ${error.message}`,
        error.stack,
      );
    }
  }

  /**
   * Regrade a specific exam instance with corrected logic
   */
  async regradeExamInstance(
    instanceId: string,
  ): Promise<ExamResultResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const instance = await queryRunner.manager.findOne(ExamInstance, {
        where: { instanceId },
        relations: [
          'exam',
          'exam.questions',
          'exam.questions.questionLibrary',
          'exam.course',
          'user',
        ],
      });

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      if (
        instance.status !== ExamInstanceStatus.GRADED &&
        instance.status !== ExamInstanceStatus.SUBMITTED
      ) {
        throw new BadRequestException(
          'Can only regrade submitted or graded exams',
        );
      }

      this.logger.log(
        `Regrading exam instance ${instanceId} for user ${instance.userId}`,
      );

      // Store original scores for comparison
      const originalScore = instance.score;
      const originalPercentage = instance.percentage;

      // Regrade using the corrected logic
      const gradingResult = await this.gradeExam(instance, queryRunner);

      await queryRunner.commitTransaction();

      this.logger.log(
        `Regrade completed for instance ${instanceId}: ${originalScore} -> ${gradingResult.result.score} (${originalPercentage}% -> ${gradingResult.result.percentage}%)`,
      );

      return gradingResult;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to regrade exam instance ${instanceId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to regrade exam instance');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Regrade all exam instances that may have been affected by the answer comparison bug
   */
  async regradeAffectedInstances(
    examId?: string,
  ): Promise<{ regraded: number; results: any[] }> {
    try {
      const queryBuilder = this.examInstanceRepository
        .createQueryBuilder('instance')
        .where('instance.status IN (:...statuses)', {
          statuses: [ExamInstanceStatus.GRADED, ExamInstanceStatus.SUBMITTED],
        });

      // If examId provided, only regrade that exam's instances
      if (examId) {
        queryBuilder.andWhere('instance.examId = :examId', { examId });
      }

      // Focus on instances with suspiciously low scores that might be affected
      queryBuilder.andWhere('(instance.percentage < 50 OR instance.score = 0)');

      const affectedInstances = await queryBuilder.getMany();

      this.logger.log(
        `Found ${affectedInstances.length} potentially affected exam instances`,
      );

      const results: any[] = [];
      let regraded = 0;

      for (const instance of affectedInstances) {
        try {
          const result = await this.regradeExamInstance(instance.instanceId);
          results.push({
            instanceId: instance.instanceId,
            userId: instance.userId,
            beforeScore: instance.score,
            afterScore: result.result.score,
            beforePercentage: instance.percentage,
            afterPercentage: result.result.percentage,
            improved: result.result.score > (instance.score || 0),
          });
          regraded++;
        } catch (error) {
          this.logger.error(
            `Failed to regrade instance ${instance.instanceId}: ${error.message}`,
          );
          results.push({
            instanceId: instance.instanceId,
            userId: instance.userId,
            error: error.message,
          });
        }
      }

      return { regraded, results };
    } catch (error) {
      this.logger.error(
        `Failed to regrade affected instances: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to regrade affected instances',
      );
    }
  }

  /**
   * Get exam results for a completed instance
   */
  async getExamResults(
    instanceId: string,
    userId: string,
  ): Promise<ExamResultResponseDto> {
    try {
      const instance = await this.examInstanceRepository.findOne({
        where: { instanceId, userId },
        relations: ['exam', 'exam.course', 'user'],
      });

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      if (instance.status !== ExamInstanceStatus.GRADED) {
        throw new BadRequestException('Exam has not been graded yet');
      }

      const totalAttempts = await this.examInstanceRepository.count({
        where: { userId, examId: instance.examId },
      });

      const remainingAttempts = Math.max(
        0,
        instance.exam.maxAttempts - totalAttempts,
      );

      // Fetch active booking for this user and exam (needed for retake)
      let activeBookingId: string | undefined;
      if (!instance.passed && remainingAttempts > 0) {
        const activeBooking = await this.bookingRepository.findOne({
          where: {
            userId,
            examId: instance.examId,
            status: BookingStatus.BOOKED,
          },
        });
        activeBookingId = activeBooking?.bookingId;
      }

      return {
        instanceId: instance.instanceId,
        exam: {
          examId: instance.exam.examId,
          title: instance.exam.title,
        },
        course: {
          courseId: instance.exam.course?.courseId || '',
          title: instance.exam.course?.title || 'Unknown Course',
        },
        user: {
          userId: instance.user?.userId || '',
          firstName: instance.user?.firstName || '',
          lastName: instance.user?.lastName || '',
          username: instance.user?.username || '',
        },
        result: {
          score: instance.score || 0,
          percentage: Number(instance.percentage) || 0,
          passed: instance.passed || false,
          totalQuestions: Object.keys(instance.grading || {}).length,
          correctAnswers: Object.values(instance.grading || {}).filter(
            (g: any) => g.isCorrect,
          ).length,
          timeSpent: instance.timeSpent || 0,
          submittedAt: instance.submittedAt,
          feedback: instance.feedback ?? undefined,
        },
        nextActions: {
          canRetake: !instance.passed && remainingAttempts > 0,
          remainingAttempts,
          canViewAnswers: true,
          bookingId: activeBookingId,
        },
      };
    } catch (error) {
      this.logger.error(
        `Failed to get exam results: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to retrieve exam results');
    }
  }

  /**
   * Get detailed exam review with questions, answers, and explanations
   */
  async getExamReview(
    instanceId: string,
    userId: string,
  ): Promise<ExamReviewResponseDto> {
    try {
      this.logger.log(
        `Getting exam review for instance ${instanceId} and user ${userId}`,
      );

      // Fetch exam instance with all related data
      const instance = await this.examInstanceRepository.findOne({
        where: { instanceId, userId },
        relations: [
          'exam',
          'exam.course',
          'exam.questions',
          'exam.questions.questionLibrary',
          'user',
        ],
      });

      if (!instance) {
        throw new NotFoundException('Exam instance not found');
      }

      // For practicum exams, ensure problem field is loaded
      const isPracticum = instance.exam.examCategory === ExamCategory.PRACTICUM;
      if (isPracticum && !instance.exam.problem) {
        const examWithProblem = await this.examRepository.findOne({
          where: { examId: instance.exam.examId },
        });
        if (examWithProblem) {
          instance.exam.problem = examWithProblem.problem;
        }
      }

      // Check if exam is graded (for practicum, allow submitted status too)
      if (isPracticum) {
        if (
          instance.status !== ExamInstanceStatus.GRADED &&
          instance.status !== ExamInstanceStatus.SUBMITTED
        ) {
          throw new BadRequestException(
            'Exam review is only available for submitted or graded practicum exams',
          );
        }
      } else {
        if (instance.status !== ExamInstanceStatus.GRADED) {
          throw new BadRequestException(
            'Exam review is only available for graded exams',
          );
        }
      }

      let reviewQuestions: ExamReviewQuestionDto[] = [];
      let totalQuestions = 0;
      let maxScore = 0;
      let correctAnswers = 0;
      let incorrectAnswers = 0;
      let unansweredQuestions = 0;

      if (isPracticum) {
        // Practicum exams: get questions from problem.questions
        const problemQuestions = instance.exam.problem?.questions || [];
        const sortedQuestions = problemQuestions.sort(
          (a: any, b: any) => (a.order || 0) - (b.order || 0),
        );

        reviewQuestions = sortedQuestions.map((q: any) => {
          const questionId = q.id || `question-${q.order || 0}`;
          const userAnswerInfo = instance.answers?.[questionId];
          const gradingInfo = instance.grading?.[questionId];

          return {
            questionId,
            order: q.order || 0,
            questionText: q.content || '',
            questionType: 'text', // Practicum questions are text-based
            options: null,
            maxPoints: 0, // Practicum questions don't have automatic points
            pointsEarned: gradingInfo?.points || 0,
            userAnswer: gradingInfo?.userAnswer || userAnswerInfo?.answer || null,
            correctAnswer: null, // No correct answer for practicum (manual grading)
            isCorrect: gradingInfo?.isCorrect || false,
            explanation: gradingInfo?.feedback || undefined,
            timeSpent: gradingInfo?.timeSpent || userAnswerInfo?.timeSpent || 0,
          };
        });

        totalQuestions = reviewQuestions.length;
        maxScore = instance.exam.examScore || 0;
        // For practicum, these don't apply the same way
        correctAnswers = 0;
        incorrectAnswers = 0;
        unansweredQuestions = reviewQuestions.filter(
          (q) => q.userAnswer === null || q.userAnswer === undefined,
        ).length;
      } else {
        // Regular exams: get questions from exam.questions
        const sortedQuestions = instance.exam.questions.sort(
          (a, b) => a.order - b.order,
        );

        // Build detailed question review
        reviewQuestions = sortedQuestions.map((examQuestion) => {
          const question = examQuestion.questionLibrary;
          const gradingInfo = instance.grading?.[question.questionId];
          const userAnswerInfo = instance.answers?.[question.questionId];

          // Normalize correctAnswer shape by question type
          let normalizedCorrectAnswer: any = null;
          if (question.correctAnswer) {
            if (question.questionType === 'true_false') {
              // Expect a single value representing True/False
              // Accept various stored formats and normalize to a simple value
              const raw = question.correctAnswer;
              let val: string | boolean | null = null;
              if (typeof raw === 'string') {
                const s = raw.trim().toLowerCase();
                val =
                  s === 'true' || s === 't' || s === 'a'
                    ? 'True'
                    : s === 'false' || s === 'f' || s === 'b'
                      ? 'False'
                      : null;
              } else if (typeof raw === 'boolean') {
                val = raw ? 'True' : 'False';
              } else if (Array.isArray(raw)) {
                // Take first element and normalize
                const first = (raw[0] ?? '').toString().trim().toLowerCase();
                val =
                  first === 'true' || first === 't' || first === 'a'
                    ? 'True'
                    : first === 'false' || first === 'f' || first === 'b'
                      ? 'False'
                      : null;
              } else if (raw && typeof raw === 'object' && 'answer' in raw) {
                const ans = (raw.answer ?? '').toString().trim().toLowerCase();
                val =
                  ans === 'true' || ans === 't' || ans === 'a'
                    ? 'True'
                    : ans === 'false' || ans === 'f' || ans === 'b'
                      ? 'False'
                      : null;
              }
              normalizedCorrectAnswer = val
                ? { answer: val, explanation: question.explanation || '' }
                : null;
            } else if (question.questionType === 'multiple_choice') {
              // Keep existing structure (could be single or array)
              normalizedCorrectAnswer = question.correctAnswer;
            } else {
              // Default passthrough
              normalizedCorrectAnswer = question.correctAnswer;
            }
          }

          return {
            questionId: question.questionId,
            order: examQuestion.order,
            questionText: question.questionText,
            questionType: question.questionType,
            options:
              question.questionType === 'true_false'
                ? {
                    A: (question.options?.A ?? 'True') || 'True',
                    B: (question.options?.B ?? 'False') || 'False',
                  }
                : question.options,
            maxPoints: examQuestion.points,
            pointsEarned: gradingInfo?.points || 0,
            userAnswer:
              gradingInfo?.userAnswer || userAnswerInfo?.answer || null,
            correctAnswer: normalizedCorrectAnswer,
            isCorrect: gradingInfo?.isCorrect || false,
            explanation: question.explanation || undefined,
            timeSpent: gradingInfo?.timeSpent || userAnswerInfo?.timeSpent || 0,
          };
        },
      );

        // Calculate statistics for regular exams
        totalQuestions = reviewQuestions.length;
        correctAnswers = reviewQuestions.filter((q) => q.isCorrect).length;
        incorrectAnswers = reviewQuestions.filter(
          (q) =>
            !q.isCorrect && q.userAnswer !== null && q.userAnswer !== undefined,
        ).length;
        unansweredQuestions = reviewQuestions.filter(
          (q) => q.userAnswer === null || q.userAnswer === undefined,
        ).length;

        maxScore = reviewQuestions.reduce((sum, q) => sum + q.maxPoints, 0);
      }

      // Get total attempts for this exam
      const totalAttempts = await this.examInstanceRepository.count({
        where: { examId: instance.examId, userId },
      });

      const remainingAttempts = Math.max(
        0,
        instance.exam.maxAttempts - totalAttempts,
      );

      // For practicum exams, results are only meaningful if graded
      const isGraded = instance.status === ExamInstanceStatus.GRADED;
      const requiresManualGrading = isPracticum && !isGraded;

      return {
        instanceId: instance.instanceId,
        exam: {
          examId: instance.exam.examId,
          title: instance.exam.title,
          description: instance.exam.description,
          passingScore: Number(instance.exam.passingScore),
          examCategory: instance.exam.examCategory,
          examSubtype: instance.exam.examSubtype,
        },
        course: {
          courseId: instance.exam.course?.courseId || '',
          title: instance.exam.course?.title || 'Unknown Course',
        },
        attempt: {
          attemptNumber: instance.attemptNumber,
          startedAt: instance.startedAt,
          submittedAt: instance.submittedAt,
          gradedAt: instance.gradedAt,
          timeSpent: instance.timeSpent || 0,
          status: instance.status,
        },
        // For practicum exams, results structure is different
        isPracticum,
        requiresManualGrading,
        results: isPracticum && !isGraded
          ? {
              // Practicum submitted but not graded yet
              score: null,
              maxScore: instance.exam.examScore || 0,
              percentage: null,
              passed: null,
              totalQuestions,
              correctAnswers: null,
              incorrectAnswers: null,
              unansweredQuestions,
              feedback: 'Your submission is pending manual grading by the instructor.',
            }
          : {
              // Regular exam or graded practicum
              score: Number(instance.score) || 0,
              maxScore: isPracticum ? (instance.exam.examScore || 0) : maxScore,
              percentage: Number(instance.percentage) || 0,
              passed: instance.passed || false,
              totalQuestions,
              correctAnswers: isPracticum ? null : correctAnswers,
              incorrectAnswers: isPracticum ? null : incorrectAnswers,
              unansweredQuestions,
              feedback: instance.feedback,
            },
        questions: reviewQuestions,
        nextActions: {
          canRetake: !instance.passed && remainingAttempts > 0,
          remainingAttempts,
          canPrint: true, // Can be configured based on exam settings
          certificateAvailable: instance.passed, // Certificate available if passed
        },
      };
    } catch (error) {
      this.logger.error(
        `Failed to get exam review: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to retrieve exam review');
    }
  }

  // Bulk Exam Assignment Methods
  /**
   * Assign multiple exams to multiple students
   */
  async bulkAssignExams(bulkAssignDto: any): Promise<any> {
    const { studentIds, exams, courseId, notes } = bulkAssignDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const results = {
        totalAssignments: 0,
        successfulAssignments: 0,
        failedAssignments: 0,
        successful: [] as Array<{
          studentId: string;
          examId: string;
          timeslotId: string | null;
          bookingId: string;
        }>,
        failed: [] as Array<{
          studentId: string;
          examId: string;
          error: string;
        }>,
      };

      // Validate all students exist
      const students = await queryRunner.manager.find(User, {
        where: { userId: In(studentIds) },
      });

      if (students.length !== studentIds.length) {
        const foundUserIds = students.map((u) => u.userId);
        const missingUserIds = studentIds.filter(
          (id) => !foundUserIds.includes(id),
        );
        throw new BadRequestException(
          `Students not found: ${missingUserIds.join(', ')}`,
        );
      }

      // Validate all exams exist
      const examIds = exams.map((e) => e.examId);
      const examEntities = await queryRunner.manager.find(Exam, {
        where: { examId: In(examIds) },
      });

      if (examEntities.length !== examIds.length) {
        const foundExamIds = examEntities.map((e) => e.examId);
        const missingExamIds = examIds.filter(
          (id) => !foundExamIds.includes(id),
        );
        throw new BadRequestException(
          `Exams not found: ${missingExamIds.join(', ')}`,
        );
      }

      // If courseId provided, validate students are enrolled
      if (courseId) {
        const enrollments = await queryRunner.manager.find(CourseEnrollment, {
          where: {
            courseId,
            userId: In(studentIds),
            enrollmentStatus: EnrollmentStatus.ENROLLED,
          },
        });

        if (enrollments.length !== studentIds.length) {
          const enrolledUserIds = enrollments.map((e) => e.userId);
          const notEnrolledIds = studentIds.filter(
            (id) => !enrolledUserIds.includes(id),
          );
          throw new BadRequestException(
            `Students not enrolled in course: ${notEnrolledIds.join(', ')}`,
          );
        }
      }

      // Process each student-exam combination
      for (const studentId of studentIds) {
        for (const examAssignment of exams) {
          results.totalAssignments++;

          try {
            const booking = await this.assignExamToStudentInternal(
              queryRunner,
              studentId,
              examAssignment.examId,
              examAssignment.timeslotId,
              courseId,
              examAssignment.notes || notes,
            );

            results.successfulAssignments++;
            results.successful.push({
              studentId,
              examId: examAssignment.examId,
              timeslotId: booking.timeslotId,
              bookingId: booking.bookingId,
            });
          } catch (error) {
            results.failedAssignments++;
            results.failed.push({
              studentId,
              examId: examAssignment.examId,
              error: error.message,
            });
          }
        }
      }

      await queryRunner.commitTransaction();
      return results;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Failed to bulk assign exams: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to bulk assign exams');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Assign multiple students to a single exam
   */
  async assignStudentsToExam(assignDto: any): Promise<any> {
    const { examId, studentIds, timeslotId, courseId, notes } = assignDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const results = {
        totalAssignments: studentIds.length,
        successfulAssignments: 0,
        failedAssignments: 0,
        successful: [] as Array<{
          studentId: string;
          examId: string;
          timeslotId: string | null;
          bookingId: string;
        }>,
        failed: [] as Array<{
          studentId: string;
          examId: string;
          error: string;
        }>,
      };

      // Validate exam exists
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Validate all students exist
      const students = await queryRunner.manager.find(User, {
        where: { userId: In(studentIds) },
      });

      if (students.length !== studentIds.length) {
        const foundUserIds = students.map((u) => u.userId);
        const missingUserIds = studentIds.filter(
          (id) => !foundUserIds.includes(id),
        );
        throw new BadRequestException(
          `Students not found: ${missingUserIds.join(', ')}`,
        );
      }

      // If courseId provided, validate students are enrolled
      if (courseId) {
        const enrollments = await queryRunner.manager.find(CourseEnrollment, {
          where: {
            courseId,
            userId: In(studentIds),
            enrollmentStatus: EnrollmentStatus.ENROLLED,
          },
        });

        if (enrollments.length !== studentIds.length) {
          const enrolledUserIds = enrollments.map((e) => e.userId);
          const notEnrolledIds = studentIds.filter(
            (id) => !enrolledUserIds.includes(id),
          );
          throw new BadRequestException(
            `Students not enrolled in course: ${notEnrolledIds.join(', ')}`,
          );
        }
      }

      // Process each student
      for (const studentId of studentIds) {
        try {
          const booking = await this.assignExamToStudentInternal(
            queryRunner,
            studentId,
            examId,
            timeslotId,
            courseId,
            notes,
          );

          results.successfulAssignments++;
          results.successful.push({
            studentId,
            examId,
            timeslotId: booking.timeslotId,
            bookingId: booking.bookingId,
          });
        } catch (error) {
          results.failedAssignments++;
          results.failed.push({
            studentId,
            examId,
            error: error.message,
          });
        }
      }

      await queryRunner.commitTransaction();
      return results;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to assign students to exam: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to assign students to exam',
      );
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Assign multiple exams to a single student
   */
  async assignExamsToStudent(assignDto: any): Promise<any> {
    const { studentId, exams, courseId, notes } = assignDto;

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const results = {
        totalAssignments: exams.length,
        successfulAssignments: 0,
        failedAssignments: 0,
        successful: [] as Array<{
          studentId: string;
          examId: string;
          timeslotId: string | null;
          bookingId: string;
        }>,
        failed: [] as Array<{
          studentId: string;
          examId: string;
          error: string;
        }>,
      };

      // Validate student exists
      const student = await queryRunner.manager.findOne(User, {
        where: { userId: studentId },
      });

      if (!student) {
        throw new NotFoundException(`Student with ID ${studentId} not found`);
      }

      // Validate all exams exist
      const examIds = exams.map((e) => e.examId);
      const examEntities = await queryRunner.manager.find(Exam, {
        where: { examId: In(examIds) },
      });

      if (examEntities.length !== examIds.length) {
        const foundExamIds = examEntities.map((e) => e.examId);
        const missingExamIds = examIds.filter(
          (id) => !foundExamIds.includes(id),
        );
        throw new BadRequestException(
          `Exams not found: ${missingExamIds.join(', ')}`,
        );
      }

      // If courseId provided, validate student is enrolled
      if (courseId) {
        const enrollment = await queryRunner.manager.findOne(CourseEnrollment, {
          where: {
            courseId,
            userId: studentId,
            enrollmentStatus: EnrollmentStatus.ENROLLED,
          },
        });

        if (!enrollment) {
          throw new BadRequestException(`Student not enrolled in course`);
        }
      }

      // Process each exam
      for (const examAssignment of exams) {
        try {
          const booking = await this.assignExamToStudentInternal(
            queryRunner,
            studentId,
            examAssignment.examId,
            examAssignment.timeslotId,
            courseId,
            examAssignment.notes || notes,
          );

          results.successfulAssignments++;
          results.successful.push({
            studentId,
            examId: examAssignment.examId,
            timeslotId: booking.timeslotId,
            bookingId: booking.bookingId,
          });
        } catch (error) {
          results.failedAssignments++;
          results.failed.push({
            studentId,
            examId: examAssignment.examId,
            error: error.message,
          });
        }
      }

      await queryRunner.commitTransaction();
      return results;
    } catch (error) {
      await queryRunner.rollbackTransaction();

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      this.logger.error(
        `Failed to assign exams to student: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to assign exams to student',
      );
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Internal method to assign an exam to a student
   */
  private async assignExamToStudentInternal(
    queryRunner: any,
    userId: string,
    examId: string,
    timeslotId?: string,
    courseId?: string,
    notes?: string,
  ): Promise<ExamBooking> {
    // Get exam details
    const exam = await queryRunner.manager.findOne(Exam, {
      where: { examId },
    });

    if (!exam) {
      throw new NotFoundException(`Exam with ID ${examId} not found`);
    }

    // Determine courseId if not provided
    const targetCourseId = courseId || exam.courseId;

    // Check if user is enrolled in the course
    const enrollment = await queryRunner.manager.findOne(CourseEnrollment, {
      where: {
        courseId: targetCourseId,
        userId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
      },
    });

    if (!enrollment) {
      throw new BadRequestException(
        `User not enrolled in course ${targetCourseId}`,
      );
    }

    // Find available timeslot
    let timeslot: ExamTimeslot;

    if (timeslotId) {
      // Use specific timeslot
      timeslot = await queryRunner.manager.findOne(ExamTimeslot, {
        where: { timeslotId, examId },
      });

      if (!timeslot) {
        throw new NotFoundException(
          `Timeslot ${timeslotId} not found for exam ${examId}`,
        );
      }
    } else {
      // Find first available timeslot
      timeslot = await queryRunner.manager.findOne(ExamTimeslot, {
        where: {
          examId,
          status: TimeslotStatus.AVAILABLE,
        },
        order: { date: 'ASC', startTime: 'ASC' },
      });

      if (!timeslot) {
        throw new BadRequestException(
          `No available timeslots found for exam ${examId}`,
        );
      }
    }

    // Check if timeslot is available
    if (!timeslot.isAvailable) {
      throw new BadRequestException(
        `Timeslot ${timeslot.timeslotId} is not available`,
      );
    }

    // Check for existing booking conflicts
    const existingBooking = await queryRunner.manager.findOne(ExamBooking, {
      where: {
        userId,
        examId,
        status: Not(BookingStatus.CANCELLED),
      },
    });

    if (existingBooking) {
      throw new ConflictException(
        `User already has an active booking for exam ${examId}`,
      );
    }

    // Check for timeslot conflicts
    const existingTimeslotBooking = await queryRunner.manager.findOne(
      ExamBooking,
      {
        where: {
          userId,
          timeslotId: timeslot.timeslotId,
          status: Not(BookingStatus.CANCELLED),
        },
      },
    );

    if (existingTimeslotBooking) {
      throw new ConflictException(
        `User already has a booking for timeslot ${timeslot.timeslotId}`,
      );
    }

    // Create the booking
    const booking = queryRunner.manager.create(ExamBooking, {
      userId,
      courseId: targetCourseId,
      examId,
      timeslotId: timeslot.timeslotId,
      status: BookingStatus.BOOKED,
      bookingDate: new Date(),
      notes: notes || null,
    });

    const savedBooking = await queryRunner.manager.save(booking);

    // Update timeslot current bookings count
    await queryRunner.manager.update(
      ExamTimeslot,
      { timeslotId: timeslot.timeslotId },
      { currentBookings: () => 'currentBookings + 1' },
    );

    return savedBooking;
  }

  /**
   * Get eligible students for selected exams
   */
  async getEligibleStudents(
    examIds: string[],
    search?: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<any> {
    try {
      // Validate input
      if (!examIds || examIds.length === 0) {
        throw new BadRequestException('Exam IDs are required');
      }

      if (page < 1) page = 1;
      if (limit < 1) limit = 10;
      // First, validate all exams exist
      const allExams = await this.dataSource.getRepository(Exam).find({
        where: { examId: In(examIds) },
        relations: ['course'],
      });

      if (allExams.length !== examIds.length) {
        const foundExamIds = allExams.map((e) => e.examId);
        const missingExamIds = examIds.filter(
          (id) => !foundExamIds.includes(id),
        );
        throw new BadRequestException(
          `Exams not found: ${missingExamIds.join(', ')}`,
        );
      }

      // Then filter exams that have valid timeslots
      const examsWithValidTimeslots: Exam[] = [];
      for (const exam of allExams) {
        const validTimeslots = await this.dataSource
          .getRepository(ExamTimeslot)
          .createQueryBuilder('timeslot')
          .where('timeslot.examId = :examId', { examId: exam.examId })
          .andWhere('timeslot.status = :status', {
            status: TimeslotStatus.AVAILABLE,
          })
          .andWhere('timeslot.currentBookings < timeslot.maxCapacity')
          .andWhere('timeslot.date > :currentDate', {
            currentDate: new Date().toISOString().split('T')[0],
          })
          .getCount();

        if (validTimeslots > 0) {
          examsWithValidTimeslots.push(exam);
        }
      }

      if (examsWithValidTimeslots.length === 0) {
        throw new BadRequestException('No exams found with valid timeslots');
      }

      const exams = examsWithValidTimeslots;

      // Get unique course IDs from exams
      const courseIds = [...new Set(exams.map((exam) => exam.courseId))];

      // Get bookings per student per exam (to filter out exams they're already booked for)
      const studentExamBookings = await this.bookingRepository
        .createQueryBuilder('booking')
        .select('booking.userId', 'userId')
        .addSelect('booking.examId', 'examId')
        .where('booking.examId IN (:...examIds)', { examIds })
        .andWhere('booking.status != :cancelledStatus', {
          cancelledStatus: BookingStatus.CANCELLED,
        })
        .getRawMany();

      // Create a map of userId -> Set of examIds they're booked for
      const studentBookingsMap = new Map<string, Set<string>>();
      studentExamBookings.forEach((item: any) => {
        if (!studentBookingsMap.has(item.userId)) {
          studentBookingsMap.set(item.userId, new Set());
        }
        studentBookingsMap.get(item.userId)!.add(item.examId);
      });

      // Find all students enrolled in these courses
      // Don't exclude students entirely - we'll filter exams per student later
      const queryBuilder = this.dataSource
        .getRepository(User)
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.roles', 'roles')
        .where(
          'user.userId IN (SELECT enrollment.user_id FROM course_enrollments enrollment WHERE enrollment.course_id IN (:...courseIds) AND enrollment.enrollment_status = :status)',
          {
            courseIds,
            status: EnrollmentStatus.ENROLLED,
          },
        )
        .andWhere('LOWER(roles.name) IN (:...roles)', {
          roles: ['student', 'learner', 'Student'],
        });

      // Apply search filter
      if (search) {
        queryBuilder.andWhere(
          '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR user.email ILIKE :search)',
          { search: `%${search}%` },
        );
      }

      // Get total count
      const totalStudents = await queryBuilder.getCount();

      // Apply pagination
      const students = await queryBuilder
        .skip((page - 1) * limit)
        .take(limit)
        .getMany();

      // Get enrollment details for each student
      const enrollments = await this.dataSource
        .getRepository(CourseEnrollment)
        .createQueryBuilder('enrollment')
        .leftJoinAndSelect('enrollment.course', 'course')
        .where('enrollment.user_id IN (:...userIds)', {
          userIds: students.map((s) => s.userId),
        })
        .andWhere('enrollment.course_id IN (:...courseIds)', { courseIds })
        .andWhere('enrollment.enrollment_status = :status', {
          status: EnrollmentStatus.ENROLLED,
        })
        .getMany();

      // Get timeslot information for each exam
      const timeslots = await this.dataSource.getRepository(ExamTimeslot).find({
        where: { examId: In(examIds) },
      });

      // Get count of students who have been assigned/booked for each exam
      // Count from ExamBooking, excluding cancelled bookings
      const studentsTakenCounts = await this.bookingRepository
        .createQueryBuilder('booking')
        .select('booking.examId', 'examId')
        .addSelect('COUNT(DISTINCT booking.userId)', 'count')
        .where('booking.examId IN (:...examIds)', { examIds })
        .andWhere('booking.status != :cancelledStatus', {
          cancelledStatus: BookingStatus.CANCELLED,
        })
        .groupBy('booking.examId')
        .getRawMany();

      // Create a map of examId -> studentsTakenCount
      const studentsTakenMap = new Map<string, number>();
      studentsTakenCounts.forEach((item: any) => {
        studentsTakenMap.set(item.examId, parseInt(item.count, 10));
      });

      // Build response
      const eligibleStudents = students
        .map((student) => {
          const studentEnrollments = enrollments.filter(
            (e) => e.userId === student.userId,
          );

          // Get exams this student is already booked for
          const studentBookedExams =
            studentBookingsMap.get(student.userId) || new Set<string>();

          const enrolledCourses = studentEnrollments.map((enrollment) => {
            const courseExams = exams.filter(
              (exam) => exam.courseId === enrollment.courseId,
            );

            // Filter out exams the student is already booked for
            const eligibleExams = courseExams
              .filter((exam) => !studentBookedExams.has(exam.examId))
              .map((exam) => {
                const examTimeslots = timeslots.filter(
                  (ts) => ts.examId === exam.examId,
                );
                const availableTimeslots = examTimeslots.filter(
                  (ts) => ts.isAvailable,
                ).length;

                return {
                  examId: exam.examId,
                  examTitle: exam.title,
                  examCategory: exam.examCategory,
                  examSubtype: exam.examSubtype,
                  examDate: exam.examDate,
                  studentsTaken: studentsTakenMap.get(exam.examId) || 0,
                  availableTimeslots,
                  totalTimeslots: examTimeslots.length,
                };
              });

            return {
              courseId: enrollment.courseId,
              courseTitle: enrollment.course.title,
              enrollmentStatus: enrollment.enrollmentStatus,
              enrollmentDate: enrollment.enrollmentDate,
              eligibleExams,
            };
          });

          // Filter out courses with no eligible exams
          const coursesWithEligibleExams = enrolledCourses.filter(
            (course) => course.eligibleExams.length > 0,
          );

          const totalEligibleExams = coursesWithEligibleExams.reduce(
            (total, course) => total + course.eligibleExams.length,
            0,
          );

          return {
            userId: student.userId,
            firstName: student.firstName,
            lastName: student.lastName,
            email: student.email,
            username: student.username,
            enrolledCourses: coursesWithEligibleExams,
            totalEligibleExams,
          };
        })
        .filter((student) => student.totalEligibleExams > 0); // Only include students with at least one eligible exam

      // Calculate summary
      const summary = {
        totalEligibleStudents: totalStudents,
        coursesInvolved: courseIds.length,
        examsInvolved: examIds.length,
        totalPossibleAssignments: totalStudents * examIds.length,
      };

      const pagination = {
        page,
        limit,
        total: totalStudents,
        totalPages: Math.ceil(totalStudents / limit),
      };

      return {
        eligibleStudents,
        summary,
        pagination,
      };
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.error(
        `Failed to get eligible students: ${error.message}`,
        error.stack,
      );
      this.logger.error(`Exam IDs: ${examIds.join(', ')}`);
      throw new InternalServerErrorException('Failed to get eligible students');
    }
  }

  /**
   * Get pre-assessment exam for a course
   */
  async getPreAssessmentForCourse(courseId: string): Promise<Exam | null> {
    try {
      const preAssessment = await this.examRepository.findOne({
        where: {
          courseId,
          examCategory: ExamCategory.PRE_ASSESSMENT,
        },
      });

      return preAssessment || null;
    } catch (error) {
      this.logger.error(
        `Failed to get pre-assessment for course ${courseId}: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Check if user has completed the pre-assessment for a course
   */
  async hasCompletedPreAssessment(
    userId: string,
    courseId: string,
  ): Promise<boolean> {
    try {
      // First, check if course has a pre-assessment
      const preAssessment = await this.getPreAssessmentForCourse(courseId);

      if (!preAssessment) {
        // No pre-assessment exists, so user is considered to have "completed" it
        return true;
      }

      // Check if user has a completed attempt
      const completedAttempt = await this.examInstanceRepository.findOne({
        where: {
          userId,
          examId: preAssessment.examId,
          status: In([ExamInstanceStatus.SUBMITTED, ExamInstanceStatus.GRADED]),
        },
      });

      return !!completedAttempt;
    } catch (error) {
      this.logger.error(
        `Failed to check pre-assessment completion for user ${userId} in course ${courseId}: ${error.message}`,
        error.stack,
      );
      // On error, return false to be safe (content will be locked)
      return false;
    }
  }

  /**
   * Get post-assessment exam for a course
   */
  async getPostAssessmentForCourse(courseId: string): Promise<Exam | null> {
    try {
      const postAssessment = await this.examRepository.findOne({
        where: {
          courseId,
          examCategory: ExamCategory.POST_ASSESSMENT,
        },
      });

      return postAssessment || null;
    } catch (error) {
      this.logger.error(
        `Failed to get post-assessment for course ${courseId}: ${error.message}`,
        error.stack,
      );
      return null;
    }
  }

  /**
   * Check if user has completed the post-assessment for a course
   */
  async hasCompletedPostAssessment(
    userId: string,
    courseId: string,
  ): Promise<boolean> {
    try {
      // First, check if course has a post-assessment
      const postAssessment = await this.getPostAssessmentForCourse(courseId);

      if (!postAssessment) {
        // No post-assessment exists, so user is considered to have "completed" it
        return true;
      }

      // Check if user has a completed attempt
      const completedAttempt = await this.examInstanceRepository.findOne({
        where: {
          userId,
          examId: postAssessment.examId,
          status: In([ExamInstanceStatus.SUBMITTED, ExamInstanceStatus.GRADED]),
        },
      });

      return !!completedAttempt;
    } catch (error) {
      this.logger.error(
        `Failed to check post-assessment completion for user ${userId} in course ${courseId}: ${error.message}`,
        error.stack,
      );
      // On error, return false to be safe (course won't be marked complete)
      return false;
    }
  }

  /**
   * Duplicate a Pre-Assessment as a Post-Assessment
   */
  async duplicateAsPostAssessment(examId: string): Promise<Exam> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Fetch the source exam (Pre-Assessment) with relations
      const sourceExam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
        relations: ['questions'],
      });

      if (!sourceExam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // 2. Validate that the source exam is a Pre-Assessment
      if (sourceExam.examCategory !== ExamCategory.PRE_ASSESSMENT) {
        throw new BadRequestException(
          'Only Pre-Assessment exams can be duplicated as Post-Assessments',
        );
      }

      // 3. Check if a Post-Assessment already exists for the course
      const existingPostAssessment = await queryRunner.manager.findOne(Exam, {
        where: {
          courseId: sourceExam.courseId,
          examCategory: ExamCategory.POST_ASSESSMENT,
        },
      });

      if (existingPostAssessment) {
        throw new ConflictException(
          'A Post-Assessment already exists for this course',
        );
      }

      // 4. Create a new Exam entity
      const newExam = queryRunner.manager.create(Exam, {
        title: `${sourceExam.title} - Post Assessment`,
        description: sourceExam.description,
        courseId: sourceExam.courseId,
        duration: sourceExam.duration,
        passingScore: sourceExam.passingScore,
        maxAttempts: sourceExam.maxAttempts,
        examCategory: ExamCategory.POST_ASSESSMENT,
        status: ExamStatus.DRAFT,
        createdBy: sourceExam.createdBy,
        instructorId: sourceExam.instructorId,
        isActive: true,
        examDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // Default 1 year from now
      });

      const savedExam = await queryRunner.manager.save(Exam, newExam);

      // 5. Duplicate questions
      if (sourceExam.questions && sourceExam.questions.length > 0) {
        const newQuestions = sourceExam.questions.map((sourceQuestion) => {
          return queryRunner.manager.create(ExamQuestion, {
            examId: savedExam.examId,
            questionLibraryId: sourceQuestion.questionLibraryId,
            order: sourceQuestion.order,
            points: sourceQuestion.points,
          });
        });

        await queryRunner.manager.save(ExamQuestion, newQuestions);
      }

      await queryRunner.commitTransaction();
      this.logger.log(
        `Successfully duplicated Pre-Assessment ${examId} as Post-Assessment ${savedExam.examId}`,
      );

      return savedExam;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(
        `Failed to duplicate exam as post-assessment: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to duplicate exam as post-assessment',
      );
    } finally {
      await queryRunner.release();
    }
  }

  // ===== Exam Attempt Management =====

  /**
   * Start a new exam attempt with atomic transaction-based limit enforcement
   * @param examId - The ID of the exam
   * @param userId - The ID of the user starting the attempt
   * @param startExamAttemptDto - Optional booking information
   * @returns The created attempt details
   * @throws ConflictException if max attempts reached
   * @throws NotFoundException if exam not found
   * @throws BadRequestException if exam is not published or booking validation fails
   */
  async startExamAttempt(
    examId: string,
    userId: string,
    startExamAttemptDto: StartExamAttemptDto = {},
  ): Promise<StartExamAttemptResponseDto> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Step 1: Find and lock the exam for this operation
      const exam = await queryRunner.manager.findOne(Exam, {
        where: { examId },
      });

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Step 2: Verify exam is published
      if (exam.status !== ExamStatus.PUBLISHED) {
        throw new BadRequestException(
          'Cannot start attempt for exam that is not published',
        );
      }

      // Step 3: Check booking validation if bookingId provided
      if (startExamAttemptDto.bookingId) {
        const booking = await queryRunner.manager.findOne(ExamBooking, {
          where: {
            bookingId: startExamAttemptDto.bookingId,
            userId,
            examId,
          },
          relations: ['timeslot'],
        });

        if (!booking) {
          throw new BadRequestException(
            'Booking not found or does not belong to this user',
          );
        }

        if (booking.status === BookingStatus.CANCELLED) {
          throw new BadRequestException('Cannot use a cancelled booking');
        }

        // Validate timeslot timing if applicable
        if (booking.timeslot) {
          const now = new Date();
          const slotDate = new Date(booking.timeslot.date);
          const [startHour, startMinute] = booking.timeslot.startTime
            .split(':')
            .map(Number);
          const [endHour, endMinute] = booking.timeslot.endTime
            .split(':')
            .map(Number);

          const slotStart = new Date(slotDate);
          slotStart.setHours(startHour, startMinute, 0, 0);

          const slotEnd = new Date(slotDate);
          slotEnd.setHours(endHour, endMinute, 0, 0);

          if (now < slotStart || now > slotEnd) {
            throw new BadRequestException(
              'Current time is outside the booked timeslot window',
            );
          }
        }
      }

      // Step 4: Count existing attempts (using SELECT FOR UPDATE to lock rows)
      const existingAttempts = await queryRunner.manager
        .createQueryBuilder(ExamAttempt, 'attempt')
        .where('attempt.examId = :examId', { examId })
        .andWhere('attempt.userId = :userId', { userId })
        .setLock('pessimistic_write')
        .getCount();

      // Step 5: Check if max attempts reached (unless unlimited)
      const maxAttempts = exam.maxAttempts;
      const isUnlimited = maxAttempts === null || maxAttempts === -1;

      if (!isUnlimited && existingAttempts >= maxAttempts) {
        throw new ConflictException(
          `Maximum number of attempts (${maxAttempts}) reached for this exam`,
        );
      }

      // Step 6: Create new attempt
      const attemptNumber = existingAttempts + 1;
      const newAttempt = queryRunner.manager.create(ExamAttempt, {
        examId,
        userId,
        bookingId: startExamAttemptDto.bookingId || null,
        attemptNumber,
        status: ExamAttemptStatus.IN_PROGRESS,
        startedAt: new Date(),
      });

      const savedAttempt = await queryRunner.manager.save(
        ExamAttempt,
        newAttempt,
      );

      // Step 7: Commit transaction
      await queryRunner.commitTransaction();

      this.logger.log(
        `User ${userId} started attempt ${attemptNumber} for exam ${examId} (attempt ID: ${savedAttempt.id})`,
      );

      // Step 8: Return response
      return {
        attemptId: savedAttempt.id,
        attemptNumber: savedAttempt.attemptNumber,
        examId: exam.examId,
        examCategory: exam.examCategory,
        examSubtype: exam.examSubtype,
        startedAt: savedAttempt.startedAt,
      };
    } catch (error) {
      // Rollback on any error
      await queryRunner.rollbackTransaction();

      this.logger.error(
        `Failed to start exam attempt for exam ${examId}, user ${userId}: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException ||
        error instanceof ConflictException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to start exam attempt');
    } finally {
      await queryRunner.release();
    }
  }

  /**
   * Get attempts summary for a user on a specific exam
   * @param examId - The ID of the exam
   * @param userId - The ID of the user
   * @returns Summary of attempts made, max attempts, and remaining attempts
   */
  async getAttemptsSummary(
    examId: string,
    userId: string,
  ): Promise<ExamAttemptsSummaryDto> {
    try {
      // Step 1: Verify exam exists
      // First try to find as examId, if not found, try as instanceId
      let exam = await this.examRepository.findOne({
        where: { examId },
      });

      // If not found as examId, check if it's an instanceId
      if (!exam) {
        const instance = await this.examInstanceRepository.findOne({
          where: { instanceId: examId, userId },
          relations: ['exam'],
        });

        if (instance && instance.exam) {
          exam = instance.exam;
          examId = instance.exam.examId; // Update examId to the actual exam ID
          this.logger.log(
            `Found exam via instanceId: ${examId} (original ID was instanceId)`,
          );
        }
      }

      if (!exam) {
        throw new NotFoundException(`Exam with ID ${examId} not found`);
      }

      // Step 2: Count user's attempts for this exam
      const attemptsMade = await this.examAttemptRepository.count({
        where: {
          examId,
          userId,
        },
      });

      // Step 3: Calculate remaining attempts
      const maxAttempts = exam.maxAttempts;
      const isUnlimited = maxAttempts === null || maxAttempts === -1;

      let remainingAttempts: number | null = null;
      let canRetake = true;

      if (!isUnlimited) {
        remainingAttempts = Math.max(0, maxAttempts - attemptsMade);
        canRetake = remainingAttempts > 0;
      }

      this.logger.log(
        `Attempts summary for exam ${examId}, user ${userId}: ${attemptsMade}/${isUnlimited ? 'unlimited' : maxAttempts}`,
      );

      return {
        attemptsMade,
        maxAttempts: isUnlimited ? null : maxAttempts,
        remainingAttempts,
        canRetake,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get attempts summary for exam ${examId}, user ${userId}: ${error.message}`,
        error.stack,
      );

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to get exam attempts summary',
      );
    }
  }

  /**
   * Get all attempts for a specific user on an exam
   * @param examId - The ID of the exam
   * @param userId - The ID of the user
   * @returns List of all attempts with details
   */
  async getUserExamAttempts(
    examId: string,
    userId: string,
  ): Promise<ExamAttempt[]> {
    try {
      // First try to find as examId, if not found, try as instanceId
      let actualExamId = examId;
      const exam = await this.examRepository.findOne({
        where: { examId },
      });

      // If not found as examId, check if it's an instanceId
      if (!exam) {
        const instance = await this.examInstanceRepository.findOne({
          where: { instanceId: examId, userId },
          relations: ['exam'],
        });

        if (instance && instance.exam) {
          actualExamId = instance.exam.examId;
          this.logger.log(
            `Found exam via instanceId: ${actualExamId} (original ID was instanceId)`,
          );
        } else {
          throw new NotFoundException(`Exam with ID ${examId} not found`);
        }
      }

      const attempts = await this.examAttemptRepository.find({
        where: {
          examId: actualExamId,
          userId,
        },
        order: {
          attemptNumber: 'ASC',
        },
      });

      return attempts;
    } catch (error) {
      this.logger.error(
        `Failed to get user exam attempts for exam ${examId}, user ${userId}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get user exam attempts',
      );
    }
  }
}
