import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { CourseQuizzesService } from '../services/course-quizzes.service';
import { CreateCourseQuizDto } from '../dto/create-course-quiz.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';
import { Req } from '@nestjs/common';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('Course Quizzes')
@Controller('course-quizzes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CourseQuizzesController {
  constructor(private readonly courseQuizzesService: CourseQuizzesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create a new course quiz',
    description: 'Create a new quiz for a specific course and lesson.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Course quiz created successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid quiz data',
  })
  async create(
    @Body() createDto: CreateCourseQuizDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.courseQuizzesService.create(createDto, userId);
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all course quizzes',
    description: 'Get all course quizzes, optionally filtered by course ID.',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter quizzes by course ID',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quizzes retrieved successfully',
  })
  async findAll(@Query('courseId') courseId?: string) {
    return this.courseQuizzesService.findAll(courseId);
  }

  @Get(':quizId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course quiz by ID',
    description: 'Get detailed information about a specific course quiz.',
  })
  @ApiParam({
    name: 'quizId',
    description: 'The unique identifier of the course quiz',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quiz retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course quiz not found',
  })
  async findOne(@Param('quizId') quizId: string) {
    return this.courseQuizzesService.findOne(quizId);
  }

  @Get('course/:courseId/lesson/:lessonSlug')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get quizzes by course and lesson',
    description: 'Get all quizzes for a specific course and lesson.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiParam({
    name: 'lessonSlug',
    description: 'The lesson slug from the course manifest',
    example: 'lesson-1-js-overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quizzes retrieved successfully',
  })
  async findByCourseAndLesson(
    @Param('courseId') courseId: string,
    @Param('lessonSlug') lessonSlug: string,
  ) {
    return this.courseQuizzesService.findByCourseAndLesson(courseId, lessonSlug);
  }

  @Put(':quizId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update course quiz',
    description: 'Update a course quiz. Cannot update published quizzes.',
  })
  @ApiParam({
    name: 'quizId',
    description: 'The unique identifier of the course quiz',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quiz updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Cannot update published quiz',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course quiz not found',
  })
  async update(
    @Param('quizId') quizId: string,
    @Body() updateDto: Partial<CreateCourseQuizDto>,
  ) {
    return this.courseQuizzesService.update(quizId, updateDto);
  }

  @Post(':quizId/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Publish course quiz',
    description: 'Publish a course quiz to make it available for attempts.',
  })
  @ApiParam({
    name: 'quizId',
    description: 'The unique identifier of the course quiz',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quiz published successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course quiz not found',
  })
  async publish(@Param('quizId') quizId: string) {
    return this.courseQuizzesService.publish(quizId);
  }

  @Post(':quizId/archive')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Archive course quiz',
    description: 'Archive a course quiz to prevent new attempts.',
  })
  @ApiParam({
    name: 'quizId',
    description: 'The unique identifier of the course quiz',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quiz archived successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course quiz not found',
  })
  async archive(@Param('quizId') quizId: string) {
    return this.courseQuizzesService.archive(quizId);
  }

  @Delete(':quizId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Delete course quiz',
    description: 'Delete a course quiz. Cannot delete published quizzes.',
  })
  @ApiParam({
    name: 'quizId',
    description: 'The unique identifier of the course quiz',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course quiz deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Cannot delete published quiz',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course quiz not found',
  })
  async remove(@Param('quizId') quizId: string) {
    return this.courseQuizzesService.remove(quizId);
  }
} 