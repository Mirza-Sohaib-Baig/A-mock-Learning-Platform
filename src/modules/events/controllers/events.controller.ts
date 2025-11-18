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
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Instructor, Role.Editor)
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
    return this.eventsService.create(dto, userId, imageFile);
  }

  @Post(':id/registrations')
  register(@Param('id') id: string, @Request() req: any) {
    const userId = req?.user?.userId as string | undefined;
    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }
    return this.eventsService.register(id, userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req?: any) {
    const userId = req?.user?.userId as string | undefined;
    return this.eventsService.findOne(id, userId);
  }

  @Get()
  list(
    @Query('type') type?: string,
    @Query('hostRole') hostRole?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('upcoming') upcoming?: string,
    @Request() req?: any,
  ) {
    const userId = req?.user?.userId as string | undefined;
    const upcomingFlag = upcoming === 'true';
    return this.eventsService.list({
      type,
      hostRole,
      status,
      q,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
      userId,
      upcoming: upcomingFlag,
    });
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Instructor, Role.Editor)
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
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}
