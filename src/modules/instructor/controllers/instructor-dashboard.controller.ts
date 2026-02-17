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
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import {
  DASHBOARD_PERMISSIONS,
  MY_LEARNER_PERMISSIONS,
} from '../../../common/constants/permissions.constants';
import { InstructorDashboardService } from '../services/instructor-dashboard.service';
import {
  InstructorDashboardResponseDto,
  InstructorLearnersQueryDto,
  InstructorLearnersResponseDto,
  InstructorMyLearnerQueryDto,
  InstructorMyLearnerResponseDto,
} from '../dto/instructor-dashboard.dto';

@ApiTags('Instructor')
@Controller('instructor')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class InstructorDashboardController {
  constructor(
    private readonly instructorDashboardService: InstructorDashboardService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get instructor dashboard data',
    description:
      'Retrieve comprehensive dashboard statistics for instructors including total students taught, assigned courses, and assigned events. Data is automatically filtered by the instructor ID and organization ID from the authentication token.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard data retrieved successfully',
    type: InstructorDashboardResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Insufficient permissions - dashboard.instructor.view permission required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getDashboard(
    @Request() req,
  ): Promise<InstructorDashboardResponseDto> {
    const user = req.user;
    return this.instructorDashboardService.getDashboardData(user);
  }

  @Get('learners')
  @RequirePermissions(
    DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
    DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW,
  )
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all learners for instructor/coach',
    description:
      'Returns all learners enrolled in courses where the current user is instructor or coach. Includes name, email, enrolled courses, last active, and status (active/inactive).',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['active', 'inactive', 'all'],
    description: 'Filter by learner account status (default: all)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Learners list',
    type: InstructorLearnersResponseDto,
  })
  async getLearners(
    @Request() req,
    @Query() query: InstructorLearnersQueryDto,
  ): Promise<InstructorLearnersResponseDto> {
    const status = query.status ?? 'all';
    return this.instructorDashboardService.getLearners(req.user, status);
  }

  @Get('my-learner')
  @RequirePermissions(MY_LEARNER_PERMISSIONS.MY_LEARNER_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get My Learner (single learner KPIs)',
    description:
      'Returns attendance rate, assessment scores, and activity (active hours) for a specific learner. Data is scoped to the learner\'s active organization and can be filtered by course and date range (e.g. Last 7 days, Current Month).',
  })
  @ApiQuery({
    name: 'userId',
    required: true,
    description: 'Learner user ID',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'dateRange',
    required: false,
    enum: ['all', 'last7Days', 'currentMonth', 'custom'],
    description: 'Date range preset (all = no date filter, all time)',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Start date (when dateRange=custom)',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'End date (when dateRange=custom)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'My Learner data',
    type: InstructorMyLearnerResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid query (e.g. missing userId or custom range without dates)',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Learner not in your courses or no permission',
  })
  async getMyLearner(
    @Request() req,
    @Query() query: InstructorMyLearnerQueryDto,
  ): Promise<InstructorMyLearnerResponseDto> {
    return this.instructorDashboardService.getMyLearnerDashboard(req.user, {
      userId: query.userId,
      courseId: query.courseId,
      dateRange: query.dateRange,
      startDate: query.startDate,
      endDate: query.endDate,
    });
  }
}

