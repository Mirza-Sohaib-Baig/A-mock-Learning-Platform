import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Put,
  Param,
  Delete,
  UseGuards,
  Query,
  Request,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { CoursesService } from '../services/courses.service';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { UploadFileDto } from '../dto/upload-file.dto';
import { FileResponseDto } from '../dto/file-response.dto';
import { Course } from '../entities/course.entity';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { COURSE_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { FindCoursesDto } from '../dto/find-courses.dto';
import { PaginatedCoursesResponseDto } from '../dto/paginated-courses-response.dto';
import { CourseOutlineResponseDto } from '../dto/course-outline-response.dto';
import {
  CourseProgressResponseDto,
  CourseProgressSummaryDto,
} from '../dto/course-progress-response.dto';
import { User } from '../../users/entities/user.entity';

@ApiTags('Courses')
@Controller('courses')
export class CoursesController {
  constructor(private readonly coursesService: CoursesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_CREATE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new course' })
  @ApiResponse({
    status: 201,
    description: 'Course created successfully',
    type: Course,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({
    status: 409,
    description: 'Course with this title already exists',
  })
  create(
    @Body() createCourseDto: CreateCourseDto,
    @Request() req,
  ): Promise<Course> {
    const user: User = req.user;
    return this.coursesService.create(createCourseDto, user.userId, user);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get all courses',
    description:
      'Get paginated list of courses with search and sorting by creation date (newest first)',
  })
  @ApiResponse({
    status: 200,
    description: 'List of courses',
    type: PaginatedCoursesResponseDto,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for course title or description',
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
    name: 'sortOrder',
    required: false,
    description: 'Sort order (ASC or DESC)',
    example: 'DESC',
  })
  async findAll(
    @Query() query: FindCoursesDto,
    @Request() req,
  ): Promise<PaginatedCoursesResponseDto> {
    // Get full user data with organizations from whoami endpoint
    const user: User = req.user;
    return this.coursesService.findAll(query, user);
  }

  @Get('list')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get courses for dropdown' })
  @ApiQuery({
    name: 'organizationId',
    required: false,
    description: 'Filter by organization ID (UUID). If provided, returns courses for that organization only.',
    example: 'def311e3-c619-4876-b547-b2e376a6aaba',
  })
  @ApiResponse({
    status: 200,
    description: 'Courses for dropdown retrieved successfully',
  })
  getCoursesForDropdown(
    @Request() req,
    @Query('organizationId') organizationId?: string,
  ) {
    const user: User = req.user;
    return this.coursesService.getCoursesForDropdown(user, organizationId);
  }

  @Get('instructor/:instructorId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get courses by instructor ID',
    description:
      'Get all courses assigned to a specific instructor with filtering and pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'Instructor courses retrieved successfully',
    type: PaginatedCoursesResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Instructor not found',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for course title or description',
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
    name: 'sortOrder',
    required: false,
    description: 'Sort order (ASC or DESC)',
    example: 'DESC',
  })
  async getCoursesByInstructor(
    @Param('instructorId') instructorId: string,
    @Query() query: FindCoursesDto,
    @Request() req,
  ): Promise<PaginatedCoursesResponseDto> {
    const user: User = req.user;
    return this.coursesService.findByInstructor(instructorId, query, user);
  }

  @Get('my')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get my courses',
    description:
      'Get all courses assigned to the authenticated instructor with filtering and pagination',
  })
  @ApiResponse({
    status: 200,
    description: 'My courses retrieved successfully',
    type: PaginatedCoursesResponseDto,
  })
  @ApiQuery({
    name: 'search',
    required: false,
    description: 'Search term for course title or description',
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
    name: 'sortOrder',
    required: false,
    description: 'Sort order (ASC or DESC)',
    example: 'DESC',
  })
  async getMyCourses(
    @Query() query: FindCoursesDto,
    @Request() req,
  ): Promise<PaginatedCoursesResponseDto> {
    const user: User = req.user;
    return this.coursesService.findByInstructor(user.userId, query, user);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a course by ID' })
  @ApiResponse({ status: 200, description: 'Course found', type: Course })
  @ApiResponse({ status: 404, description: 'Course not found' })
  findOne(@Param('id') id: string, @Request() req): Promise<Course> {
    const user: User = req.user;
    return this.coursesService.findOne(id, user);
  }

  @Get(':id/outline')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get course outline for AI processing',
    description:
      'Retrieve course structure/manifest for AI help functionality. Returns only the course outline without exposing internal course structure to users.',
  })
  @ApiResponse({
    status: 200,
    description: 'Course outline retrieved successfully',
    type: CourseOutlineResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Course not found or manifest not available',
  })
  getCourseOutline(
    @Param('id') courseId: string,
    @Request() req,
  ): Promise<CourseOutlineResponseDto> {
    const user: User = req.user;
    return this.coursesService.getCourseOutline(courseId, user);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_EDIT)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a course' })
  @ApiResponse({
    status: 200,
    description: 'Course updated successfully',
    type: Course,
  })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({
    status: 409,
    description: 'Course with this title already exists',
  })
  update(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ): Promise<Course> {
    return this.coursesService.update(id, updateCourseDto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_EDIT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Partially update a course',
    description:
      'Update specific fields of a course. Only send the fields you want to change.',
  })
  @ApiResponse({
    status: 200,
    description: 'Course partially updated successfully',
    type: Course,
  })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({
    status: 409,
    description: 'Course with this title already exists',
  })
  patch(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
  ): Promise<Course> {
    return this.coursesService.update(id, updateCourseDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_DELETE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a course' })
  @ApiResponse({ status: 200, description: 'Course deleted successfully' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  remove(@Param('id') id: string): Promise<void> {
    return this.coursesService.remove(id);
  }

  @Post(':id/files')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.CONTENT_CREATE)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Upload a file to a course bucket and update manifest',
  })
  @ApiResponse({
    status: 201,
    description: 'File uploaded successfully',
    type: FileResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({ status: 500, description: 'DigitalOcean Spaces error' })
  async uploadFile(
    @Param('id') courseId: string,
    @Body() uploadFileDto: UploadFileDto,
  ): Promise<FileResponseDto> {
    // TEMPORARY: Extensive error logging for testing purposes only
    console.log('TEST LOG - CONTROLLER CALLED');
    console.log('=== CONTROLLER: uploadFile called ===');
    console.log('courseId:', courseId);
    console.log('uploadFileDto:', JSON.stringify(uploadFileDto, null, 2));
    
    try {
      return await this.coursesService.uploadFile(courseId, uploadFileDto);
    } catch (error) {
      // TEMPORARY: Collect extensive error information for debugging
      const errorDetails: any = {
        message: error?.message || 'Unknown error occurred',
        name: error?.name || 'Error',
        stack: error?.stack || 'No stack trace available',
        code: error?.code,
        statusCode: error?.statusCode || error?.status || 500,
        response: error?.response,
        cause: error?.cause,
        constructorName: error?.constructor?.name,
        // Include all error properties
        allProperties: Object.keys(error || {}),
        errorString: String(error),
      };

      // Try to stringify the error (may fail for circular references)
      try {
        errorDetails.errorJson = JSON.stringify(
          error,
          Object.getOwnPropertyNames(error),
          2,
        );
      } catch (stringifyError) {
        errorDetails.errorJson = `Failed to stringify error: ${stringifyError?.message}`;
      }

      console.error('=== UPLOAD FILE ERROR DETAILS ===');
      console.error('Error Type:', error?.constructor?.name);
      console.error('Error Message:', error?.message);
      console.error('Error Name:', error?.name);
      console.error('Error Code:', error?.code);
      console.error('Error Status:', error?.statusCode || error?.status);
      console.error('Full Error Object:', errorDetails);
      console.error('Error Stack:', error?.stack);

      // Determine status code
      const statusCode =
        error?.statusCode ||
        error?.status ||
        (error instanceof HttpException ? error.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR);

      // TEMPORARY: Throw HttpException with detailed error information in response
      throw new HttpException(
        {
          code: statusCode,
          status: 'error',
          message: `File upload failed: ${error?.message || 'Unknown error'}`,
          data: null,
          // TEMPORARY: Include extensive error details for debugging
          errorDetails: errorDetails,
          debugInfo: {
            courseId,
            uploadFileDto: {
              path: uploadFileDto.path,
              contentType: uploadFileDto.contentType,
              fileType: uploadFileDto.fileType,
              fileTitle: uploadFileDto.fileTitle,
              makePublic: uploadFileDto.makePublic,
              contentLength: uploadFileDto.content?.length || 0,
            },
            timestamp: new Date().toISOString(),
          },
        },
        statusCode,
      );
    }
  }

  @Get(':id/files/*filePath')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.CONTENT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a file from a course bucket' })
  @ApiResponse({
    status: 200,
    description: 'File content retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Course or file not found' })
  @ApiResponse({ status: 500, description: 'DigitalOcean Spaces error' })
  async getFile(
    @Param('id') courseId: string,
    @Param('filePath') filePath: string,
    @Request() req,
  ): Promise<{ content: string; contentType: string; size: number }> {
    console.log('=== CONTROLLER: getFile called ===');
    console.log('courseId:', courseId);
    console.log('filePath (raw):', filePath);
    console.log('req.url:', req.url);
    console.log('req.path:', req.path);
    console.log('req.params:', req.params);

    // Extract the actual file path from the URL
    // URL format: /courses/{courseId}/files/{filePath}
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
      const result = await this.coursesService.getFile(courseId, decodedPath);
      console.log('Controller: getFile completed successfully');
      return result;
    } catch (error) {
      console.error('Controller: getFile failed:', error);
      throw error;
    }
  }

  @Get(':id/files')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.CONTENT_VIEW)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'List files in a course bucket (for debugging)' })
  @ApiResponse({ status: 200, description: 'Files listed successfully' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiQuery({
    name: 'prefix',
    required: false,
    description: 'File path prefix to filter by',
  })
  async listBucketFiles(
    @Param('id') courseId: string,
    @Query('prefix') prefix?: string,
  ): Promise<{ files: string[] }> {
    const files = await this.coursesService.listBucketFiles(courseId, prefix);
    return { files };
  }

  @Delete(':id/files/*filePath')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.CONTENT_DELETE)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a file from a course bucket' })
  @ApiResponse({ status: 200, description: 'File deleted successfully' })
  @ApiResponse({ status: 404, description: 'Course or file not found' })
  async deleteFile(
    @Param('id') courseId: string,
    @Param('filePath') filePath: string,
    @Request() req,
  ): Promise<void> {
    console.log('=== CONTROLLER: deleteFile called ===');
    console.log('courseId:', courseId);
    console.log('filePath (raw):', filePath);
    console.log('req.url:', req.url);

    // Extract the actual file path from the URL
    // URL format: /courses/{courseId}/files/{filePath}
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
      await this.coursesService.deleteFile(courseId, decodedPath);
      console.log('Controller: deleteFile completed successfully');
    } catch (error) {
      console.error('Controller: deleteFile failed:', error);
      throw error;
    }
  }

  @Get(':id/progress')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_VIEW)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get course progress tracking information',
    description:
      'Retrieve detailed progress information including total lessons, modules, and their completion status for the authenticated user',
  })
  @ApiResponse({
    status: 200,
    description: 'Course progress retrieved successfully',
    type: CourseProgressResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Course not found or user not enrolled',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCourseProgress(
    @Param('id') courseId: string,
    @Request() req,
  ): Promise<CourseProgressResponseDto> {
    const userId = req.user.userId;
    console.log('=== CONTROLLER: getCourseProgress called ===');
    console.log('courseId:', courseId);
    console.log('userId:', userId);

    const progressData = await this.coursesService.getCourseProgress(
      courseId,
      userId,
    );

    console.log('=== CONTROLLER: Progress data retrieved ===');
    console.log('Progress data keys:', Object.keys(progressData || {}));
    console.log('currentLessonSlug:', progressData?.currentLessonSlug);
    console.log('currentModuleSlug:', progressData?.currentModuleSlug);
    console.log('currentFilePath:', progressData?.currentFilePath);

    const response = {
      success: true,
      message: 'Course progress retrieved successfully',
      data: progressData,
    };

    console.log('=== CONTROLLER: Returning response ===');
    console.log('Response structure:', {
      success: response.success,
      hasData: !!response.data,
      dataKeys: response.data ? Object.keys(response.data) : [],
    });

    return response;
  }
}
