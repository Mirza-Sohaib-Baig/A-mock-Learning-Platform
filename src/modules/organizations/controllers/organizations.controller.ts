import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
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
  ApiParam,
} from '@nestjs/swagger';
import { OrganizationsService } from '../services/organizations.service';
import { CreateOrganizationDto } from '../dto/create-organization.dto';
import { UpdateOrganizationDto } from '../dto/update-organization.dto';
import { CreateOrganizationAdminDto } from '../dto/create-organization-admin.dto';
import {
  OrganizationAdminResponseDto,
  OrganizationAdminsListResponseDto,
} from '../dto/organization-admin-response.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { SuperadminGuard } from '../../../common/guards/superadmin.guard';
import { Superadmin } from '../../../common/decorators/superadmin.decorator';
import { Organization } from '../entities/organization.entity';

@ApiTags('Organizations')
@Controller('organizations')
@UseGuards(JwtAuthGuard, SuperadminGuard)
@ApiBearerAuth()
export class OrganizationsController {
  constructor(private readonly organizationsService: OrganizationsService) {}

  @Post()
  @Superadmin()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new organization',
    description: 'Create a new organization (SuperAdmin only)',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Organization created successfully',
    type: Organization,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Organization with this name already exists',
  })
  async create(
    @Body() createOrganizationDto: CreateOrganizationDto,
  ): Promise<Organization> {
    return this.organizationsService.create(createOrganizationDto);
  }

  @Get()
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all organizations',
    description:
      'Retrieve all organizations with pagination and search (SuperAdmin only)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page',
    example: 10,
  })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organizations retrieved successfully',
  })
  async findAll(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
  ) {
    return this.organizationsService.findAll(page, limit, search);
  }

  @Get('all')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all organizations (simple list)',
    description:
      'Retrieve all active organizations as a simple list for dropdowns (SuperAdmin only)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organizations retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          organizationId: { type: 'string' },
          name: { type: 'string' },
        },
      },
    },
  })
  async findAllSimple() {
    return this.organizationsService.findAllSimple();
  }

  @Post('admins')
  @Superadmin()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create organization admin',
    description:
      'Create a new admin user for an organization (SuperAdmin only)',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Organization admin created successfully',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'User with this email or username already exists',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization not found',
  })
  async createOrganizationAdmin(
    @Body() createAdminDto: CreateOrganizationAdminDto,
    @Request() req: any,
  ) {
    // Get frontend URL from request headers (Origin or Referer)
    let frontendUrl = req.get('origin') || req.get('referer');
    
    // If no Origin/Referer, fallback to empty string
    if (frontendUrl) {
      // Remove trailing slash and path from referer if present
      try {
        const url = new URL(frontendUrl);
        frontendUrl = `${url.protocol}//${url.host}`;
      } catch (e) {
        // If URL parsing fails, use as is
      }
    }
    
    return this.organizationsService.createOrganizationAdmin(createAdminDto, frontendUrl);
  }

  @Get('admins')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all organization admins',
    description:
      'Retrieve all organization admins with pagination and search (SuperAdmin only)',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page',
    example: 10,
  })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organization admins retrieved successfully',
    type: OrganizationAdminsListResponseDto,
  })
  async getOrganizationAdmins(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
    @Query('search') search?: string,
    @Query('organizationId') organizationId?: string,
  ): Promise<OrganizationAdminsListResponseDto> {
    return this.organizationsService.getOrganizationAdmins(
      page,
      limit,
      search,
      organizationId,
    );
  }

  @Patch('admins/:userId/:organizationId')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update organization admin',
    description: 'Update organization admin details (SuperAdmin only)',
  })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organization admin updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization admin not found',
  })
  async updateOrganizationAdmin(
    @Param('userId') userId: string,
    @Param('organizationId') organizationId: string,
    @Body() updateData: any,
  ) {
    return this.organizationsService.updateOrganizationAdmin(
      userId,
      organizationId,
      updateData,
    );
  }

  @Delete('admins/:userId/:organizationId')
  @Superadmin()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Remove organization admin',
    description: 'Remove admin access from organization (SuperAdmin only)',
  })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiParam({ name: 'organizationId', description: 'Organization ID' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Organization admin removed successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization admin not found',
  })
  async removeOrganizationAdmin(
    @Param('userId') userId: string,
    @Param('organizationId') organizationId: string,
  ): Promise<void> {
    return this.organizationsService.removeOrganizationAdmin(
      userId,
      organizationId,
    );
  }

  @Get(':id')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get organization by ID',
    description: 'Retrieve a specific organization by ID (SuperAdmin only)',
  })
  @ApiParam({ name: 'id', description: 'Organization ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organization retrieved successfully',
    type: Organization,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization not found',
  })
  async findOne(@Param('id') id: string): Promise<Organization> {
    return this.organizationsService.findOne(id);
  }

  @Patch(':id')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update organization',
    description: 'Update organization details (SuperAdmin only)',
  })
  @ApiParam({ name: 'id', description: 'Organization ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Organization updated successfully',
    type: Organization,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization not found',
  })
  async update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
  ): Promise<Organization> {
    return this.organizationsService.update(id, updateOrganizationDto);
  }

  @Delete(':id')
  @Superadmin()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Delete organization',
    description: 'Delete an organization (SuperAdmin only)',
  })
  @ApiParam({ name: 'id', description: 'Organization ID' })
  @ApiResponse({
    status: HttpStatus.NO_CONTENT,
    description: 'Organization deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization not found',
  })
  async remove(@Param('id') id: string): Promise<void> {
    return this.organizationsService.remove(id);
  }
}
