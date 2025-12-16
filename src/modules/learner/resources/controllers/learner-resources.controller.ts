import {
  Controller,
  Get,
  Post,
  Param,
  Query,
  UseGuards,
  Req,
  Res,
  HttpStatus,
  ParseIntPipe,
  DefaultValuePipe,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Response } from 'express';
import { LearnerResourcesService } from '../services/learner-resources.service';
import { LearnerResourceResponseDto } from '../dto/learner-resource-response.dto';
import { CreateResourceInteractionDto } from '../dto/resource-interaction.dto';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../../common/decorators/permissions.decorator';
import { RESOURCE_PERMISSIONS, COURSE_PERMISSIONS, USER_PERMISSIONS } from '../../../../common/constants/permissions.constants';

@ApiTags('Learner Resources')
@ApiBearerAuth()
@Controller('learner/resources')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(RESOURCE_PERMISSIONS.RESOURCE_VIEW, COURSE_PERMISSIONS.RESOURCE_VIEW, USER_PERMISSIONS.ACCOUNT_VIEW)
export class LearnerResourcesController {
  constructor(
    private readonly learnerResourcesService: LearnerResourcesService,
  ) {}
  @Get('courses')
  @ApiOperation({
    summary:
      'Get list of courses the learner is enrolled in (for listings and dropdowns)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search by course title or description',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Courses retrieved successfully',
  })
  async getLearnerCourses(@Req() req: any, @Query('search') search?: string) {
    return this.learnerResourcesService.getLearnerCourses(
      req.user.userId,
      search,
    );
  }

  @Get('courses/:courseId')
  @ApiOperation({
    summary: 'Get details of a specific course the learner is enrolled in',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course detail retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'Not enrolled in this course',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getLearnerCourseDetail(
    @Req() req: any,
    @Param('courseId') courseId: string,
  ) {
    return this.learnerResourcesService.getLearnerCourseDetail(
      req.user.userId,
      courseId,
    );
  }

  @Get()
  @ApiOperation({
    summary:
      'Get all resources available to learners with pagination and filtering',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page (default: 10)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search term for title or content',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category ID',
  })
  @ApiQuery({
    name: 'format',
    required: false,
    type: String,
    description: 'Filter by resource format',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    type: String,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'showFavoritesOnly',
    required: false,
    type: Boolean,
    description: 'Show only favorited resources',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    type: String,
    description:
      'Sort by field (title, createdAt, updatedAt, downloadCount, viewCount)',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    type: String,
    description: 'Sort order (asc, desc)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resources retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/LearnerResourceResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
        totalPages: { type: 'number' },
      },
    },
  })
  async findAll(
    @Req() req: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
    @Query('format') format?: string,
    @Query('courseId') courseId?: string,
    @Query('showFavoritesOnly') showFavoritesOnly?: boolean,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.learnerResourcesService.findAll(
      req.user.userId,
      page,
      limit,
      categoryId,
      search,
      format,
      courseId,
      showFavoritesOnly,
      sortBy,
      sortOrder,
    );
  }

  @Get('formats')
  @ApiOperation({ summary: 'Get all available resource formats' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Formats retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          value: { type: 'string' },
          label: { type: 'string' },
        },
      },
    },
  })
  async getFormats() {
    return [
      { key: 'ARTICLE', value: 'article', label: 'Article' },
      { key: 'VIDEO', value: 'video', label: 'Video' },
      { key: 'PDF', value: 'pdf', label: 'PDF' },
      { key: 'DOCUMENT', value: 'document', label: 'Document' },
      { key: 'IMAGE', value: 'image', label: 'Image' },
      { key: 'AUDIO', value: 'audio', label: 'Audio' },
      { key: 'LINK', value: 'link', label: 'Link' },
      { key: 'OTHER', value: 'other', label: 'Other' },
    ];
  }

  @Get('categories')
  @ApiOperation({ summary: 'Get all available resource categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Categories retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          categoryId: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          color: { type: 'string' },
          icon: { type: 'string' },
          sortOrder: { type: 'number' },
        },
      },
    },
  })
  async getCategories() {
    return this.learnerResourcesService.getAllCategories();
  }

  @Get('favorites')
  @ApiOperation({ summary: "Get user's favorite resources" })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page (default: 10)',
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    type: String,
    description:
      'Sort by field (title, createdAt, updatedAt, downloadCount, viewCount)',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    type: String,
    description: 'Sort order (asc, desc)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Favorite resources retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/LearnerResourceResponseDto' },
        },
        total: { type: 'number' },
        page: { type: 'number' },
        limit: { type: 'number' },
        totalPages: { type: 'number' },
      },
    },
  })
  async getFavorites(
    @Req() req: any,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(10), ParseIntPipe) limit: number,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.learnerResourcesService.findAll(
      req.user.userId,
      page,
      limit,
      undefined,
      undefined,
      undefined,
      undefined,
      true, // showFavoritesOnly = true
      sortBy,
      sortOrder,
    );
  }

  @Get(':id/files/*filePath')
  @ApiOperation({
    summary: 'Get a file from a resource bucket',
    description:
      'Retrieve a file from a resource bucket server-side to avoid CORS issues. Supports both file paths and full DigitalOcean Spaces URLs.',
  })
  @ApiParam({
    name: 'id',
    description: 'The resource ID',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @ApiParam({
    name: 'filePath',
    description:
      'The file path or full DigitalOcean Spaces URL. Can be a relative path (e.g., "file.json") or full URL.',
    example: 'resources/resourceId/file.json',
  })
  @ApiQuery({
    name: 'url',
    required: false,
    description:
      'Optional: Full DigitalOcean Spaces URL. If provided, this takes precedence over filePath.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'File content retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        content: { type: 'string' },
        contentType: { type: 'string' },
        size: { type: 'number' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource or file not found',
  })
  async getResourceFile(
    @Param('id') resourceId: string,
    @Param('filePath') filePath: string,
    @Query('url') url?: string,
    @Request() req?: any,
  ): Promise<{ content: string; contentType: string; size: number }> {
    // Extract the actual file path from the URL if needed
    // URL format: /learner/resources/{resourceId}/files/{filePath}
    let actualFilePath = filePath;

    if (req?.url) {
      const urlParts = req.url.split('/');
      const filesIndex = urlParts.indexOf('files');
      if (filesIndex !== -1 && filesIndex < urlParts.length - 1) {
        // Join all parts after 'files' to reconstruct the file path
        actualFilePath = urlParts.slice(filesIndex + 1).join('/');
        // Remove query parameters if any
        actualFilePath = actualFilePath.split('?')[0];
      }
    }

    // Decode the path, handling double-encoding by decoding until no more % encoding remains
    let decodedPath = actualFilePath;
    let previousDecoded = '';
    let decodeCount = 0;
    while (decodedPath !== previousDecoded && decodeCount < 10) {
      previousDecoded = decodedPath;
      try {
        decodedPath = decodeURIComponent(decodedPath);
        decodeCount++;
      } catch (e) {
        // If decoding fails, use the last successfully decoded value
        decodedPath = previousDecoded;
        break;
      }
    }

    // If url query parameter is provided, use it instead
    const filePathToUse = url || decodedPath;

    return this.learnerResourcesService.getResourceFile(
      resourceId,
      filePathToUse,
    );
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a resource by ID (increments view count)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource retrieved successfully',
    type: LearnerResourceResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
  ): Promise<LearnerResourceResponseDto> {
    return this.learnerResourcesService.findOne(id, req.user.userId);
  }

  @Post(':id/interactions')
  @ApiOperation({
    summary:
      'Toggle user interaction with a resource (like, dislike, favorite)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Interaction toggled successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        isActive: { type: 'boolean' },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async toggleInteraction(
    @Param('id') resourceId: string,
    @Query('type') interactionType: string,
    @Req() req: any,
  ) {
    const createInteractionDto: CreateResourceInteractionDto = {
      resourceId,
      interactionType: interactionType as any,
    };
    return this.learnerResourcesService.toggleInteraction(
      req.user.userId,
      createInteractionDto,
    );
  }

  @Post(':id/like')
  @ApiOperation({ summary: 'Like a resource' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource liked successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        isActive: { type: 'boolean' },
      },
    },
  })
  async likeResource(@Param('id') resourceId: string, @Req() req: any) {
    const createInteractionDto: CreateResourceInteractionDto = {
      resourceId,
      interactionType: 'like' as any,
    };
    return this.learnerResourcesService.toggleInteraction(
      req.user.userId,
      createInteractionDto,
    );
  }

  @Post(':id/dislike')
  @ApiOperation({ summary: 'Dislike a resource' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource disliked successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        isActive: { type: 'boolean' },
      },
    },
  })
  async dislikeResource(@Param('id') resourceId: string, @Req() req: any) {
    const createInteractionDto: CreateResourceInteractionDto = {
      resourceId,
      interactionType: 'dislike' as any,
    };
    return this.learnerResourcesService.toggleInteraction(
      req.user.userId,
      createInteractionDto,
    );
  }

  @Post(':id/favorite')
  @ApiOperation({ summary: 'Favorite a resource' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource favorited successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
        isActive: { type: 'boolean' },
      },
    },
  })
  async favoriteResource(@Param('id') resourceId: string, @Req() req: any) {
    const createInteractionDto: CreateResourceInteractionDto = {
      resourceId,
      interactionType: 'favorite' as any,
    };
    return this.learnerResourcesService.toggleInteraction(
      req.user.userId,
      createInteractionDto,
    );
  }

  @Post(':id/download')
  @ApiOperation({ summary: 'Increment download count for a resource' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Download count incremented successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async incrementDownloadCount(@Param('id') id: string): Promise<void> {
    return this.learnerResourcesService.incrementDownloadCount(id);
  }

  @Get(':id/download-package')
  @ApiOperation({
    summary: 'Download complete resource package (PDF + Attachments as ZIP)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource package downloaded successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async downloadResourcePackage(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    return this.learnerResourcesService.downloadResourcePackage(id, res);
  }
}
