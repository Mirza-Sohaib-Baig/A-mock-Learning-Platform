import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  UseGuards,
  Req,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBody,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { LearnerDashboardService } from '../services/learner-dashboard.service';
import {
  LearnerDashboardResponseDto,
  ResumeCourseDtoResponse,
  OverviewStatsDto,
  ActivityHoursResponseDto,
  EnrolledCourseDto,
  AssignmentDto,
} from '../dto/learner-dashboard-response.dto';
import { LearnerDashboardMetricsDto } from '../dto/learner-dashboard-metrics.dto';
import {
  ActivityHoursFilterDto,
  AssignmentsFilterDto,
  TrackCourseTimeDto,
} from '../dto/learner-dashboard-filter.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { DASHBOARD_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { Request as ExpressRequest } from 'express';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('Learner Dashboard')
@Controller('learner/dashboard')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_LEARNER_VIEW)
@ApiBearerAuth()
export class LearnerDashboardController {
  constructor(
    private readonly learnerDashboardService: LearnerDashboardService,
  ) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get complete learner dashboard data',
    description:
      'Retrieve all dashboard data including resume course, overview stats, activity hours, enrolled courses, and assignments for the authenticated learner.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard data retrieved successfully',
    type: LearnerDashboardResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'User not found',
  })
  async getDashboard(
    @Req() req: AuthenticatedRequest,
  ): Promise<LearnerDashboardResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getDashboardData(userId);
  }

  @Get('metrics')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get learner dashboard metrics (top cards)',
    description:
      'Returns learner-specific dashboard metrics: ongoing enrolled courses, active enrolled courses, certificates earned, completed courses, recent activity hours (last 7 days), recent activity trend (daily buckets for bar chart), and time spent (all-time + daily/weekly/monthly breakdowns).',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Learner dashboard metrics retrieved successfully',
    type: LearnerDashboardMetricsDto,
  })
  async getMetrics(
    @Req() req: AuthenticatedRequest,
  ): Promise<LearnerDashboardMetricsDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getLearnerDashboardMetrics(userId);
  }

  @Get('resume-course')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get current course being studied',
    description:
      'Retrieve the course that the learner is currently studying (most recently accessed enrolled course).',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resume course data retrieved successfully',
    type: ResumeCourseDtoResponse,
  })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'No current course found',
  })
  async getResumeCourse(
    @Req() req: AuthenticatedRequest,
  ): Promise<ResumeCourseDtoResponse | undefined> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getResumeCourse(userId);
  }

  @Get('overview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get overview statistics',
    description:
      'Retrieve overview statistics including ongoing courses, certificates earned, completed courses, and total learning hours.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Overview statistics retrieved successfully',
    type: OverviewStatsDto,
  })
  async getOverview(
    @Req() req: AuthenticatedRequest,
  ): Promise<OverviewStatsDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getOverviewStats(userId);
  }

  @Get('activity-hours')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get learner activity hours',
    description:
      'Retrieve learner activity hours data with filtering options for month, year, or custom date range.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Activity hours data retrieved successfully',
    type: ActivityHoursResponseDto,
  })
  @ApiQuery({
    name: 'filterBy',
    required: false,
    description: 'Filter by time period',
    enum: ['month', 'year', 'custom'],
    example: 'month',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date for custom filter (YYYY-MM-DD)',
    example: '2024-01-01',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date for custom filter (YYYY-MM-DD)',
    example: '2024-01-31',
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: 'Month (1-12) for month filter',
    example: 1,
  })
  @ApiQuery({
    name: 'year',
    required: false,
    description: 'Year for month/year filter',
    example: 2024,
  })
  async getActivityHours(
    @Query() filterDto: ActivityHoursFilterDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ActivityHoursResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getActivityHours(userId, filterDto);
  }

  @Get('enrolled-courses')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get enrolled courses',
    description: 'Retrieve list of courses the learner is enrolled in.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrolled courses retrieved successfully',
    type: [EnrolledCourseDto],
  })
  async getEnrolledCourses(
    @Req() req: AuthenticatedRequest,
  ): Promise<EnrolledCourseDto[]> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getEnrolledCourses(userId);
  }

  @Get('assignments')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get learner assignments',
    description:
      'Retrieve list of assignments with filtering options for pending, completed, or all assignments.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assignments retrieved successfully',
    type: [AssignmentDto],
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by assignment status',
    enum: ['pending', 'completed', 'all'],
    example: 'all',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Sort by field',
    enum: ['dueDate', 'title', 'courseName'],
    example: 'dueDate',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
    example: 'ASC',
  })
  async getAssignments(
    @Query() filterDto: AssignmentsFilterDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<AssignmentDto[]> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }
    return this.learnerDashboardService.getAssignments(userId, filterDto);
  }

  @Post('track-time')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Track course time spent',
    description:
      'Track time spent on course content for activity hours calculation. This endpoint is called by the frontend every 30 seconds to record learning time.',
  })
  @ApiBody({
    type: TrackCourseTimeDto,
    description: 'Course time tracking data',
    examples: {
      interval: {
        summary: '30-second interval tracking',
        value: {
          courseId: '550e8400-e29b-41d4-a716-446655440000',
          timeSpent: 30,
          timestamp: '2024-01-15T10:30:00Z',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Time tracked successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            courseId: { type: 'string' },
            timeSpent: { type: 'number' },
            totalTimeSpent: { type: 'number' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  async trackCourseTime(
    @Body() dto: TrackCourseTimeDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User ID not found in request');
    }

    const result = await this.learnerDashboardService.trackCourseTime(
      userId,
      dto,
    );

    return {
      success: true,
      message: 'Time tracked successfully',
      data: result,
    };
  }
}
