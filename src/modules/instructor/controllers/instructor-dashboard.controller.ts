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
import { DASHBOARD_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { InstructorDashboardService } from '../services/instructor-dashboard.service';
import {
  InstructorDashboardResponseDto,
  InstructorLearnersQueryDto,
  InstructorLearnersResponseDto,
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
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW)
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
}

