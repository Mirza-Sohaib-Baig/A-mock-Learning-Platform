import {
  Controller,
  Get,
  Query,
  Param,
  UseGuards,
  HttpStatus,
  HttpCode,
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
import { PaginatedLearnerCoursesResponseDto, LearnerCourseResponseDto } from '../dto/learner-courses-response.dto';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { Public } from '../../../../common/decorators/public.decorator';

@ApiTags('Learner Courses')
@Controller('learner/courses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class LearnerCoursesController {
  constructor(private readonly learnerCoursesService: LearnerCoursesService) {}

  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all courses for learners',
    description: 'Retrieve a paginated list of courses with filtering options for learners',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Courses retrieved successfully',
    type: PaginatedLearnerCoursesResponseDto,
  })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for course title or description' })
  @ApiQuery({ name: 'level', required: false, description: 'Course level filter' })
  @ApiQuery({ name: 'language', required: false, description: 'Course language filter' })
  @ApiQuery({ name: 'deliveryMode', required: false, description: 'Course delivery mode filter' })
  @ApiQuery({ name: 'instructorId', required: false, description: 'Instructor ID filter' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number for pagination', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page', example: 10 })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field', example: 'dateCreated' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort order', example: 'DESC' })
  async getAllCourses(
    @Query() filterDto: LearnerCoursesFilterDto,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    return this.learnerCoursesService.findAllCourses(filterDto);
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
  ): Promise<LearnerCourseResponseDto> {
    return this.learnerCoursesService.findCourseById(courseId);
  }

  @Get('instructor/:instructorId')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get courses by instructor',
    description: 'Retrieve courses taught by a specific instructor with filtering and pagination',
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
    status: HttpStatus.NOT_FOUND,
    description: 'Instructor not found',
  })
  @ApiQuery({ name: 'search', required: false, description: 'Search term for course title or description' })
  @ApiQuery({ name: 'level', required: false, description: 'Course level filter' })
  @ApiQuery({ name: 'language', required: false, description: 'Course language filter' })
  @ApiQuery({ name: 'deliveryMode', required: false, description: 'Course delivery mode filter' })
  @ApiQuery({ name: 'page', required: false, description: 'Page number for pagination', example: 1 })
  @ApiQuery({ name: 'limit', required: false, description: 'Number of items per page', example: 10 })
  @ApiQuery({ name: 'sortBy', required: false, description: 'Sort field', example: 'dateCreated' })
  @ApiQuery({ name: 'sortOrder', required: false, description: 'Sort order', example: 'DESC' })
  async getCoursesByInstructor(
    @Param('instructorId') instructorId: string,
    @Query() filterDto: LearnerCoursesFilterDto,
  ): Promise<PaginatedLearnerCoursesResponseDto> {
    return this.learnerCoursesService.findCoursesByInstructor(instructorId, filterDto);
  }
} 