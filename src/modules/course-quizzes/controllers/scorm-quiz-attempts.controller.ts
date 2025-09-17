import {
  Controller,
  Post,
  Get,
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
import { ScormQuizAttemptsService } from '../services/scorm-quiz-attempts.service';
import { StartScormQuizAttemptDto } from '../dto/start-scorm-quiz-attempt.dto';
import { CompleteScormQuizAttemptDto } from '../dto/complete-scorm-quiz-attempt.dto';
import { ScormQuizReviewResponseDto } from '../dto/scorm-quiz-review-response.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';
import { Req } from '@nestjs/common';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('SCORM Quiz Attempts')
@Controller('scorm-quiz-attempts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ScormQuizAttemptsController {
  constructor(
    private readonly scormQuizAttemptsService: ScormQuizAttemptsService,
  ) {}

  @Get('debug/data')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Debug database data',
    description: 'Check what data is stored in the database.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Database data retrieved successfully',
  })
  async debugData() {
    return this.scormQuizAttemptsService.getDebugData();
  }

  @Get('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test SCORM quiz attempts endpoint',
    description: 'Simple test endpoint to verify the API is working.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API is working correctly',
  })
  async testEndpoint() {
    return {
      message: 'SCORM Quiz Attempts API is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
    };
  }

  @Post('start')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Start a new SCORM quiz attempt',
    description:
      'Start tracking a SCORM quiz attempt for an enrolled user. Works with existing course manifest structure.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'SCORM quiz attempt started successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Active attempt exists or invalid data',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User not enrolled in the course',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async startScormQuizAttempt(
    @Body() startDto: StartScormQuizAttemptDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.startScormQuizAttempt(
      userId,
      startDto,
    );
  }

  @Post('complete')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Complete a SCORM quiz attempt',
    description: 'Complete a SCORM quiz attempt with score and SCORM data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM quiz attempt completed successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Attempt already completed',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Quiz attempt not found',
  })
  async completeScormQuizAttempt(
    @Body() completeDto: CompleteScormQuizAttemptDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.completeScormQuizAttempt(
      userId,
      completeDto,
    );
  }

  @Get(':attemptId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get SCORM quiz attempt details',
    description:
      'Get detailed information about a specific SCORM quiz attempt.',
  })
  @ApiParam({
    name: 'attemptId',
    description: 'The unique identifier of the SCORM quiz attempt',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM quiz attempt details retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'SCORM quiz attempt not found',
  })
  async getScormQuizAttempt(
    @Param('attemptId') attemptId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.getScormQuizAttempt(attemptId, userId);
  }

  @Get('user/attempts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user SCORM quiz attempts',
    description:
      'Get all SCORM quiz attempts for the authenticated user, optionally filtered by course.',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter attempts by specific course ID',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User SCORM quiz attempts retrieved successfully',
  })
  async getUserScormQuizAttempts(
    @Req() req: AuthenticatedRequest,
    @Query('courseId') courseId?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.getUserScormQuizAttempts(
      userId,
      courseId,
    );
  }

  @Get('course/:courseId/attempts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course SCORM quiz attempts',
    description:
      'Get all SCORM quiz attempts for a specific course, optionally filtered by user.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiQuery({
    name: 'userId',
    required: false,
    description: 'Filter attempts by specific user ID',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course SCORM quiz attempts retrieved successfully',
  })
  async getCourseScormQuizAttempts(
    @Param('courseId') courseId: string,
    @Req() req: AuthenticatedRequest,
    @Query('userId') userId?: string,
  ) {
    const authenticatedUserId = req.user?.userId;
    if (!authenticatedUserId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.getCourseScormQuizAttempts(
      courseId,
      userId,
    );
  }

  @Get('course/:courseId/lesson/:lessonSlug/attempts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get quiz attempts by lesson',
    description:
      'Get all SCORM quiz attempts for a specific lesson within a course.',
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
  @ApiQuery({
    name: 'userId',
    required: false,
    description: 'Filter attempts by specific user ID',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson quiz attempts retrieved successfully',
  })
  async getQuizAttemptsByLesson(
    @Param('courseId') courseId: string,
    @Param('lessonSlug') lessonSlug: string,
    @Req() req: AuthenticatedRequest,
    @Query('userId') userId?: string,
  ) {
    const authenticatedUserId = req.user?.userId;
    if (!authenticatedUserId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.getQuizAttemptsByLesson(
      courseId,
      lessonSlug,
      userId,
    );
  }

  @Get('course/:courseId/statistics')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get quiz statistics',
    description:
      'Get statistics for all quiz attempts in a course or specific lesson.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiQuery({
    name: 'lessonSlug',
    required: false,
    description: 'Filter statistics by specific lesson slug',
    example: 'lesson-1-js-overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Quiz statistics retrieved successfully',
  })
  async getQuizStatistics(
    @Param('courseId') courseId: string,
    @Query('lessonSlug') lessonSlug?: string,
  ) {
    return this.scormQuizAttemptsService.getQuizStatistics(
      courseId,
      lessonSlug,
    );
  }

  @Get('course/:courseId/enrolled-students')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get enrolled students for a course',
    description:
      'Get list of all students enrolled in a specific course with their details.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Enrolled students retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getEnrolledStudents(@Param('courseId') courseId: string) {
    return this.scormQuizAttemptsService.getEnrolledStudents(courseId);
  }

  @Get(':attemptId/review')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get SCORM quiz attempt review',
    description:
      'Get detailed review of a completed SCORM quiz attempt including answers, correct answers, and explanations.',
  })
  @ApiParam({
    name: 'attemptId',
    description: 'The unique identifier of the SCORM quiz attempt',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM quiz attempt review retrieved successfully',
    type: ScormQuizReviewResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Quiz not yet completed or cannot be reviewed',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'SCORM quiz attempt not found',
  })
  async getScormQuizReview(
    @Param('attemptId') attemptId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<ScormQuizReviewResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.scormQuizAttemptsService.getScormQuizReview(attemptId, userId);
  }
}
