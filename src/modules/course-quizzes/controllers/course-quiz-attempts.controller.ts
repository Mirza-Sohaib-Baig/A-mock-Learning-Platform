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
import { CourseQuizAttemptsService } from '../services/course-quiz-attempts.service';
import { StartQuizAttemptDto } from '../dto/start-quiz-attempt.dto';
import { SubmitQuizAttemptDto } from '../dto/submit-quiz-attempt.dto';
import { CourseQuizReviewResponseDto } from '../dto/course-quiz-review-response.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';
import { Req } from '@nestjs/common';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('Course Quiz Attempts')
@Controller('course-quiz-attempts')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CourseQuizAttemptsController {
  constructor(
    private readonly quizAttemptsService: CourseQuizAttemptsService,
  ) {}

  @Post('start')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Start a new quiz attempt',
    description:
      'Start a new quiz attempt for an enrolled user. Validates enrollment and attempt limits.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Quiz attempt started successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description:
      'Quiz not published, max attempts exceeded, or active attempt exists',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User not enrolled in the course',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Quiz not found',
  })
  async startQuizAttempt(
    @Body() startDto: StartQuizAttemptDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.quizAttemptsService.startQuizAttempt(userId, startDto);
  }

  @Post('submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit quiz attempt with answers',
    description:
      'Submit a quiz attempt with user answers. Automatically grades and calculates scores.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Quiz attempt submitted and graded successfully',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Cannot submit completed attempt or attempt expired',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Quiz attempt not found',
  })
  async submitQuizAttempt(
    @Body() submitDto: SubmitQuizAttemptDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.quizAttemptsService.submitQuizAttempt(userId, submitDto);
  }

  @Get(':attemptId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get quiz attempt details',
    description:
      'Get detailed information about a specific quiz attempt including question responses.',
  })
  @ApiParam({
    name: 'attemptId',
    description: 'The unique identifier of the quiz attempt',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Quiz attempt details retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Quiz attempt not found',
  })
  async getQuizAttempt(
    @Param('attemptId') attemptId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.quizAttemptsService.getQuizAttempt(attemptId, userId);
  }

  @Get('user/attempts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user quiz attempts',
    description:
      'Get all quiz attempts for the authenticated user, optionally filtered by quiz.',
  })
  @ApiQuery({
    name: 'quizId',
    required: false,
    description: 'Filter attempts by specific quiz ID',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User quiz attempts retrieved successfully',
  })
  async getUserQuizAttempts(
    @Req() req: AuthenticatedRequest,
    @Query('quizId') quizId?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.quizAttemptsService.getUserQuizAttempts(userId, quizId);
  }

  @Get('course/:courseId/attempts')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course quiz attempts',
    description:
      'Get all quiz attempts for a specific course, optionally filtered by user.',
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
    description: 'Course quiz attempts retrieved successfully',
  })
  async getCourseQuizAttempts(
    @Param('courseId') courseId: string,
    @Req() req: AuthenticatedRequest,
    @Query('userId') userId?: string,
  ) {
    const authenticatedUserId = req.user?.userId;
    if (!authenticatedUserId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.quizAttemptsService.getCourseQuizAttempts(courseId, userId);
  }

  @Get(':attemptId/review')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get quiz attempt review',
    description:
      'Get detailed review of a submitted quiz attempt including answers, correct answers, and explanations.',
  })
  @ApiParam({
    name: 'attemptId',
    description: 'The unique identifier of the quiz attempt',
    example: 'uuid-here',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Quiz attempt review retrieved successfully',
    type: CourseQuizReviewResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Quiz not yet submitted or cannot be reviewed',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Quiz attempt not found',
  })
  async getQuizReview(
    @Param('attemptId') attemptId: string,
    @Req() req: AuthenticatedRequest,
  ): Promise<CourseQuizReviewResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.quizAttemptsService.getQuizReview(attemptId, userId);
  }
}
