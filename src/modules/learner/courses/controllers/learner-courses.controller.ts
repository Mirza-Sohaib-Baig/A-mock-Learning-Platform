import {
  Controller,
  Get,
  Post,
  Query,
  Param,
  Body,
  UseGuards,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { LearnerCoursesService } from '../services/learner-courses.service';
import { LearnerCoursesFilterDto } from '../dto/learner-courses-filter.dto';
import {
  PaginatedLearnerCoursesResponseDto,
  LearnerCourseResponseDto,
} from '../dto/learner-courses-response.dto';
import { CourseFavoriteResponseDto } from '../dto/course-favorite-response.dto';
import { ToggleCourseFavoriteDto } from '../dto/toggle-course-favorite.dto';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { Public } from '../../../../common/decorators/public.decorator';
import { Request as ExpressRequest } from 'express';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('Learner Courses')
@Controller('learner/courses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LearnerCoursesController {
  constructor(private readonly learnerCoursesService: LearnerCoursesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all courses for learners with tab-based filtering',
    description:
      'Retrieve a paginated list of courses based on the selected tab (All Available, Enrolled, Popular, Top Rated, Favorites) with filtering options for learners. Includes favorite status for authenticated users.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Courses retrieved successfully',
    type: PaginatedLearnerCoursesResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @ApiQuery({
    name: 'tab',
    required: false,
    description: 'Tab to filter courses by view type',
    enum: ['all-available', 'enrolled', 'popular', 'top-rated', 'favorites'],
    example: 'all-available',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for course title or description',
  })
  @ApiQuery({
    name: 'level',
    required: false,
    description: 'Course level filter',
  })
  @ApiQuery({
    name: 'language',
    required: false,
    description: 'Course language filter',
  })
  @ApiQuery({
    name: 'deliveryMode',
    required: false,
    description: 'Course delivery mode filter',
  })
  @ApiQuery({
    name: 'instructorId',
    required: false,
    description: 'Instructor ID filter',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Sort field',
    example: 'dateCreated',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    description: 'Sort order',
    example: 'DESC',
  })
  async getAllCourses(
    @Query() filterDto: LearnerCoursesFilterDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const userId = req.user?.userId;
    const user = req.user;
    const activeOrganizationId =
      (req.headers['x-organization-id'] as string) || undefined;
    return this.learnerCoursesService.findAllCourses(
      filterDto,
      userId,
      user,
      activeOrganizationId,
    );
  }

  @Get('stats')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course statistics',
    description: 'Retrieve statistics about available courses',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course statistics retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        totalCourses: { type: 'number' },
        coursesByLevel: { type: 'object' },
        coursesByLanguage: { type: 'object' },
        coursesByDeliveryMode: { type: 'object' },
      },
    },
  })
  async getCourseStats() {
    return this.learnerCoursesService.getCourseStats();
  }

  @Get('favorites')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user favorite courses',
    description:
      'Retrieve all courses favorited by the current user with filtering, sorting, and pagination',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Favorite courses retrieved successfully',
    type: PaginatedLearnerCoursesResponseDto,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for course title or description',
  })
  @ApiQuery({
    name: 'level',
    required: false,
    description: 'Course level filter',
  })
  @ApiQuery({
    name: 'language',
    required: false,
    description: 'Course language filter',
  })
  @ApiQuery({
    name: 'deliveryMode',
    required: false,
    description: 'Course delivery mode filter',
  })
  @ApiQuery({
    name: 'instructorId',
    required: false,
    description: 'Instructor ID filter',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Sort field',
    example: 'dateCreated',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    description: 'Sort order',
    example: 'DESC',
  })
  async getUserFavoriteCourses(
    @Query() filterDto: LearnerCoursesFilterDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const activeOrganizationId =
      (req.headers['x-organization-id'] as string) || undefined;
    return this.learnerCoursesService.getUserFavoriteCourses(
      userId,
      filterDto,
      req.user,
      activeOrganizationId,
    );
  }

  @Get('recommendations')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get personalized course recommendations',
    description:
      'Get "You may also like" course recommendations based on user enrollment history and course similarity',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course recommendations retrieved successfully',
    type: [LearnerCourseResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of recommendations to return',
    example: 10,
  })
  @ApiQuery({
    name: 'excludeCourseId',
    required: false,
    description: 'Course ID to exclude from recommendations',
  })
  async getRecommendations(
    @Req() req: AuthenticatedRequest,
    @Query('limit') limit?: number,
    @Query('excludeCourseId') excludeCourseId?: string,
  ): Promise<LearnerCourseResponseDto[]> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const recommendationLimit = limit && limit > 0 && limit <= 50 ? limit : 10;
    const activeOrganizationId =
      (req.headers['x-organization-id'] as string) || undefined;
    return this.learnerCoursesService.getRecommendedCourses(
      userId,
      recommendationLimit,
      excludeCourseId,
      req.user,
      activeOrganizationId,
    );
  }

  @Get(':courseId')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course by ID',
    description: 'Retrieve a specific course by its ID for learners',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course retrieved successfully',
    type: LearnerCourseResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getCourseById(
    @Param('courseId') courseId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<LearnerCourseResponseDto> {
    const userId = req.user?.userId;
    return this.learnerCoursesService.findCourseById(courseId, userId);
  }

  @Get('instructor/:instructorId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get courses by instructor',
    description:
      'Retrieve courses taught by a specific instructor with filtering and pagination. Includes favorite status for authenticated users.',
  })
  @ApiParam({
    name: 'instructorId',
    description: 'The unique identifier of the instructor',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Instructor courses retrieved successfully',
    type: PaginatedLearnerCoursesResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Instructor not found',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for course title or description',
  })
  @ApiQuery({
    name: 'level',
    required: false,
    description: 'Course level filter',
  })
  @ApiQuery({
    name: 'language',
    required: false,
    description: 'Course language filter',
  })
  @ApiQuery({
    name: 'deliveryMode',
    required: false,
    description: 'Course delivery mode filter',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
  })
  @ApiQuery({
    name: 'sortBy',
    required: false,
    description: 'Sort field',
    example: 'dateCreated',
  })
  @ApiQuery({
    name: 'sortOrder',
    required: false,
    description: 'Sort order',
    example: 'DESC',
  })
  async getCoursesByInstructor(
    @Param('instructorId') instructorId: string,
    @Query() filterDto: LearnerCoursesFilterDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    const userId = req.user?.userId;
    const user = req.user;
    const activeOrganizationId =
      (req.headers['x-organization-id'] as string) || undefined;
    return this.learnerCoursesService.findCoursesByInstructor(
      instructorId,
      filterDto,
      userId,
      user,
      activeOrganizationId,
    );
  }

  @Post(':courseId/favorite')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Toggle course favorite status',
    description: 'Add or remove a course from user favorites',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course favorite status toggled successfully',
    type: CourseFavoriteResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  async toggleCourseFavorite(
    @Param('courseId') courseId: string,
    @Body() toggleDto: ToggleCourseFavoriteDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<CourseFavoriteResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.learnerCoursesService.toggleCourseFavorite(
      userId,
      courseId,
      toggleDto.metadata,
    );
  }

  @Get(':courseId/favorite/status')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course favorite status',
    description: 'Check if a course is favorited by the current user',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Favorite status retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        isFavorited: { type: 'boolean' },
        courseId: { type: 'string' },
      },
    },
  })
  async getCourseFavoriteStatus(
    @Param('courseId') courseId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<{ isFavorited: boolean; courseId: string }> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const isFavorited =
      await this.learnerCoursesService.getCourseFavoriteStatus(
        userId,
        courseId,
      );
    return { isFavorited, courseId };
  }

  @Get(':courseId/files/*filePath')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get a file from a course bucket',
    description:
      'Retrieve a file from a course bucket for learners. This endpoint allows public access to course files.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiParam({
    name: 'filePath',
    description: 'The path to the file within the course bucket',
    example: 'module-1/lesson-1/lecture.json',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'File content retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or file not found',
  })
  async getCourseFile(
    @Param('courseId') courseId: string,
    @Param('filePath') filePath: string,
    @Req() req: ExpressRequest,
  ): Promise<{ content: string; contentType: string; size: number }> {
    console.log('=== LEARNER CONTROLLER: getCourseFile called ===');
    console.log('courseId:', courseId);
    console.log('filePath (raw):', filePath);
    console.log('req.url:', req.url);
    console.log('req.path:', req.path);
    console.log('req.params:', req.params);

    // Extract the actual file path from the URL
    // URL format: /learner/courses/{courseId}/files/{filePath}
    const urlParts = req.url.split('/');
    const filesIndex = urlParts.indexOf('files');
    let actualFilePath = filePath;

    if (filesIndex !== -1 && filesIndex < urlParts.length - 1) {
      // Join all parts after 'files' to reconstruct the file path
      actualFilePath = urlParts.slice(filesIndex + 1).join('/');
      // Remove query parameters if any
      actualFilePath = actualFilePath.split('?')[0];
    }

    console.log('actualFilePath (reconstructed):', actualFilePath);

    const decodedPath = decodeURIComponent(actualFilePath);
    console.log('filePath (decoded):', decodedPath);

    try {
      const userId = (req as AuthenticatedRequest).user?.userId;
      const result = await this.learnerCoursesService.getCourseFile(
        courseId,
        decodedPath,
        userId,
      );
      console.log('Learner Controller: getCourseFile completed successfully');
      return result;
    } catch (error) {
      console.error('Learner Controller: getCourseFile failed:', error);
      throw error;
    }
  }
}
