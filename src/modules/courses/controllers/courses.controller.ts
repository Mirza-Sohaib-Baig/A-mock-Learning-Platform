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
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
  ApiConsumes,
  ApiBody,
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
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 1024 * 1024 * 5 }, // 5MB
      fileFilter: (_req, file, callback) => {
        if (!file) {
          callback(null, true);
          return;
        }
        const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        const allowedExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
        if (allowed.includes(file.mimetype)) {
          callback(null, true);
          return;
        }
        const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
        if (allowedExt.includes(ext)) {
          callback(null, true);
          return;
        }
        callback(
          new BadRequestException(
            'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
          ) as any,
          false,
        );
      },
    }),
  )
  @ApiOperation({ summary: 'Create a new course' })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({ type: CreateCourseDto, description: 'Course data (JSON or form fields). Optional file field: image' })
  @ApiResponse({
    status: 201,
    description: 'Course created successfully. imageUrl in response is a SAS URL when an image was uploaded.',
    type: Course,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({
    status: 409,
    description: 'Course with this title already exists',
  })
  async create(
    @Body() createCourseDto: CreateCourseDto,
    @Request() req,
    @UploadedFile() imageFile?: Express.Multer.File,
  ): Promise<Course> {
    const user: User = req.user;
    if (typeof createCourseDto.manifest === 'string') {
      try {
        createCourseDto.manifest = JSON.parse(createCourseDto.manifest);
      } catch {
        throw new BadRequestException('Invalid manifest JSON');
      }
    }
    if (imageFile && !imageFile.mimetype?.startsWith('image/')) {
      throw new BadRequestException(
        'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
      );
    }
    return this.coursesService.create(createCourseDto, user.userId, user, imageFile);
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
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 1024 * 1024 * 5 }, // 5MB
      fileFilter: (_req, file, callback) => {
        if (!file) {
          callback(null, true);
          return;
        }
        const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        const allowedExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
        if (allowed.includes(file.mimetype)) {
          callback(null, true);
          return;
        }
        const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
        if (allowedExt.includes(ext)) {
          callback(null, true);
          return;
        }
        callback(
          new BadRequestException(
            'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
          ) as any,
          false,
        );
      },
    }),
  )
  @ApiOperation({ summary: 'Update a course' })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({ type: UpdateCourseDto, description: 'Course data. Optional file field: image' })
  @ApiResponse({
    status: 200,
    description: 'Course updated successfully. imageUrl in response is a SAS URL when an image was uploaded.',
    type: Course,
  })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({
    status: 409,
    description: 'Course with this title already exists',
  })
  async update(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
    @UploadedFile() imageFile?: Express.Multer.File,
  ): Promise<Course> {
    if (typeof updateCourseDto?.manifest === 'string') {
      try {
        updateCourseDto.manifest = JSON.parse(updateCourseDto.manifest);
      } catch {
        throw new BadRequestException('Invalid manifest JSON');
      }
    }
    if (imageFile && !imageFile.mimetype?.startsWith('image/')) {
      throw new BadRequestException(
        'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
      );
    }
    return this.coursesService.update(id, updateCourseDto, imageFile);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(COURSE_PERMISSIONS.COURSE_EDIT)
  @ApiBearerAuth()
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: 1024 * 1024 * 5 }, // 5MB
      fileFilter: (_req, file, callback) => {
        if (!file) {
          callback(null, true);
          return;
        }
        const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
        const allowedExt = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
        if (allowed.includes(file.mimetype)) {
          callback(null, true);
          return;
        }
        const ext = file.originalname.toLowerCase().substring(file.originalname.lastIndexOf('.'));
        if (allowedExt.includes(ext)) {
          callback(null, true);
          return;
        }
        callback(
          new BadRequestException(
            'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
          ) as any,
          false,
        );
      },
    }),
  )
  @ApiOperation({
    summary: 'Partially update a course',
    description:
      'Update specific fields of a course. Only send the fields you want to change. Optional file field: image.',
  })
  @ApiConsumes('application/json', 'multipart/form-data')
  @ApiBody({ type: UpdateCourseDto })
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
  async patch(
    @Param('id') id: string,
    @Body() updateCourseDto: UpdateCourseDto,
    @UploadedFile() imageFile?: Express.Multer.File,
  ): Promise<Course> {
    if (typeof updateCourseDto?.manifest === 'string') {
      try {
        updateCourseDto.manifest = JSON.parse(updateCourseDto.manifest);
      } catch {
        throw new BadRequestException('Invalid manifest JSON');
      }
    }
    if (imageFile && !imageFile.mimetype?.startsWith('image/')) {
      throw new BadRequestException(
        'Invalid file type. Only JPG, JPEG, PNG, WebP, and GIF images are allowed.',
      );
    }
    return this.coursesService.update(id, updateCourseDto, imageFile);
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
    return this.coursesService.uploadFile(courseId, uploadFileDto);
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

    const decodedPath = decodeURIComponent(actualFilePath);
    return this.coursesService.getFile(courseId, decodedPath);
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

    const decodedPath = decodeURIComponent(actualFilePath);
    await this.coursesService.deleteFile(courseId, decodedPath);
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
    const progressData = await this.coursesService.getCourseProgress(
      courseId,
      userId,
    );

    return {
      success: true,
      message: 'Course progress retrieved successfully',
      data: progressData,
    };
  }
}
