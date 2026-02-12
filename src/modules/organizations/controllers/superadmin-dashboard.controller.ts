import {
  Controller,
  Get,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { SuperadminGuard } from '../../../common/guards/superadmin.guard';
import { Superadmin } from '../../../common/decorators/superadmin.decorator';
import { SuperadminDashboardService } from '../services/superadmin-dashboard.service';
import {
  SuperadminDashboardResponseDto,
  SuperadminDashboardQueryDto,
  OrganizationListItemDto,
} from '../dto/superadmin-dashboard.dto';

@ApiTags('Superadmin Dashboard')
@Controller('superadmin/dashboard')
@UseGuards(JwtAuthGuard, SuperadminGuard)
@ApiBearerAuth()
export class SuperadminDashboardController {
  constructor(
    private readonly superadminDashboardService: SuperadminDashboardService,
  ) {}

  @Get()
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get superadmin dashboard data',
    description:
      'Retrieve comprehensive dashboard statistics for superadmin including total customers, users, enrolled courses, and course popularity visualization. By default returns complete data. Can be filtered by organizationId.',
  })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID (optional)',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiQuery({
    name: 'includeVisualization',
    required: false,
    description: 'Include course popularity visualization data',
    type: Boolean,
    example: true,
  })
  @ApiQuery({
    name: 'month',
    required: false,
    description: 'Filter course popularity by month (YYYY-MM)',
    example: '2024-01',
  })
  @ApiQuery({
    name: 'year',
    required: false,
    description: 'Filter course popularity by year (YYYY)',
    example: '2024',
  })
  @ApiQuery({
    name: 'startDate',
    required: false,
    description: 'Custom start date for course popularity (YYYY-MM-DD)',
    example: '2024-01-01',
  })
  @ApiQuery({
    name: 'endDate',
    required: false,
    description: 'Custom end date for course popularity (YYYY-MM-DD)',
    example: '2024-12-31',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Dashboard data retrieved successfully',
    type: SuperadminDashboardResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied - Superadmin role required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getDashboard(
    @Query() query: SuperadminDashboardQueryDto,
  ): Promise<SuperadminDashboardResponseDto> {
    return this.superadminDashboardService.getDashboardData(query);
  }

  @Get('organizations')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all organizations list for dropdown',
    description:
      'Retrieve a simple list of all organizations (active and inactive) for use in dropdowns. SuperAdmin only.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organizations list retrieved successfully',
    type: [OrganizationListItemDto],
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Access denied - Superadmin role required',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication required',
  })
  async getOrganizationsList(): Promise<OrganizationListItemDto[]> {
    return this.superadminDashboardService.getOrganizationsList();
  }
}

