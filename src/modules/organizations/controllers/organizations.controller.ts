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
  UseInterceptors,
  UploadedFiles,
  BadRequestException,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiParam,
  ApiConsumes,
} from '@nestjs/swagger';
import { OrganizationsService } from '../services/organizations.service';
import { CreateOrganizationDto } from '../dto/create-organization.dto';
import { UpdateOrganizationDto } from '../dto/update-organization.dto';
import { CreateOrganizationAdminDto } from '../dto/create-organization-admin.dto';
import { OrganizationResponseDto } from '../dto/organization-response.dto';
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
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'logo', maxCount: 1 },
      { name: 'logoWithName', maxCount: 1 },
    ]),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Create a new organization',
    description:
      'Create a new organization with optional logo files (SuperAdmin only). If provided, logo files must be: logo (64x64px) and logoWithName (256x60px).',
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
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Invalid request: Invalid file types/dimensions (if logo files are provided)',
  })
  async create(
    @Body() createOrganizationDto: CreateOrganizationDto,
    @UploadedFiles()
    files: {
      logo?: Express.Multer.File[];
      logoWithName?: Express.Multer.File[];
    },
  ): Promise<Organization> {
    return this.organizationsService.create(
      createOrganizationDto,
      files?.logo?.[0],
      files?.logoWithName?.[0],
    );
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
    // Enforce password rules from raw body (same as create user) - required, min 8 chars
    const rawBody = req.body ?? {};
    const pwd = rawBody.password;
    const pwdStr = pwd != null ? String(pwd) : '';
    if (pwdStr.length === 0) {
      throw new BadRequestException('Password is required');
    }
    if (pwdStr.length < 8) {
      throw new BadRequestException(
        'Password must be at least 8 characters long',
      );
    }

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
    type: OrganizationResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Organization not found',
  })
  async findOne(@Param('id') id: string): Promise<OrganizationResponseDto> {
    return this.organizationsService.findOne(id);
  }

  @Patch(':id')
  @Superadmin()
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'logo', maxCount: 1 },
      { name: 'logoWithName', maxCount: 1 },
    ]),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Update organization',
    description:
      'Update organization details (SuperAdmin only). Optionally provide logo (64x64px) and/or logoWithName (256x60px) to update logos.',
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
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Invalid request: Invalid file types/dimensions (if logo files are provided)',
  })
  async update(
    @Param('id') id: string,
    @Body() updateOrganizationDto: UpdateOrganizationDto,
    @UploadedFiles()
    files?: {
      logo?: Express.Multer.File[];
      logoWithName?: Express.Multer.File[];
    },
  ): Promise<Organization> {
    return this.organizationsService.update(
      id,
      updateOrganizationDto,
      files?.logo?.[0],
      files?.logoWithName?.[0],
    );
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
