import {
  Controller,
  Get,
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
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { DASHBOARD_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { CoachDashboardService } from '../services/coach-dashboard.service';
import { CoachDashboardResponseDto } from '../dto/coach-dashboard.dto';

@ApiTags('Coach')
@Controller('coach')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class CoachDashboardController {
  constructor(
    private readonly coachDashboardService: CoachDashboardService,
  ) {}

  @Get('dashboard')
  @RequirePermissions(DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get coach dashboard data',
    description:
      'Retrieve comprehensive dashboard statistics for coaches including assigned students, unique students coached, and flagged students. Data is automatically filtered by the coach ID and organization ID from the authentication token.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard data retrieved successfully',
    type: CoachDashboardResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description:
      'Insufficient permissions - dashboard.coach.view permission required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getDashboard(
    @Request() req,
  ): Promise<CoachDashboardResponseDto> {
    const user = req.user;
    return this.coachDashboardService.getDashboardData(user);
  }
}

