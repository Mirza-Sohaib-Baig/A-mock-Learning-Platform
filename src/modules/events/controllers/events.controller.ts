import {
  Controller,
  Get,
  Post,
  Param,
  Body,
  Query,
  Patch,
  Delete,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  UnauthorizedException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
} from '@nestjs/swagger';
import { EventsService } from '../services/events.service';
import { CreateEventDto } from '../dto/create-event.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { EVENT_PERMISSIONS, SYSTEM_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_CREATE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {
        fileSize: 1024 * 1024 * 5, // 5MB
      },
      fileFilter: (req: any, file: Express.Multer.File, callback: any) => {
        // Allowed file types for event banner images
        const allowedMimeTypes = [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp',
          'image/gif',
        ];

        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

        // Check MIME type
        if (allowedMimeTypes.includes(file.mimetype)) {
          callback(null, true);
          return;
        }

        // Check file extension as fallback
        const fileExtension = file.originalname
          .toLowerCase()
          .substring(file.originalname.lastIndexOf('.'));
        if (allowedExtensions.includes(fileExtension)) {
          callback(null, true);
          return;
        }

        callback(
          new Error(
            'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
          ),
          false,
        );
      },
    }),
  )
  @ApiOperation({ summary: 'Create a new event' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({ status: 201, description: 'Event created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Insufficient permissions',
  })
  create(
    @Body() dto: CreateEventDto,
    @UploadedFile() imageFile: Express.Multer.File,
    @Request() req: any,
  ) {
    const userId = req?.user?.userId;
    const userOrganizations = req?.user?.userOrganizations || [];

    // Check if user is superadmin using permission-based detection
    const isSuperadmin = TenantFilterUtils.isSuperadmin(req?.user);

    // Extract organization IDs from user's organizations
    const userOrganizationIds = userOrganizations.map(
      (org: any) => org.organizationId,
    );

    // Get the organization ID based on user role
    let organizationId: string | undefined = undefined;

    if (isSuperadmin) {
      // Superadmins: Accept organizationId from request body (from dropdown selection)
      // Organization ID is required for superadmins - they must select one
      if (!dto.organizationId) {
        throw new BadRequestException(
          'Organization ID is required. Please select an organization from the dropdown.',
        );
      }
      organizationId = dto.organizationId;
    } else {
      // Regular users: Extract organizationId from authenticated user's organizations
      // Ignore any organizationId in DTO (security: prevent users from creating events for other orgs)
      organizationId =
        userOrganizationIds.length > 0 ? userOrganizationIds[0] : undefined;
    }

    // Log file upload info for debugging
    if (imageFile) {
      console.log('Image file received:', {
        originalname: imageFile.originalname,
        mimetype: imageFile.mimetype,
        size: imageFile.size,
        bufferLength: imageFile.buffer?.length,
      });
    } else {
      console.log('No image file received in request');
    }
    return this.eventsService.create(
      dto,
      userId,
      imageFile,
      organizationId,
      isSuperadmin,
    );
  }

  @Post(':id/registrations')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_REGISTER,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiBearerAuth()
  register(@Param('id') id: string, @Request() req: any) {
    const userId = req?.user?.userId as string | undefined;
    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }
    const isSuperadmin = req?.user?.roles?.includes('superadmin') || false;
    const userOrganizations = req?.user?.userOrganizations || [];
    const userOrganizationIds = userOrganizations.map(
      (org: any) => org.organizationId,
    );
    return this.eventsService.register(
      id,
      userId,
      userOrganizationIds,
      isSuperadmin,
    );
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiBearerAuth()
  findOne(@Param('id') id: string, @Request() req?: any) {
    const userId = req?.user?.userId as string | undefined;
    const isSuperadmin = req?.user?.roles?.includes('superadmin') || false;
    const userOrganizations = req?.user?.userOrganizations || [];
    const userOrganizationIds = userOrganizations.map(
      (org: any) => org.organizationId,
    );
    return this.eventsService.findOne(
      id,
      userId,
      userOrganizationIds,
      isSuperadmin,
    );
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_LIST,
    EVENT_PERMISSIONS.EVENT_VIEW,
  )
  @ApiBearerAuth()
  list(
    @Query('type') type?: string,
    @Query('hostRole') hostRole?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('upcoming') upcoming?: string,
    @Query('accessType') accessType?: string,
    @Request() req?: any,
  ) {
    const userId = req?.user?.userId as string | undefined;
    const userPermissions = req?.user?.permissions || [];
    const permissionsSet =
      userPermissions instanceof Set
        ? userPermissions
        : new Set(userPermissions);

    const isSuperadmin = permissionsSet.has('system.superadmin');
    // Admin check: users.account.update (organization.settings.edit removed - only superadmin has org permissions)
    const isAdmin = permissionsSet.has('users.account.update');
    const isInstructor =
      permissionsSet.has('courses.course.update') || permissionsSet.has('courses.course.create');

    // Determine ordering: admin/superadmin/instructor -> by creation date, learner -> by start time
    const orderByCreationDate = isSuperadmin || isAdmin || isInstructor;

    const userOrganizations = req?.user?.userOrganizations || [];
    const userOrganizationIds = userOrganizations.map(
      (org: any) => org.organizationId,
    );
    const upcomingFlag = upcoming === 'true';
    const logger = new Logger('EventsController');
    logger.log(
      `User roles: ${req?.user?.roles || []} ${isSuperadmin} ${isAdmin} ${orderByCreationDate}`,
    );
    return this.eventsService.list({
      type,
      hostRole,
      status,
      q,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      userId,
      upcoming: upcomingFlag,
      accessType,
      userOrganizationIds,
      isSuperadmin,
      orderByCreationDate,
    });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_EDIT,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {
        fileSize: 1024 * 1024 * 5, // 5MB
      },
      fileFilter: (req: any, file: Express.Multer.File, callback: any) => {
        // Allowed file types for event banner images
        const allowedMimeTypes = [
          'image/jpeg',
          'image/jpg',
          'image/png',
          'image/webp',
          'image/gif',
        ];

        const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];

        // Check MIME type
        if (allowedMimeTypes.includes(file.mimetype)) {
          callback(null, true);
          return;
        }

        // Check file extension as fallback
        const fileExtension = file.originalname
          .toLowerCase()
          .substring(file.originalname.lastIndexOf('.'));
        if (allowedExtensions.includes(fileExtension)) {
          callback(null, true);
          return;
        }

        callback(
          new Error(
            'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
          ),
          false,
        );
      },
    }),
  )
  @ApiOperation({ summary: 'Update an existing event' })
  @ApiConsumes('multipart/form-data', 'application/json')
  @ApiResponse({ status: 200, description: 'Event updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Event not found' })
  update(
    @Param('id') id: string,
    @Body() dto: UpdateEventDto,
    @UploadedFile() imageFile?: Express.Multer.File,
  ) {
    if (imageFile) {
      console.log('Image file received for update:', {
        originalname: imageFile.originalname,
        mimetype: imageFile.mimetype,
        size: imageFile.size,
        bufferLength: imageFile.buffer?.length,
      });
    }
    return this.eventsService.update(id, dto, imageFile);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_DELETE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiBearerAuth()
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}
