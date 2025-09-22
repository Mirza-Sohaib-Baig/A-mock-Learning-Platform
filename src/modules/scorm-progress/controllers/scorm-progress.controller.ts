import {
  Controller,
  Post,
  Get,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ScormProgressService } from '../services/scorm-progress.service';
import { InitializeScormSessionDto } from '../dto/initialize-scorm-session.dto';
import { UpdateScormProgressDto } from '../dto/update-scorm-progress.dto';
import { UpdateLessonProgressDto } from '../dto/update-lesson-progress.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';
import { Req } from '@nestjs/common';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('SCORM Progress Tracking')
@Controller('scorm-progress')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ScormProgressController {
  constructor(private readonly scormProgressService: ScormProgressService) {}

  @Post('sessions/initialize')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Initialize SCORM session',
    description:
      'Initialize a new SCORM session for tracking learner progress through content.',
  })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'SCORM session initialized successfully',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User not enrolled in the course',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async initializeScormSession(
    @Body() dto: InitializeScormSessionDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.initializeScormSession(userId, dto);
  }

  @Put('sessions/update')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update SCORM progress',
    description:
      'Update SCORM session data including completion status, scores, and tracking data.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM progress updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'SCORM session not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Cannot update terminated session',
  })
  async updateScormProgress(
    @Body() dto: UpdateScormProgressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.updateScormProgress(userId, dto);
  }

  @Put('lessons/update')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update lesson progress',
    description:
      'Update progress for a specific lesson including completion status and content progress.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson progress updated successfully',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'User not enrolled in the course',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async updateLessonProgress(
    @Body() dto: UpdateLessonProgressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.updateLessonProgress(userId, dto);
  }

  @Post('sessions/:sessionId/terminate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Terminate SCORM session',
    description:
      'Properly terminate a SCORM session and save final progress data.',
  })
  @ApiParam({
    name: 'sessionId',
    description: 'SCORM session ID',
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM session terminated successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'SCORM session not found',
  })
  async terminateScormSession(
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Req() req: AuthenticatedRequest,
    @Body('suspendData') suspendData?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.terminateScormSession(
      userId,
      sessionId,
      suspendData,
    );
  }

  @Get('courses/:courseId/summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get course progress summary',
    description:
      'Get comprehensive progress summary for a user in a specific course.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course progress summary retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getCourseProgressSummary(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.getCourseProgressSummary(
      userId,
      courseId,
    );
  }

  @Get('courses/:courseId/lessons')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get lesson progress',
    description:
      'Get detailed progress information for all lessons in a course.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson progress retrieved successfully',
  })
  async getUserLessonProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.getUserLessonProgress(
      userId,
      courseId,
    );
  }

  @Get('sessions/active')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get active SCORM sessions',
    description: 'Get all active SCORM sessions for the authenticated user.',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by specific course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Active SCORM sessions retrieved successfully',
  })
  async getActiveScormSessions(
    @Req() req: AuthenticatedRequest,
    @Query('courseId') courseId?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormProgressService.getActiveScormSessions(
      userId,
      courseId,
    );
  }

  @Get('debug/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test SCORM progress endpoint',
    description: 'Simple test endpoint to verify the API is working.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API is working correctly',
  })
  async testEndpoint() {
    return {
      message: 'SCORM Progress Tracking API is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
      features: [
        'SCORM session management',
        'Lesson progress tracking',
        'Course progress calculation',
        'Real-time progress updates',
        'SCORM 1.2 and 2004 compliance',
      ],
    };
  }
}
