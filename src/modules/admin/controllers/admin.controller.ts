import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { SuperadminGuard } from '../../../common/guards/superadmin.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { Superadmin } from '../../../common/decorators/superadmin.decorator';
import {
  USER_PERMISSIONS,
  SYSTEM_PERMISSIONS,
  DASHBOARD_PERMISSIONS,
} from '../../../common/constants/permissions.constants';
import { AdminService } from '../services/admin.service';
import {
  AdminAnalyticsQueryDto,
  AdminDashboardV2ResponseDto,
  CoursePopularityFilterDto,
} from '../dto/admin-dashboard.dto';
import {
  AdminDashboardV3ResponseDto,
  AdminDashboardV3QueryDto,
  OrganizationListItemDto,
} from '../dto/admin-dashboard-v3.dto';

@ApiTags('Admin')
@Controller('admin')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get admin dashboard data',
    description:
      'Retrieve comprehensive statistics and data for the admin dashboard including key metrics, recent courses, popular courses, and top completed course.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard data retrieved successfully',
    type: AdminDashboardV2ResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Insufficient permissions - dashboard.admin.view permission required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getDashboard(@Request() req): Promise<AdminDashboardV2ResponseDto> {
    const user = req.user;
    return this.adminService.getDashboardDataV2(user);
  }

  @Get('analytics/users')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get detailed user analytics',
    description:
      'Retrieve detailed user analytics including growth trends, engagement metrics, and retention rates.',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date for analytics (ISO 8601 format)',
    example: '2024-01-01T00:00:00Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date for analytics (ISO 8601 format)',
    example: '2024-12-31T23:59:59Z',
  })
  @ApiQuery({
    name: 'days',
    required: false,
    description: 'Number of days for trend analysis',
    example: 30,
  })
  @ApiQuery({
    name: 'groupBy',
    required: false,
    description: 'Group by period',
    enum: ['day', 'week', 'month'],
    example: 'day',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User analytics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        userGrowthTrend: { type: 'array' },
        engagementMetrics: { type: 'object' },
        retentionRates: { type: 'object' },
      },
    },
  })
  async getUserAnalytics(@Query() query: AdminAnalyticsQueryDto) {
    return this.adminService.getUserAnalytics(query);
  }

  @Get('analytics/courses')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get detailed course analytics',
    description:
      'Retrieve detailed course analytics including enrollment trends, completion rates, and popular courses.',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date for analytics (ISO 8601 format)',
    example: '2024-01-01T00:00:00Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date for analytics (ISO 8601 format)',
    example: '2024-12-31T23:59:59Z',
  })
  @ApiQuery({
    name: 'days',
    required: false,
    description: 'Number of days for trend analysis',
    example: 30,
  })
  @ApiQuery({
    name: 'groupBy',
    required: false,
    description: 'Group by period',
    enum: ['day', 'week', 'month'],
    example: 'day',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course analytics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        enrollmentTrends: { type: 'array' },
        completionRates: { type: 'object' },
        popularCourses: { type: 'array' },
      },
    },
  })
  async getCourseAnalytics(@Query() query: AdminAnalyticsQueryDto) {
    return this.adminService.getCourseAnalytics(query);
  }

  @Get('analytics/exams')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get detailed exam analytics',
    description:
      'Retrieve detailed exam analytics including performance trends, question analysis, and difficulty metrics.',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date for analytics (ISO 8601 format)',
    example: '2024-01-01T00:00:00Z',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date for analytics (ISO 8601 format)',
    example: '2024-12-31T23:59:59Z',
  })
  @ApiQuery({
    name: 'days',
    required: false,
    description: 'Number of days for trend analysis',
    example: 30,
  })
  @ApiQuery({
    name: 'groupBy',
    required: false,
    description: 'Group by period',
    enum: ['day', 'week', 'month'],
    example: 'day',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Exam analytics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        performanceTrends: { type: 'array' },
        questionAnalysis: { type: 'object' },
        difficultyMetrics: { type: 'object' },
      },
    },
  })
  async getExamAnalytics(@Query() query: AdminAnalyticsQueryDto) {
    return this.adminService.getExamAnalytics(query);
  }

  @Get('stats/users')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user statistics only',
    description:
      'Retrieve only user statistics for quick access without full dashboard data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User statistics retrieved successfully',
  })
  async getUserStats() {
    return this.adminService.getUserStats();
  }

  @Get('stats/courses')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course statistics only',
    description:
      'Retrieve only course statistics for quick access without full dashboard data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course statistics retrieved successfully',
  })
  async getCourseStats() {
    return this.adminService.getCourseStats();
  }

  @Get('stats/exams')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get exam statistics only',
    description:
      'Retrieve only exam statistics for quick access without full dashboard data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Exam statistics retrieved successfully',
  })
  async getExamStats() {
    return this.adminService.getExamStats();
  }

  @Get('stats/resources')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get resource statistics only',
    description:
      'Retrieve only resource statistics for quick access without full dashboard data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource statistics retrieved successfully',
  })
  async getResourceStats() {
    return this.adminService.getResourceStats();
  }

  @Get('activity/recent')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get recent activity only',
    description:
      'Retrieve only recent activity data for quick access without full dashboard data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Recent activity retrieved successfully',
  })
  async getRecentActivity() {
    return this.adminService.getRecentActivity();
  }

  @Get('dashboard/course-popularity')
  @RequirePermissions(USER_PERMISSIONS.ACCOUNT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get course popularity data with filtering' })
  @ApiResponse({
    status: 200,
    description: 'Course popularity data retrieved successfully',
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: 'Filter by month (YYYY-MM)',
  })
  @ApiQuery({
    name: 'year',
    required: false,
    description: 'Filter by year (YYYY)',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Custom start date (YYYY-MM-DD)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'Custom end date (YYYY-MM-DD)',
  })
  async getCoursePopularity(
    @Query() filter: CoursePopularityFilterDto,
    @Request() req,
  ) {
    const user = req.user;
    return this.adminService.getCoursePopularity(filter, user);
  }

  @Get('dashboard/v3')
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get admin dashboard V3 data',
    description:
      'Retrieve comprehensive dashboard statistics for admin including total learners, courses, enrolled courses, instructors, coaches, and case management. By default returns data for admin user organization. Can be filtered by organizationId.',
  })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID (optional). If not provided, uses admin user organization.',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard data retrieved successfully',
    type: AdminDashboardV3ResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Insufficient permissions - dashboard.admin.view permission required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getDashboardV3(
    @Query() query: AdminDashboardV3QueryDto,
    @Request() req,
  ): Promise<AdminDashboardV3ResponseDto> {
    const user = req.user;
    return this.adminService.getDashboardDataV3(user, query);
  }

  @Get('organizations')
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get organizations list for dropdown',
    description:
      'Retrieve a list of organizations that the admin user has access to, for use in dropdowns.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organizations list retrieved successfully',
    type: [OrganizationListItemDto],
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Insufficient permissions - dashboard.admin.view permission required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getOrganizationsList(@Request() req): Promise<OrganizationListItemDto[]> {
    const user = req.user;
    return this.adminService.getOrganizationsListForAdmin(user);
  }
}
