import {
  Controller,
  Get,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ScormReportingService } from '../services/scorm-reporting.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { DASHBOARD_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { Request as ExpressRequest } from 'express';
import { Req } from '@nestjs/common';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    roles?: string[];
    [key: string]: any;
  };
}

@ApiTags('SCORM Progress Reporting')
@Controller('scorm-reporting')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ScormReportingController {
  constructor(private readonly scormReportingService: ScormReportingService) {}

  @Get('courses/:courseId/analytics')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course analytics',
    description:
      'Get comprehensive analytics for a course including progress statistics and learner performance.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course analytics retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Insufficient permissions',
  })
  async getCourseAnalytics(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getCourseAnalytics(
      courseId,
      userId,
    );
  }

  @Get('courses/:courseId/learners')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get learner progress for course',
    description:
      'Get detailed progress information for all learners enrolled in a course.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'completionStatus',
    required: false,
    description: 'Filter by completion status',
    enum: ['not_attempted', 'incomplete', 'completed', 'unknown'],
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Sort by field',
    enum: ['progress', 'lastAccessed', 'enrollmentDate', 'completionDate'],
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    description: 'Sort order',
    enum: ['ASC', 'DESC'],
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Learner progress retrieved successfully',
  })
  async getCourseLearnerProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
    @Query('completionStatus') completionStatus?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'ASC' | 'DESC',
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getCourseLearnerProgress(
      courseId,
      userId,
      { completionStatus, sortBy, sortOrder },
    );
  }

  @Get('courses/:courseId/lessons/:lessonSlug/analytics')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get lesson analytics',
    description:
      'Get detailed analytics for a specific lesson including completion rates and time spent.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({
    name: 'lessonSlug',
    description: 'Lesson slug',
    example: 'lesson-1-js-overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson analytics retrieved successfully',
  })
  async getLessonAnalytics(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('lessonSlug') lessonSlug: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getLessonAnalytics(
      courseId,
      lessonSlug,
      userId,
    );
  }

  @Get('learners/:learnerId/progress')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get individual learner progress',
    description:
      'Get comprehensive progress report for a specific learner across all courses.',
  })
  @ApiParam({
    name: 'learnerId',
    description: 'Learner user ID',
    example: '550e8400-e29b-41d4-a716-446655440002',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by specific course',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Learner progress retrieved successfully',
  })
  async getLearnerProgress(
    @Param('learnerId', ParseUUIDPipe) learnerId: string,
    @Req() req: AuthenticatedRequest,
    @Query('courseId') courseId?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getLearnerProgress(
      learnerId,
      userId,
      courseId,
    );
  }

  @Get('dashboard/instructor')
  @UseGuards(PermissionsGuard)
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get instructor dashboard data',
    description:
      'Get dashboard data for instructor including course statistics and learner activity.',
  })
  @ApiQuery({
    name: 'timeframe',
    required: false,
    description: 'Time frame for analytics',
    enum: ['week', 'month', 'quarter', 'year'],
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructor dashboard data retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Insufficient permissions - dashboard.instructor.view permission required',
  })
  async getInstructorDashboard(
    @Req() req: AuthenticatedRequest,
    @Query('timeframe') timeframe?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getInstructorDashboard(
      userId,
      timeframe,
    );
  }

  @Get('export/course/:courseId/progress')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Export course progress data',
    description: 'Export detailed progress data for a course in CSV format.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'format',
    required: false,
    description: 'Export format',
    enum: ['csv', 'json'],
    default: 'csv',
  })
  @ApiQuery({
    name: 'includeDetails',
    required: false,
    description: 'Include detailed lesson progress',
    type: 'boolean',
    default: false,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Progress data exported successfully',
  })
  async exportCourseProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
    @Query('format') format?: string,
    @Query('includeDetails') includeDetails?: boolean,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.exportCourseProgress(
      courseId,
      userId,
      { format: format || 'csv', includeDetails: includeDetails || false },
    );
  }

  @Get('system/health')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get system health metrics',
    description: 'Get system-wide health metrics for SCORM progress tracking.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'System health metrics retrieved successfully',
  })
  async getSystemHealth(@Req() req: AuthenticatedRequest) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getSystemHealthMetrics();
  }

  @Get('debug/sessions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Debug SCORM sessions',
    description:
      'Get debug information about SCORM sessions for troubleshooting.',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    description: 'Filter by user ID',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Limit number of results',
    type: 'number',
    default: 50,
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Debug data retrieved successfully',
  })
  async debugSessions(
    @Req() req: AuthenticatedRequest,
    @Query('userId') filterUserId?: string,
    @Query('courseId') courseId?: string,
    @Query('limit') limit?: number,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormReportingService.getDebugSessions({
      userId: filterUserId,
      courseId,
      limit: limit || 50,
    });
  }

  @Get('debug/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test SCORM reporting endpoint',
    description: 'Simple test endpoint to verify the reporting API is working.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API is working correctly',
  })
  async testEndpoint() {
    return {
      message: 'SCORM Progress Reporting API is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
      features: [
        'Course analytics',
        'Learner progress reports',
        'Lesson analytics',
        'Instructor dashboards',
        'Data export capabilities',
        'System health monitoring',
      ],
    };
  }
}
