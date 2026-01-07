import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Request,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiBody,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { EXAM_PERMISSIONS, COURSE_PERMISSIONS, USER_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { ExamsService } from '../services/exams.service';
import { AssessmentTrackingService } from '../services/assessment-tracking.service';
import { CreateExamDto } from '../dto/create-exam.dto';
import { UpdateExamDto } from '../dto/update-exam.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { CreateRubricDto } from '../dto/create-rubric.dto';
import { UpdatePracticumProblemDto } from '../dto/update-practicum-problem.dto';
import { UpdatePracticumRubricDto } from '../dto/update-practicum-rubric.dto';
import { PublishExamDto } from '../dto/publish-exam.dto';
import { Exam, ExamCategory, ExamSubtype } from '../entities/exam.entity';
import { ExamQuestion } from '../entities/exam-question.entity';
import { ExamRubric } from '../entities/exam-rubric.entity';
import { ExamStatus } from '../entities/exam.entity';
import { ExamBooking } from '../entities/exam-booking.entity';
import { DuplicateExamDto } from '../dto/duplicate-exam.dto';
import { CreateBookingDto } from '../dto/create-booking.dto';
import { GetAvailableExamsDto } from '../dto/get-available-exams.dto';
import {
  CreateTimeslotDto,
  CreateMultipleTimeslotsDto,
  BulkTimeslotGenerationDto,
} from '../dto/create-timeslot.dto';
import { TimeslotPaginationDto } from '../dto/timeslot-pagination.dto';
import { PaginatedTimeslotsResponseDto } from '../dto/paginated-timeslots-response.dto';
import { UpcomingExamResponseDto } from '../dto/upcoming-exams-response.dto';
import { PastExamResponseDto } from '../dto/past-exams-response.dto';
import { UserBookingResponseDto } from '../dto/user-booking-response.dto';
import { StartExamDto } from '../dto/start-exam.dto';
import { SubmitAnswerDto } from '../dto/submit-answer.dto';
import { NavigateExamDto } from '../dto/navigate-exam.dto';
import { SubmitExamDto, ExamResultResponseDto } from '../dto/submit-exam.dto';
import { ExamSessionResponseDto } from '../dto/exam-question-response.dto';
import { ExamSummaryDto } from '../dto/exam-summary.dto';
import { ExamReviewResponseDto } from '../dto/exam-review-response.dto';
import { StartExamAttemptDto } from '../dto/start-exam-attempt.dto';
import {
  StartExamAttemptResponseDto,
  ExamAttemptsSummaryDto,
} from '../dto/exam-attempts-response.dto';
import {
  BulkAssignExamsDto,
  AssignStudentsToExamDto,
  AssignExamsToStudentDto,
  BulkAssignmentResponseDto,
} from '../dto/bulk-assign-exams.dto';
import {
  EligibleStudentsRequestDto,
  EligibleStudentsResponseDto,
} from '../dto/eligible-students.dto';
import {
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../../question-library/entities/question-library.entity';
import {
  GradeSubmissionDto,
  GradeSubmissionResponseDto,
} from '../dto/grade-submission.dto';
import {
  AssessmentSubmissionListResponseDto,
} from '../dto/assessment-submission-list.dto';
import {
  LearnerExamSubmissionListResponseDto,
} from '../dto/learner-submission-list.dto';
import {
  PracticumSubmissionDetailResponseDto,
} from '../dto/practicum-submission-detail.dto';

@ApiTags('Exams')
@Controller('exams')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ExamsController {
  constructor(
    private readonly examsService: ExamsService,
    private readonly assessmentTrackingService: AssessmentTrackingService,
  ) {}

  @Get('categories-test')
  @ApiOperation({
    summary: 'Get question categories',
    description: 'Get all available question categories from database enum',
  })
  @ApiResponse({ status: 200, description: 'List of question categories' })
  // Using imported QuestionCategory enum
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

      return {
        message: 'Question categories retrieved successfully',
        categories,
      };
    } catch (error) {
      return {
        message: 'Failed to get categories',
        error: error.message,
        categories: [],
      };
    }
  }

  @Get('questions/categories')
  @ApiOperation({
    summary: 'Get question categories (original path)',
    description: 'Get all available question categories from database enum',
  })
  @ApiResponse({ status: 200, description: 'List of question categories' })
  // Using imported QuestionCategory enum
  async getQuestionCategoriesOriginal(): Promise<any> {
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

      return categories; // Return just the array for the original path
    } catch (error) {
      return [];
    }
  }

  // Exam Details Tab - CRUD Operations (Same for all exam types)
  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE)
  @ApiOperation({
    summary: 'Create a new exam',
    description:
      'Create exam details for Practicum, Proctored, or Practice Assignment exams',
  })
  @ApiResponse({
    status: 201,
    description: 'Exam created successfully',
    type: Exam,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(
    @Body() createExamDto: CreateExamDto,
    @Request() req,
  ): Promise<Exam> {
    return this.examsService.create(
      createExamDto,
      req.user.userId,
      req.user.userId,
    );
  }

  // Debug endpoint to check database structure
  @Get('practicum/debug/check-fields')
  @ApiOperation({
    summary: 'Debug: Check if practicum fields exist in database',
    description: 'Temporary endpoint to verify database structure',
  })
  async checkPracticumFields(): Promise<any> {
    try {
      // Try to query the exam table with practicum fields
      const result = await this.examsService.checkPracticumFields();
      return { success: true, fields: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Proctored or Practice Assignment - specific endpoints
  @Post('proctored')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Create a new proctored exam',
    description: 'Create a proctored exam with basic details (Tab 1)',
  })
  @ApiResponse({
    status: 201,
    description: 'Proctored exam created successfully',
    type: Exam,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - exam title already exists',
  })
  async createProctoredExam(
    @Body() createExamDto: CreateExamDto,
    @Request() req,
  ): Promise<Exam> {
    // Check if user is super admin using permission-based detection
    const isSuperAdmin = TenantFilterUtils.isSuperadmin(req.user);

    // Handle organizationId based on user type
    if (!isSuperAdmin) {
      // Regular users: Ignore any organizationId in DTO (security: prevent org spoofing)
      // Organization will be auto-assigned from course in service
      createExamDto.organizationId = undefined;
    }
    // Super admin: Accept organizationId from request body (from dropdown selection)

    // Ensure exam category is proctored
    // createExamDto.examCategory = ExamCategory.PROCTORED;
    return this.examsService.create(createExamDto, req.user.userId);
  }

  @Get('proctored/:examId')
  @ApiOperation({
    summary: 'Get proctored exam by ID',
    description: 'Retrieve proctored exam details',
  })
  @ApiResponse({ status: 200, description: 'Proctored exam details' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getProctoredExam(@Param('examId') examId: string): Promise<Exam> {
    return this.examsService.findOne(examId);
  }

  @Patch('proctored/:examId/details')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Update proctored exam details (Tab 1)',
    description: 'Update basic exam configuration for proctored exams',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam details updated successfully',
    type: Exam,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updateProctoredExamDetails(
    @Param('examId') examId: string,
    @Body() updateExamDto: UpdateExamDto,
  ): Promise<Exam> {
    return this.examsService.update(examId, updateExamDto);
  }

  @Get('proctored/:examId/preview')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Get proctored exam preview (Tab 3)',
    description: 'Get exam summary for preview and validation',
  })
  @ApiResponse({ status: 200, description: 'Exam preview data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getProctoredExamPreview(@Param('examId') examId: string): Promise<any> {
    return this.examsService.getProctoredExamPreview(examId);
  }

  @Post('proctored/:examId/publish')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Publish proctored exam (Tab 3)',
    description: 'Publish the proctored exam',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam published successfully',
    type: Exam,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async publishProctoredExam(
    @Param('examId') examId: string,
    @Body() publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    return this.examsService.publishExam(examId, publishExamDto);
  }

  @Get('proctored/available')
  @ApiOperation({
    summary: 'Get available proctored exams',
    description: 'Get all published proctored exams available to students',
  })
  @ApiResponse({ status: 200, description: 'Available proctored exams' })
  async getAvailableProctoredExams(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('courseId') courseId?: string,
    @Request() req?: any,
  ): Promise<{ items: Exam[]; total: number }> {
    return this.examsService.findAll(
      {
        page,
        limit,
        examCategory: ExamCategory.PROCTORED,
        status: ExamStatus.PUBLISHED,
        courseId,
      },
      req?.user,
    );
  }

  @Post('proctored/:examId/start')
  @ApiOperation({
    summary: 'Start proctored exam',
    description: 'Start taking a proctored exam (creates an exam instance)',
  })
  @ApiResponse({ status: 201, description: 'Exam started successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async startProctoredExam(
    @Param('examId') examId: string,
    @Request() req,
  ): Promise<any> {
    return this.examsService.startProctoredExam(examId, req.user.userId);
  }

  @Post('proctored/instances/:instanceId/submit')
  @ApiOperation({
    summary: 'Submit proctored exam',
    description: 'Submit answers for a proctored exam',
  })
  @ApiResponse({ status: 200, description: 'Exam submitted successfully' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async submitProctoredExam(
    @Param('instanceId') instanceId: string,
    @Body() submissionData: any,
    @Request() req,
  ): Promise<any> {
    return this.examsService.submitProctoredExam(
      instanceId,
      submissionData,
      req.user.userId,
    );
  }

  @Get('proctored/instances/my')
  @ApiOperation({
    summary: 'Get my proctored exam instances',
    description: 'Get all proctored exam instances for the current user',
  })
  @ApiResponse({ status: 200, description: 'User proctored exam instances' })
  async getMyProctoredInstances(@Request() req): Promise<any[]> {
    return this.examsService.getMyProctoredInstances(req.user.userId);
  }

  // Practicum-specific endpoints
  @Post('practicum')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Create a new practicum exam',
    description: 'Create a practicum exam with basic details (Tab 1)',
  })
  @ApiResponse({
    status: 201,
    description: 'Practicum exam created successfully',
    type: Exam,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({
    status: 409,
    description: 'Conflict - exam title already exists',
  })
  async createPracticumExam(
    @Body() createExamDto: CreateExamDto,
    @Request() req,
  ): Promise<Exam> {
    // Check if user is super admin using permission-based detection
    const isSuperAdmin = TenantFilterUtils.isSuperadmin(req.user);

    // Handle organizationId based on user type
    if (!isSuperAdmin) {
      // Regular users: Ignore any organizationId in DTO (security: prevent org spoofing)
      // Organization will be auto-assigned from course in service
      createExamDto.organizationId = undefined;
    }
    // Super admin: Accept organizationId from request body (from dropdown selection)

    // Ensure exam category is practicum
    createExamDto.examCategory = ExamCategory.PRACTICUM;
    return this.examsService.create(
      createExamDto,
      req.user.userId,
      req.user.userId,
    );
  }

  @Get('practicum/:examId/complete')
  @ApiOperation({
    summary: 'Get complete practicum exam with all data',
    description:
      'Get complete practicum exam including all tab data (details, problem, rubric, preview)',
  })
  @ApiResponse({ status: 200, description: 'Complete exam data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getCompletePracticumExam(
    @Param('examId') examId: string,
  ): Promise<any> {
    return this.examsService.getCompletePracticumExam(examId);
  }

  @Get('practicum/:examId')
  @ApiOperation({
    summary: 'Get practicum exam by ID with all tab data',
    description:
      'Retrieve complete practicum exam with problem and rubric data',
  })
  @ApiResponse({ status: 200, description: 'Practicum exam details' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getPracticumExam(@Param('examId') examId: string): Promise<Exam> {
    return this.examsService.findOne(examId);
  }

  @Patch('practicum/:examId/details')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Update practicum exam details (Tab 1)',
    description: 'Update basic exam configuration for practicum exams',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam details updated successfully',
    type: Exam,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updatePracticumExamDetails(
    @Param('examId') examId: string,
    @Body() updateExamDto: UpdateExamDto,
  ): Promise<Exam> {
    return this.examsService.update(examId, updateExamDto);
  }

  @Patch('practicum/:examId/problem')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Update practicum assessment questions (Tab 2)',
    description:
      'Update the assessment questions for practicum exams. Supports multiple questions with rich text content.',
  })
  @ApiResponse({ status: 200, description: 'Assessment questions updated successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updatePracticumProblem(
    @Param('examId') examId: string,
    @Body() problemData: UpdatePracticumProblemDto,
  ): Promise<any> {
    return this.examsService.updatePracticumProblem(examId, problemData);
  }

  @Patch('practicum/:examId/rubric')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Update practicum rubric criteria (Tab 3)',
    description: 'Update the grading rubric criteria for practicum exams. Supports multiple criteria with rich text content.',
  })
  @ApiResponse({ status: 200, description: 'Rubric criteria updated successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updatePracticumRubric(
    @Param('examId') examId: string,
    @Body() rubricData: UpdatePracticumRubricDto,
  ): Promise<any> {
    return this.examsService.updatePracticumRubric(examId, rubricData);
  }

  @Get('practicum/:examId/preview')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Get practicum exam preview (Tab 4)',
    description: 'Get exam summary for preview and validation',
  })
  @ApiResponse({ status: 200, description: 'Exam preview data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getPracticumExamPreview(@Param('examId') examId: string): Promise<any> {
    return this.examsService.getPracticumExamPreview(examId);
  }

  @Post('practicum/:examId/publish')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Publish practicum exam (Tab 4)',
    description: 'Publish the practicum exam',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam published successfully',
    type: Exam,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async publishPracticumExam(
    @Param('examId') examId: string,
    @Body() publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    return this.examsService.publishExam(examId, publishExamDto);
  }

  // Student-facing practicum endpoints
  @Get('practicum/available')
  @ApiOperation({
    summary: 'Get available practicum exams',
    description: 'Get all published practicum exams available to students',
  })
  @ApiResponse({
    status: 200,
    description: 'List of available practicum exams',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'courseId', required: false, type: String })
  async getAvailablePracticumExams(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('courseId') courseId?: string,
    @Request() req?: any,
  ): Promise<{ items: Exam[]; total: number }> {
    return this.examsService.findAll(
      {
        page,
        limit,
        examCategory: ExamCategory.PRACTICUM,
        status: 'published' as any,
        courseId,
      },
      req?.user,
    );
  }

  @Post('practicum/:examId/start')
  @ApiOperation({
    summary: 'Start practicum exam',
    description: 'Start taking a practicum exam (creates an exam instance)',
  })
  @ApiResponse({ status: 201, description: 'Exam started successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async startPracticumExam(
    @Param('examId') examId: string,
    @Request() req,
  ): Promise<any> {
    return this.examsService.startPracticumExam(examId, req.user.userId);
  }

  @Post('practicum/instances/:instanceId/submit')
  @ApiOperation({
    summary: 'Submit practicum solution',
    description: 'Submit solution for a practicum exam',
  })
  @ApiResponse({ status: 200, description: 'Solution submitted successfully' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async submitPracticumSolution(
    @Param('instanceId') instanceId: string,
    @Body() submissionData: any,
    @Request() req,
  ): Promise<any> {
    return this.examsService.submitPracticumSolution(
      instanceId,
      submissionData,
      req.user.userId,
    );
  }

  @Get('practicum/instances/my')
  @ApiOperation({
    summary: 'Get my practicum exam instances',
    description: "Get current user's practicum exam instances",
  })
  @ApiResponse({
    status: 200,
    description: "List of user's practicum instances",
  })
  async getMyPracticumInstances(@Request() req): Promise<any[]> {
    return this.examsService.getMyPracticumInstances(req.user.userId);
  }

  // Grading and analytics endpoints
  @Post('practicum/instances/:instanceId/grade')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Grade practicum instance',
    description: 'Grade a submitted practicum instance',
  })
  @ApiResponse({ status: 200, description: 'Instance graded successfully' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async gradePracticumInstance(
    @Param('instanceId') instanceId: string,
    @Body() gradingData: any,
    @Request() req,
  ): Promise<any> {
    return this.examsService.gradePracticumInstance(
      instanceId,
      gradingData,
      req.user.userId,
    );
  }

  @Get('practicum/:examId/analytics')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Get practicum exam analytics',
    description: 'Get comprehensive analytics for a practicum exam',
  })
  @ApiResponse({ status: 200, description: 'Exam analytics data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getPracticumExamAnalytics(
    @Param('examId') examId: string,
  ): Promise<any> {
    return this.examsService.getPracticumExamAnalytics(examId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all exams with filtering and pagination' })
  @ApiResponse({ status: 200, description: 'List of exams' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['draft', 'published', 'scheduled', 'archived'],
  })
  @ApiQuery({
    name: 'examCategory',
    required: false,
    enum: [
      'practicum',
      'proctored',
      'practice_assignment',
      'pre_assessment',
      'post_assessment',
    ],
  })
  @ApiQuery({
    name: 'examSubtype',
    required: false,
    enum: [
      'final',
      'midterm',
      'quiz',
      'assignment',
      'practical',
      'project',
      'homework',
    ],
  })
  @ApiQuery({ name: 'courseId', required: false, type: String })
  @ApiQuery({
    name: 'hasValidTimeslots',
    required: false,
    type: Boolean,
    description:
      'Filter exams that have available timeslots (not expired or full)',
  })
  async findAll(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @Query('status') status?: string,
    @Query('examCategory') examCategory?: string,
    @Query('examSubtype') examSubtype?: string,
    @Query('courseId') courseId?: string,
    @Query('hasValidTimeslots') hasValidTimeslots?: boolean,
  ): Promise<{ items: Exam[]; total: number }> {
    // Check if user is superadmin - superadmins see all exams across all organizations
    // Check both permission and role name as fallback
    const isSuperadmin =
      TenantFilterUtils.isSuperadmin(req.user) ||
      req.user?.roles?.some((role: any) => {
        if (typeof role === 'string') {
          return role === 'superadmin';
        }
        return role?.name === 'superadmin';
      });
    
    // Check if user is org admin - org admins should see all exams in their org, not just their own
    const isOrgAdmin =
      !isSuperadmin &&
      (req.user?.userOrganizations?.some(
        (userOrg: any) => userOrg.isAdmin === true || userOrg.role === 'admin',
      ) ||
        req.user?.roles?.includes('admin'));

    return this.examsService.findAll(
      {
        page,
        limit,
        search,
        status: status as any,
        examCategory: examCategory as any,
        examSubtype: examSubtype as any,
        courseId,
        hasValidTimeslots,
        // Only set instructorId for non-admin users (neither superadmin nor org admin)
        // Superadmins and org admins should see all exams (superadmin: all orgs, org admin: their org)
        instructorId:
          !isSuperadmin &&
          !isOrgAdmin &&
          (req.user.permissions?.includes('courses.course.update') ||
            req.user.permissions?.includes('courses.course.create'))
            ? req.user.userId
            : undefined,
      },
      req.user,
    );
  }

  // ===== ASSESSMENT TRACKING ENDPOINTS =====

  @Get('submissions')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW)
  @ApiOperation({
    summary: 'Get all exam submissions with filtering and pagination',
    description:
      'Retrieve all exam submissions for instructors and admins. Supports filtering by learner, course, exam category, and status.',
  })
  @ApiResponse({
    status: 200,
    description: 'Submissions retrieved successfully',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    example: 1,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
    type: Number,
  })
  @ApiQuery({
    name: 'learnerId',
    required: false,
    description: 'Filter by learner ID',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'examCategory',
    required: false,
    description: 'Filter by exam category (practicum, proctored, etc.)',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status (graded, pending)',
    enum: ['graded', 'pending'],
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search by learner name or course name',
  })
  async getSubmissions(
    @Request() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('learnerId') learnerId?: string,
    @Query('courseId') courseId?: string,
    @Query('examCategory') examCategory?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
  ): Promise<AssessmentSubmissionListResponseDto> {
    return this.assessmentTrackingService.findAllSubmissions(
      {
        page,
        limit,
        learnerId,
        courseId,
        examCategory,
        status,
        search,
      },
      req.user,
    );
  }

  @Get('my-submissions')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW)
  @ApiOperation({
    summary: 'Get learner\'s own exam submissions',
    description:
      'Retrieve all exam submissions for the current learner with filtering and pagination.',
  })
  @ApiResponse({
    status: 200,
    description: 'Submissions retrieved successfully',
    type: LearnerExamSubmissionListResponseDto,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    example: 1,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
    type: Number,
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'examCategory',
    required: false,
    description: 'Filter by exam category (practicum, proctored, etc.)',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status (graded, pending)',
    enum: ['graded', 'pending'],
  })
  async getMySubmissions(
    @Request() req: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('courseId') courseId?: string,
    @Query('examCategory') examCategory?: string,
    @Query('status') status?: string,
  ): Promise<LearnerExamSubmissionListResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException('User not authenticated');
    }

    return this.assessmentTrackingService.getMySubmissions(userId, {
      page,
      limit,
      courseId,
      examCategory,
      status,
    });
  }

  @Get('my-submissions/:instanceId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW)
  @ApiOperation({
    summary: 'Get learner\'s own exam submission detail',
    description:
      'Retrieve detailed information about a specific exam submission, including questions, answers, marks, and rubrics.',
  })
  @ApiParam({
    name: 'instanceId',
    description: 'Exam instance ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Submission details retrieved successfully',
    type: PracticumSubmissionDetailResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'No permission to view this submission',
  })
  @ApiResponse({
    status: 404,
    description: 'Submission not found',
  })
  async getMySubmissionDetail(
    @Param('instanceId') instanceId: string,
    @Request() req: any,
  ): Promise<PracticumSubmissionDetailResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException('User not authenticated');
    }

    return this.assessmentTrackingService.getMySubmissionDetail(
      instanceId,
      userId,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get exam by ID with all details' })
  @ApiResponse({ status: 200, description: 'Exam details', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async findOne(@Param('id') examId: string): Promise<Exam> {
    return this.examsService.findOne(examId);
  }

  @Get(':examId/summary')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get exam summary for learners',
    description:
      'Get basic exam details that learners need before starting an exam: duration, question count, scores, and attempt limits',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam summary retrieved successfully',
    type: ExamSummaryDto,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getExamSummary(
    @Param('examId') examId: string,
    @Request() req: any,
  ): Promise<ExamSummaryDto> {
    return this.examsService.getExamSummary(examId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Update exam details',
    description: 'Update exam details (Exam Details Tab)',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam updated successfully',
    type: Exam,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async update(
    @Param('id') examId: string,
    @Body() updateExamDto: UpdateExamDto,
  ): Promise<Exam> {
    return this.examsService.update(examId, updateExamDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Delete exam with all related data',
    description:
      'Delete an exam along with all its questions, rubrics, and related data. This operation is irreversible.',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam and all related data deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async remove(
    @Param('id') examId: string,
  ): Promise<{ message: string; examId: string; deletedData: any }> {
    await this.examsService.remove(examId);

    return {
      message: 'Exam and all related data deleted successfully',
      examId,
      deletedData: {
        exam: true,
        questions: true,
        rubrics: true,
      },
    };
  }

  @Post(':id/duplicate')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Duplicate exam with all related data',
    description:
      'Create a copy of an exam along with all its questions, rubrics, and related data. The duplicated exam will be in DRAFT status.',
  })
  @ApiResponse({
    status: 201,
    description: 'Exam duplicated successfully',
    type: Exam,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - insufficient permissions',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async duplicateExam(
    @Param('id') examId: string,
    @Body() body?: DuplicateExamDto,
  ): Promise<Exam> {
    return this.examsService.duplicateExam(examId, body?.newTitle);
  }

  @Post(':id/duplicate-as-post-assessment')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Duplicate Pre-Assessment as Post-Assessment',
    description:
      'Create a Post-Assessment copy of a Pre-Assessment. The new exam will have the same questions but will be marked as Post-Assessment.',
  })
  @ApiResponse({
    status: 201,
    description: 'Exam duplicated successfully as Post-Assessment',
    type: Exam,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  @ApiResponse({
    status: 400,
    description: 'Bad request - Source exam is not a Pre-Assessment',
  })
  @ApiResponse({
    status: 409,
    description: 'Conflict - Post-Assessment already exists',
  })
  async duplicateAsPostAssessment(@Param('id') examId: string): Promise<Exam> {
    return this.examsService.duplicateAsPostAssessment(examId);
  }

  // Questions Tab - Question Management (Proctored/Practice exams)
  @Get(':id/questions')
  @ApiOperation({
    summary: 'Get exam questions',
    description:
      'Get all questions for an exam (Questions Tab for Proctored/Practice exams)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of exam questions',
    type: [ExamQuestion],
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getQuestions(@Param('id') examId: string): Promise<ExamQuestion[]> {
    return this.examsService.getQuestions(examId);
  }

  @Get(':id/questions/category/:category')
  @ApiOperation({
    summary: 'Get exam questions by category',
    description: 'Get all questions for an exam filtered by category',
  })
  @ApiResponse({
    status: 200,
    description: 'List of exam questions by category',
    type: [ExamQuestion],
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getQuestionsByCategory(
    @Param('id') examId: string,
    @Param('category') category: string,
  ): Promise<ExamQuestion[]> {
    return this.examsService.getQuestionsByCategory(examId, category);
  }

  @Post(':id/questions')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Add question to exam',
    description:
      'Add questions (Questions Tab for Proctored/Practice, Assessment Tab for Practicum)',
  })
  @ApiResponse({
    status: 201,
    description: 'Question added successfully',
    type: ExamQuestion,
  })
  @ApiResponse({
    status: 400,
    description:
      'Bad request - difficulty level required for Proctored/Practice exams',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async addQuestion(
    @Param('id') examId: string,
    @Body() createQuestionDto: CreateQuestionDto,
  ): Promise<ExamQuestion> {
    return this.examsService.addQuestion(examId, createQuestionDto);
  }

  @Patch('questions/:questionId')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Update question',
    description:
      'Update question (Questions Tab for Proctored/Practice, Assessment Tab for Practicum)',
  })
  @ApiResponse({
    status: 200,
    description: 'Question updated successfully',
    type: ExamQuestion,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async updateQuestion(
    @Param('questionId') questionId: string,
    @Body() updateQuestionDto: Partial<CreateQuestionDto>,
  ): Promise<ExamQuestion> {
    return this.examsService.updateQuestion(questionId, updateQuestionDto);
  }

  @Delete('questions/:questionId')
  @UseGuards(JwtAuthGuard, PermissionsGuard) // Temporarily removed for testing
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE) // Temporarily removed for testing
  @ApiOperation({
    summary: 'Remove question from exam',
    description:
      'Remove question (Questions Tab for Proctored/Practice, Assessment Tab for Practicum)',
  })
  @ApiResponse({ status: 200, description: 'Question removed successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async removeQuestion(@Param('questionId') questionId: string): Promise<void> {
    return this.examsService.removeQuestion(questionId);
  }

  // Rubrics Tab - Rubric Management (Only for Practicum exams)
  @Post(':id/rubrics')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Add rubric to exam',
    description: 'Add grading rubrics (Rubrics Tab - Practicum exams only)',
  })
  @ApiResponse({
    status: 201,
    description: 'Rubric added successfully',
    type: ExamRubric,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - rubrics only allowed for Practicum exams',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async addRubric(
    @Param('id') examId: string,
    @Body() createRubricDto: CreateRubricDto,
  ): Promise<ExamRubric> {
    return this.examsService.addRubric(examId, createRubricDto);
  }

  @Patch('rubrics/:rubricId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Update rubric',
    description: 'Update grading rubric (Rubrics Tab - Practicum exams only)',
  })
  @ApiResponse({
    status: 200,
    description: 'Rubric updated successfully',
    type: ExamRubric,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - rubrics only allowed for Practicum exams',
  })
  @ApiResponse({ status: 404, description: 'Rubric not found' })
  async updateRubric(
    @Param('rubricId') rubricId: string,
    @Body() updateRubricDto: Partial<CreateRubricDto>,
  ): Promise<ExamRubric> {
    return this.examsService.updateRubric(rubricId, updateRubricDto);
  }

  @Delete('rubrics/:rubricId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Remove rubric from exam',
    description: 'Remove grading rubric (Rubrics Tab - Practicum exams only)',
  })
  @ApiResponse({ status: 200, description: 'Rubric removed successfully' })
  @ApiResponse({
    status: 400,
    description: 'Bad request - rubrics only allowed for Practicum exams',
  })
  @ApiResponse({ status: 404, description: 'Rubric not found' })
  async removeRubric(@Param('rubricId') rubricId: string): Promise<void> {
    return this.examsService.removeRubric(rubricId);
  }

  // Preview & Publish Tab - Publishing and Scheduling (Same for all exam types)
  @Post(':id/publish')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Publish or schedule exam',
    description:
      'Publish exam immediately or schedule for later (Preview & Publish Tab)',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam published successfully',
    type: Exam,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - exam has no questions or missing requirements',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async publishExam(
    @Param('id') examId: string,
    @Body() publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    return this.examsService.publishExam(examId, publishExamDto);
  }

  @Get('questions/library')
  @ApiOperation({
    summary: 'Get questions from library',
    description:
      'Get questions from the question library for exam creation. Use "all" to include all types, levels, or categories.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'questionType',
    required: false,
    type: String,
    description: 'Filter by question type. Use "all" to include all types.',
  })
  @ApiQuery({
    name: 'difficultyLevel',
    required: false,
    type: String,
    description: 'Filter by difficulty level. Use "all" to include all levels.',
  })
  @ApiQuery({
    name: 'category',
    required: false,
    type: String,
    description: 'Filter by category. Use "all" to include all categories.',
  })
  @ApiResponse({
    status: 200,
    description: 'Questions from library retrieved successfully',
  })
  async getQuestionsFromLibrary(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @Query('questionType') questionType?: string,
    @Query('difficultyLevel') difficultyLevel?: string,
    @Query('category') category?: string,
  ): Promise<any> {
    return this.examsService.getQuestionsFromLibrary({
      page: Number(page),
      limit: Number(limit),
      search,
      questionType,
      difficultyLevel,
      category,
    });
  }

  // Exam Timeslot Endpoints
  @Get('timeslots/course/:courseId')
  @ApiOperation({
    summary: 'Get exam timeslots by course with pagination',
    description:
      'Get paginated available exam timeslots for a specific course with filtering and sorting options',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam timeslots retrieved successfully',
    type: PaginatedTimeslotsResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Course not found or no exams available',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getExamTimeslotsByCourse(
    @Param('courseId') courseId: string,
    @Query() paginationDto: TimeslotPaginationDto,
  ): Promise<PaginatedTimeslotsResponseDto> {
    return this.examsService.getExamTimeslotsByCourse(courseId, paginationDto);
  }

  @Get(':examId/timeslots')
  @ApiOperation({
    summary: 'Get timeslots for a specific exam with pagination',
    description:
      'Get paginated timeslots for a specific exam with filtering and sorting options',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam timeslots retrieved successfully',
    type: PaginatedTimeslotsResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getExamTimeslots(
    @Param('examId') examId: string,
    @Query() paginationDto: TimeslotPaginationDto,
  ): Promise<PaginatedTimeslotsResponseDto> {
    return this.examsService.getExamTimeslots(examId, paginationDto);
  }

  @Post(':examId/timeslots')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Create a single timeslot for an exam',
    description:
      'Create a new timeslot for a specific exam. Only Admin/Editor can create timeslots.',
  })
  @ApiResponse({
    status: 201,
    description: 'Timeslot created successfully',
    schema: {
      type: 'object',
      properties: {
        timeslotId: { type: 'string' },
        examId: { type: 'string' },
        startTime: { type: 'string', format: 'date-time' },
        endTime: { type: 'string', format: 'date-time' },
        maxCapacity: { type: 'number' },
        currentBookings: { type: 'number' },
        status: { type: 'string' },
        createdAt: { type: 'string', format: 'date-time' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid timeslot data or overlapping times',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async createExamTimeslot(
    @Param('examId') examId: string,
    @Body() createTimeslotDto: CreateTimeslotDto,
  ): Promise<any> {
    return this.examsService.createExamTimeslot(examId, createTimeslotDto);
  }

  @Post(':examId/timeslots/bulk')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Create multiple timeslots for an exam',
    description:
      'Create multiple timeslots at once for a specific exam. Only Admin/Editor can create timeslots.',
  })
  @ApiResponse({
    status: 201,
    description: 'Timeslots created successfully',
    schema: {
      type: 'object',
      properties: {
        created: { type: 'number' },
        timeslots: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              timeslotId: { type: 'string' },
              examId: { type: 'string' },
              startTime: { type: 'string', format: 'date-time' },
              endTime: { type: 'string', format: 'date-time' },
              maxCapacity: { type: 'number' },
              status: { type: 'string' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid timeslot data or overlapping times',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async createMultipleExamTimeslots(
    @Param('examId') examId: string,
    @Body() createMultipleTimeslotsDto: CreateMultipleTimeslotsDto,
  ): Promise<any> {
    const timeslots = await this.examsService.createMultipleExamTimeslots(
      examId,
      createMultipleTimeslotsDto.timeslots,
    );

    return {
      created: timeslots.length,
      timeslots,
    };
  }

  @Post(':examId/timeslots/generate')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Generate timeslots automatically',
    description:
      'Generate multiple timeslots automatically based on date range and time parameters. Only Admin/Editor can create timeslots.',
  })
  @ApiResponse({
    status: 201,
    description: 'Timeslots generated successfully',
    schema: {
      type: 'object',
      properties: {
        generated: { type: 'number' },
        timeslots: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              timeslotId: { type: 'string' },
              examId: { type: 'string' },
              startTime: { type: 'string', format: 'date-time' },
              endTime: { type: 'string', format: 'date-time' },
              maxCapacity: { type: 'number' },
              status: { type: 'string' },
            },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid generation parameters',
  })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async generateExamTimeslots(
    @Param('examId') examId: string,
    @Body() bulkGenerationDto: BulkTimeslotGenerationDto,
  ): Promise<any> {
    const timeslots = await this.examsService.generateExamTimeslots(
      examId,
      bulkGenerationDto,
    );

    return {
      generated: timeslots.length,
      timeslots,
    };
  }

  @Patch('timeslots/:timeslotId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Update an exam timeslot',
    description:
      'Update an existing timeslot. Cannot modify if there are existing bookings. Only Admin/Editor can update timeslots.',
  })
  @ApiResponse({
    status: 200,
    description: 'Timeslot updated successfully',
    schema: {
      type: 'object',
      properties: {
        timeslotId: { type: 'string' },
        examId: { type: 'string' },
        startTime: { type: 'string', format: 'date-time' },
        endTime: { type: 'string', format: 'date-time' },
        maxCapacity: { type: 'number' },
        currentBookings: { type: 'number' },
        status: { type: 'string' },
        updatedAt: { type: 'string', format: 'date-time' },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - cannot modify timeslot with existing bookings',
  })
  @ApiResponse({ status: 404, description: 'Timeslot not found' })
  async updateExamTimeslot(
    @Param('timeslotId') timeslotId: string,
    @Body() updateData: Partial<CreateTimeslotDto>,
  ): Promise<any> {
    return this.examsService.updateExamTimeslot(timeslotId, updateData);
  }

  @Delete('timeslots/:timeslotId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_CREATE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Delete an exam timeslot',
    description:
      'Delete an existing timeslot. Cannot delete if there are existing bookings. Only Admin/Editor can delete timeslots.',
  })
  @ApiResponse({ status: 200, description: 'Timeslot deleted successfully' })
  @ApiResponse({
    status: 400,
    description: 'Bad request - cannot delete timeslot with existing bookings',
  })
  @ApiResponse({ status: 404, description: 'Timeslot not found' })
  async deleteExamTimeslot(
    @Param('timeslotId') timeslotId: string,
  ): Promise<any> {
    await this.examsService.deleteExamTimeslot(timeslotId);
    return { message: 'Timeslot deleted successfully' };
  }

  // Get Available Exams for Course
  @Get('available/:courseId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get available exams for a course',
    description:
      'Get published exams for a course that the authenticated user can take. Only includes exams from courses the user is enrolled in and excludes exams the user has already attempted.',
  })
  @ApiResponse({
    status: 200,
    description: 'Available exams retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          examId: { type: 'string' },
          title: { type: 'string' },
          description: { type: 'string' },
          examType: {
            type: 'string',
            enum: ['practicum', 'proctored', 'practice_assignment'],
          },
          examCategory: { type: 'string' },
          duration: { type: 'number' },
          examDate: { type: 'string', format: 'date-time' },
          maxAttempts: { type: 'number' },
          passingScore: { type: 'number' },
          instructions: { type: 'string' },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - user not enrolled in course',
  })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search term for exam title or description',
  })
  async getAvailableExamsForCourse(
    @Param('courseId') courseId: string,
    @Request() req: any,
    @Query('search') search?: string,
  ): Promise<Exam[]> {
    return this.examsService.getAvailableExamsForCourse(
      req.user.userId,
      courseId,
      search,
    );
  }

  // Exam Booking Endpoints
  @Post('bookings')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Book an exam timeslot',
    description:
      'Book a specific timeslot for an exam. User must be enrolled in the course.',
  })
  @ApiResponse({
    status: 201,
    description: 'Exam timeslot booked successfully',
    schema: {
      type: 'object',
      properties: {
        bookingId: { type: 'string' },
        userId: { type: 'string' },
        courseId: { type: 'string' },
        examId: { type: 'string' },
        timeslotId: { type: 'string' },
        status: { type: 'string' },
        bookingDate: { type: 'string', format: 'date-time' },
        exam: {
          type: 'object',
          properties: {
            examId: { type: 'string' },
            title: { type: 'string' },
            examType: { type: 'string' },
          },
        },
        timeslot: {
          type: 'object',
          properties: {
            timeslotId: { type: 'string' },
            startTime: { type: 'string', format: 'date-time' },
            endTime: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description:
      'Bad request - user not enrolled, timeslot full, or invalid data',
  })
  @ApiResponse({ status: 404, description: 'Exam or timeslot not found' })
  @ApiResponse({
    status: 409,
    description:
      'Conflict - user already has a booking for this timeslot or exam',
  })
  async bookExamTimeslot(
    @Body() createBookingDto: CreateBookingDto,
    @Request() req: any,
  ): Promise<any> {
    // Handle empty string or undefined timeslotId - convert to null for pre-assessments
    const timeslotId = createBookingDto.timeslotId
      ? createBookingDto.timeslotId.trim() === ''
        ? null
        : createBookingDto.timeslotId
      : null;

    return this.examsService.bookExamTimeslot(
      req.user.userId,
      createBookingDto.courseId,
      createBookingDto.examId,
      timeslotId,
      createBookingDto.bookingDetails,
    );
  }

  @Get('bookings/my')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: "Get user's exam bookings",
    description:
      'Get all exam bookings for the authenticated user with computed fields',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    type: String,
    description: 'Filter by course ID',
  })
  @ApiResponse({
    status: 200,
    description: 'User exam bookings retrieved successfully',
    type: [UserBookingResponseDto],
  })
  async getUserBookings(
    @Request() req: any,
    @Query('courseId') courseId?: string,
  ): Promise<UserBookingResponseDto[]> {
    return this.examsService.getUserExamBookings(req.user.userId, courseId);
  }

  @Get('bookings/upcoming')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get upcoming booked exams for the authenticated user',
    description:
      'Get all upcoming exams that the user has booked, with computed fields for UI display like permissions and timing information. Only shows exams where time has not passed.',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by specific course ID',
  })
  @ApiQuery({
    name: 'examTitle',
    required: false,
    description: 'Search by exam title (partial match)',
  })
  @ApiQuery({
    name: 'courseTitle',
    required: false,
    description: 'Search by course title (partial match)',
  })
  @ApiResponse({
    status: 200,
    description: 'Upcoming booked exams retrieved successfully',
    type: [UpcomingExamResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getUpcomingBookedExams(
    @Request() req: any,
    @Query('courseId') courseId?: string,
    @Query('examTitle') examTitle?: string,
    @Query('courseTitle') courseTitle?: string,
  ): Promise<UpcomingExamResponseDto[]> {
    const filters = { courseId, examTitle, courseTitle };
    return this.examsService.getUpcomingBookedExams(req.user.userId, filters);
  }

  @Get('bookings/past')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get past/completed booked exams for the authenticated user',
    description:
      'Get all past exams that the user has booked, including completed, cancelled, no_show status exams and exams where time has passed.',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by specific course ID',
  })
  @ApiQuery({
    name: 'examTitle',
    required: false,
    description: 'Search by exam title (partial match)',
  })
  @ApiQuery({
    name: 'courseTitle',
    required: false,
    description: 'Search by course title (partial match)',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description:
      'Filter by booking status (comma-separated: completed,cancelled,no_show)',
    example: 'completed,cancelled',
  })
  @ApiResponse({
    status: 200,
    description: 'Past booked exams retrieved successfully',
    type: [PastExamResponseDto],
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getPastBookedExams(
    @Request() req: any,
    @Query('courseId') courseId?: string,
    @Query('examTitle') examTitle?: string,
    @Query('courseTitle') courseTitle?: string,
    @Query('status') status?: string,
  ): Promise<PastExamResponseDto[]> {
    const filters = {
      courseId,
      examTitle,
      courseTitle,
      status: status ? (status.split(',') as any) : undefined,
    };
    return this.examsService.getPastBookedExams(req.user.userId, filters);
  }

  @Get('bookings/:bookingId/available-timeslots')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get available timeslots for rescheduling',
    description:
      'Get all available timeslots for rescheduling a specific exam booking. Only shows timeslots that are available and not in the past.',
  })
  @ApiResponse({
    status: 200,
    description: 'Available timeslots retrieved successfully',
  })
  @ApiResponse({
    status: 400,
    description: 'Cannot reschedule within 24 hours of exam',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async getAvailableTimeslotsForReschedule(
    @Param('bookingId') bookingId: string,
    @Request() req: any,
  ): Promise<any> {
    return this.examsService.getAvailableTimeslotsForReschedule(
      req.user.userId,
      bookingId,
    );
  }

  @Patch('bookings/:bookingId/reschedule')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Reschedule an exam booking',
    description:
      'Reschedule an existing exam booking to a different timeslot. No time restrictions - can reschedule anytime.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        newTimeslotId: {
          type: 'string',
          description: 'ID of the new timeslot to reschedule to',
          example: 'uuid-of-new-timeslot',
        },
      },
      required: ['newTimeslotId'],
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Booking rescheduled successfully',
    type: ExamBooking,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid timeslot or booking not found',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Booking or timeslot not found' })
  @ApiResponse({
    status: 409,
    description: 'Timeslot conflict or fully booked',
  })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async rescheduleExamBooking(
    @Param('bookingId') bookingId: string,
    @Body() rescheduleDto: { newTimeslotId: string },
    @Request() req: any,
  ): Promise<ExamBooking> {
    return this.examsService.rescheduleExamBooking(
      req.user.userId,
      bookingId,
      rescheduleDto.newTimeslotId,
    );
  }

  @Delete('bookings/:bookingId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Cancel an exam booking',
    description:
      'Cancel a booked exam timeslot. Can only cancel bookings more than 24 hours before the exam.',
  })
  @ApiResponse({ status: 200, description: 'Booking cancelled successfully' })
  @ApiResponse({
    status: 400,
    description:
      'Bad request - cannot cancel booking (too close to exam time or already cancelled)',
  })
  @ApiResponse({ status: 404, description: 'Booking not found' })
  async cancelBooking(
    @Param('bookingId') bookingId: string,
    @Request() req: any,
  ): Promise<any> {
    return this.examsService.cancelExamBooking(req.user.userId, bookingId);
  }

  // EXAM ATTEMPT FLOW ENDPOINTS

  @Post('attempt/start')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Start an exam attempt',
    description:
      'Start taking an exam by creating a new exam instance. User must have a valid booking for the exam.',
  })
  @ApiResponse({
    status: 201,
    description: 'Exam started successfully',
    type: ExamSessionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description:
      'Bad request - invalid booking, exam not available, or attempt limits exceeded',
  })
  @ApiResponse({ status: 404, description: 'Exam or booking not found' })
  async startExam(
    @Body() startExamDto: StartExamDto,
    @Request() req: any,
  ): Promise<ExamSessionResponseDto> {
    return this.examsService.startExam(req.user.userId, startExamDto);
  }

  @Get('attempt/:instanceId/session')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get current exam session state',
    description:
      'Get current question, progress, and session information for an active exam attempt.',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam session retrieved successfully',
    type: ExamSessionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - exam already submitted or expired',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  async getExamSession(
    @Param('instanceId') instanceId: string,
    @Request() req: any,
  ): Promise<ExamSessionResponseDto> {
    return this.examsService.getExamSession(instanceId, req.user.userId);
  }

  @Post('attempt/:instanceId/answer')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Submit answer for current question',
    description:
      "Submit user's answer for a specific question in the exam attempt.",
  })
  @ApiResponse({
    status: 200,
    description: 'Answer submitted successfully',
    type: ExamSessionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - exam already submitted or expired',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  async submitAnswer(
    @Param('instanceId') instanceId: string,
    @Body() submitAnswerDto: SubmitAnswerDto,
    @Request() req: any,
  ): Promise<ExamSessionResponseDto> {
    return this.examsService.submitAnswer(
      instanceId,
      req.user.userId,
      submitAnswerDto,
    );
  }

  @Post('attempt/:instanceId/navigate')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Navigate between exam questions',
    description:
      'Navigate to previous, next, or specific question in the exam attempt.',
  })
  @ApiResponse({
    status: 200,
    description: 'Navigation successful',
    type: ExamSessionResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid navigation or exam already submitted',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  async navigateExam(
    @Param('instanceId') instanceId: string,
    @Body() navigateDto: NavigateExamDto,
    @Request() req: any,
  ): Promise<ExamSessionResponseDto> {
    return this.examsService.navigateExam(
      instanceId,
      req.user.userId,
      navigateDto,
    );
  }

  @Post('attempt/:instanceId/submit')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Submit final exam',
    description:
      'Submit the completed exam for grading. This action is irreversible.',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam submitted and graded successfully',
    type: ExamResultResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - exam already submitted or not confirmed',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  async submitExam(
    @Param('instanceId') instanceId: string,
    @Body() submitExamDto: SubmitExamDto,
    @Request() req: any,
  ): Promise<ExamResultResponseDto> {
    return this.examsService.submitExam(
      instanceId,
      req.user.userId,
      submitExamDto,
    );
  }

  @Get('attempt/:instanceId/results')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get exam results',
    description: 'Get results for a completed and graded exam attempt.',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam results retrieved successfully',
    type: ExamResultResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - exam not yet graded',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  async getExamResults(
    @Param('instanceId') instanceId: string,
    @Request() req: any,
  ): Promise<ExamResultResponseDto> {
    return this.examsService.getExamResults(instanceId, req.user.userId);
  }

  @Get('attempt/:instanceId/review')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get detailed exam review',
    description:
      'Get detailed review of a completed exam with questions, answers, explanations, and grading information.',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam review retrieved successfully',
    type: ExamReviewResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - exam not yet graded or review not available',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - not authorized to view this exam',
  })
  async getExamReview(
    @Param('instanceId') instanceId: string,
    @Request() req: any,
  ): Promise<ExamReviewResponseDto> {
    return this.examsService.getExamReview(instanceId, req.user.userId);
  }

  @Post('attempt/:instanceId/regrade')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Regrade exam instance',
    description:
      'Regrade a specific exam instance with corrected grading logic. Admin/Instructor only.',
  })
  @ApiResponse({
    status: 200,
    description: 'Exam instance regraded successfully',
    type: ExamResultResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid instance or status',
  })
  @ApiResponse({ status: 404, description: 'Exam instance not found' })
  async regradeExamInstance(
    @Param('instanceId') instanceId: string,
  ): Promise<ExamResultResponseDto> {
    return this.examsService.regradeExamInstance(instanceId);
  }

  @Post('regrade-affected')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_GRADE, EXAM_PERMISSIONS.EXAM_UPDATE)
  @ApiOperation({
    summary: 'Regrade affected exam instances',
    description:
      'Regrade all exam instances that may have been affected by grading bugs. Admin only.',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        examId: {
          type: 'string',
          description:
            'Optional: Specific exam ID to regrade. If not provided, all affected instances will be regraded.',
          example: 'uuid',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Bulk regrade completed',
    schema: {
      type: 'object',
      properties: {
        regraded: { type: 'number' },
        results: { type: 'array' },
      },
    },
  })
  async regradeAffectedInstances(
    @Body() body: { examId?: string },
  ): Promise<{ regraded: number; results: any[] }> {
    return this.examsService.regradeAffectedInstances(body.examId);
  }

  // Bulk Exam Assignment Endpoints
  @Post('bulk-assign')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Assign multiple exams to multiple students',
    description:
      'Bulk assign multiple exams to multiple students. Admin/Editor only.',
  })
  @ApiResponse({
    status: 201,
    description: 'Exams assigned successfully',
    type: BulkAssignmentResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid data or validation errors',
  })
  @ApiResponse({
    status: 404,
    description: 'Students or exams not found',
  })
  async bulkAssignExams(
    @Body() bulkAssignDto: BulkAssignExamsDto,
  ): Promise<BulkAssignmentResponseDto> {
    return this.examsService.bulkAssignExams(bulkAssignDto);
  }

  @Post('assign-students')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Assign multiple students to a single exam',
    description:
      'Assign multiple students to a specific exam. Admin/Editor only.',
  })
  @ApiResponse({
    status: 201,
    description: 'Students assigned to exam successfully',
    type: BulkAssignmentResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid data or validation errors',
  })
  @ApiResponse({
    status: 404,
    description: 'Exam or students not found',
  })
  async assignStudentsToExam(
    @Body() assignDto: AssignStudentsToExamDto,
  ): Promise<BulkAssignmentResponseDto> {
    return this.examsService.assignStudentsToExam(assignDto);
  }

  @Post('assign-exams-to-student')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Assign multiple exams to a single student',
    description:
      'Assign multiple exams to a specific student. Admin/Editor only.',
  })
  @ApiResponse({
    status: 201,
    description: 'Exams assigned to student successfully',
    type: BulkAssignmentResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid data or validation errors',
  })
  @ApiResponse({
    status: 404,
    description: 'Student or exams not found',
  })
  async assignExamsToStudent(
    @Body() assignDto: AssignExamsToStudentDto,
  ): Promise<BulkAssignmentResponseDto> {
    return this.examsService.assignExamsToStudent(assignDto);
  }

  @Post('eligible-students')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_UPDATE, EXAM_PERMISSIONS.EXAM_DELETE)
  @ApiOperation({
    summary: 'Get eligible students for selected exams',
    description:
      'Get students who are enrolled in courses containing the selected exams. Admin/Editor only.',
  })
  @ApiResponse({
    status: 200,
    description: 'Eligible students retrieved successfully',
    type: EligibleStudentsResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request - invalid exam IDs or validation errors',
  })
  @ApiResponse({
    status: 404,
    description: 'Exams not found',
  })
  async getEligibleStudents(
    @Body() requestDto: EligibleStudentsRequestDto,
  ): Promise<EligibleStudentsResponseDto> {
    return this.examsService.getEligibleStudents(
      requestDto.examIds,
      requestDto.search,
      requestDto.page,
      requestDto.limit,
    );
  }

  @Get('courses/:courseId/pre-assessment/status')
  @ApiOperation({
    summary: 'Get pre-assessment status for a course',
    description:
      'Check if a course has a pre-assessment and if the current user has completed it',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Pre-assessment status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        hasPreAssessment: { type: 'boolean' },
        isCompleted: { type: 'boolean' },
        examId: { type: 'string', nullable: true },
      },
    },
  })
  async getPreAssessmentStatus(
    @Param('courseId') courseId: string,
    @Request() req: any,
  ): Promise<{
    hasPreAssessment: boolean;
    isCompleted: boolean;
    examId?: string;
  }> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException('User not authenticated');
    }

    const preAssessment =
      await this.examsService.getPreAssessmentForCourse(courseId);

    if (!preAssessment) {
      return {
        hasPreAssessment: false,
        isCompleted: true, // No pre-assessment means "completed"
      };
    }

    const isCompleted = await this.examsService.hasCompletedPreAssessment(
      userId,
      courseId,
    );

    return {
      hasPreAssessment: true,
      isCompleted,
      examId: preAssessment.examId,
    };
  }

  @Get('courses/:courseId/post-assessment/status')
  @ApiOperation({
    summary: 'Get post-assessment status for a course',
    description:
      'Check if a course has a post-assessment and if the current user has completed it',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: 200,
    description: 'Post-assessment status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        hasPostAssessment: { type: 'boolean' },
        isCompleted: { type: 'boolean' },
        examId: { type: 'string', nullable: true },
      },
    },
  })
  async getPostAssessmentStatus(
    @Param('courseId') courseId: string,
    @Request() req: any,
  ): Promise<{
    hasPostAssessment: boolean;
    isCompleted: boolean;
    examId?: string;
  }> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new BadRequestException('User not authenticated');
    }

    const postAssessment =
      await this.examsService.getPostAssessmentForCourse(courseId);

    if (!postAssessment) {
      return {
        hasPostAssessment: false,
        isCompleted: true, // No post-assessment means "completed"
      };
    }

    const isCompleted = await this.examsService.hasCompletedPostAssessment(
      userId,
      courseId,
    );

    return {
      hasPostAssessment: true,
      isCompleted,
      examId: postAssessment.examId,
    };
  }

  // ===== Exam Attempt Management Endpoints =====

  @Post(':examId/attempts')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Start a new exam attempt',
    description:
      'Creates a new exam attempt for the authenticated user. Enforces attempt limits server-side. Returns 409 if max attempts reached.',
  })
  @ApiParam({
    name: 'examId',
    description: 'The ID of the exam to start an attempt for',
    type: String,
  })
  @ApiBody({
    type: StartExamAttemptDto,
    description: 'Optional booking ID for proctored exams with timeslots',
    required: false,
  })
  @ApiResponse({
    status: 201,
    description: 'Attempt started successfully',
    type: StartExamAttemptResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Exam not published or booking validation failed',
  })
  @ApiResponse({
    status: 404,
    description: 'Exam not found',
  })
  @ApiResponse({
    status: 409,
    description: 'Maximum attempts reached',
  })
  async startExamAttempt(
    @Param('examId') examId: string,
    @Request() req: any,
    @Body() startExamAttemptDto: StartExamAttemptDto = {},
  ): Promise<{ data: StartExamAttemptResponseDto }> {
    const userId = req.user.userId;
    const attemptData = await this.examsService.startExamAttempt(
      examId,
      userId,
      startExamAttemptDto,
    );

    return { data: attemptData };
  }

  @Get(':examId/attempts/me')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW, EXAM_PERMISSIONS.EXAM_TAKE)
  @ApiOperation({
    summary: 'Get exam attempts summary',
    description:
      'Returns the number of attempts made, max attempts allowed, and remaining attempts for the authenticated user on a specific exam.',
  })
  @ApiParam({
    name: 'examId',
    description: 'The ID of the exam',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Attempts summary retrieved successfully',
    type: ExamAttemptsSummaryDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Exam not found',
  })
  async getExamAttemptsSummary(
    @Param('examId') examId: string,
    @Request() req: any,
  ): Promise<{ data: ExamAttemptsSummaryDto }> {
    const userId = req.user.userId;
    const summary = await this.examsService.getAttemptsSummary(examId, userId);

    return { data: summary };
  }

  @Get(':examId/attempts/me/list')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EXAM_PERMISSIONS.EXAM_VIEW,
    EXAM_PERMISSIONS.EXAM_TAKE,
    EXAM_PERMISSIONS.EXAM_GRADE,
  )
  @ApiOperation({
    summary: 'Get all user attempts for an exam',
    description:
      'Returns detailed list of all attempts made by the authenticated user on a specific exam.',
  })
  @ApiParam({
    name: 'examId',
    description: 'The ID of the exam',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'User attempts retrieved successfully',
  })
  async getUserExamAttempts(
    @Param('examId') examId: string,
    @Request() req: any,
  ): Promise<{ data: any[] }> {
    const userId = req.user.userId;
    const attempts = await this.examsService.getUserExamAttempts(
      examId,
      userId,
    );

    return { data: attempts };
  }

  @Get('submissions/practicum/:instanceId')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_VIEW)
  @ApiOperation({
    summary: 'Get practicum submission details',
    description:
      'Retrieve detailed information about a practicum exam submission including questions, marks, rubrics, and learner answers.',
  })
  @ApiParam({
    name: 'instanceId',
    description: 'Exam instance ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Submission details retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Submission not found' })
  @ApiResponse({ status: 400, description: 'Not a practicum exam' })
  async getPracticumSubmissionDetail(
    @Param('instanceId') instanceId: string,
    @Request() req: any,
  ): Promise<PracticumSubmissionDetailResponseDto> {
    return this.assessmentTrackingService.getPracticumSubmissionDetail(
      instanceId,
      req.user,
    );
  }

  @Patch('submissions/:instanceId/grade')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(EXAM_PERMISSIONS.EXAM_GRADE)
  @ApiOperation({
    summary: 'Grade a submission manually',
    description:
      'Enter marks for each question and provide feedback. System will automatically calculate total score, percentage, and pass/fail status.',
  })
  @ApiParam({
    name: 'instanceId',
    description: 'Exam instance ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Submission graded successfully',
  })
  @ApiResponse({ status: 404, description: 'Submission not found' })
  @ApiResponse({ status: 400, description: 'Invalid grading data' })
  @ApiResponse({ status: 403, description: 'Permission denied' })
  async gradeSubmission(
    @Param('instanceId') instanceId: string,
    @Body() gradeDto: GradeSubmissionDto,
    @Request() req: any,
  ): Promise<GradeSubmissionResponseDto> {
    return this.assessmentTrackingService.gradeSubmission(
      instanceId,
      gradeDto,
      req.user,
    );
  }
}
