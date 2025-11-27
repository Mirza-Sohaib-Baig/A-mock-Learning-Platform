import {
  Controller,
  Post,
  Get,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  ParseUUIDPipe,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { IsString, IsOptional, IsNumber, IsBoolean } from 'class-validator';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import {
  UnifiedProgressService,
  VideoProgressEvent,
  LessonProgressUpdate,
} from '../services/unified-progress.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Request as ExpressRequest } from 'express';
import { Req } from '@nestjs/common';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

export class TrackVideoProgressDto {
  @IsString()
  courseId: string;

  @IsString()
  lessonSlug: string;

  @IsString()
  moduleSlug: string;

  @IsString()
  playbackId: string;

  @IsNumber()
  currentTime: number;

  @IsNumber()
  duration: number;

  @IsNumber()
  progressPercentage: number;

  @IsString()
  eventType: 'play' | 'pause' | 'seek' | 'complete' | 'progress';
}

export class UpdateLessonProgressDto {
  @IsString()
  courseId: string;

  @IsString()
  lessonSlug: string;

  @IsString()
  moduleSlug: string;

  @IsOptional()
  @IsString()
  completionStatus?: string;

  @IsOptional()
  @IsNumber()
  progressPercentage?: number;

  @IsOptional()
  @IsNumber()
  timeSpent?: number;

  @IsOptional()
  @IsNumber()
  score?: number;

  @IsOptional()
  @IsBoolean()
  passed?: boolean;

  @IsOptional()
  @IsString()
  bookmark?: string;

  @IsOptional()
  completedAt?: Date;

  @IsOptional()
  contentProgress?: any;

  @IsOptional()
  scormData?: any;

  @IsOptional()
  metadata?: any;
}

export class SetVideoBookmarkDto {
  @IsString()
  courseId: string;

  @IsString()
  lessonSlug: string;

  @IsString()
  moduleSlug: string;

  @IsString()
  playbackId: string;

  @IsNumber()
  currentTime: number;

  @IsNumber()
  duration: number;
}

@ApiTags('Unified Progress Tracking')
@Controller('unified-progress')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class UnifiedProgressController {
  constructor(
    private readonly unifiedProgressService: UnifiedProgressService,
  ) {}

  @Get('courses/:courseId/summary')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get unified course progress summary',
    description:
      'Get comprehensive progress summary for a user in a specific course using the unified table',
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

    const progress = await this.unifiedProgressService.getCourseProgressSummary(
      userId,
      courseId,
    );

    return {
      courseId: progress.courseId,
      overallProgress: progress.overallProgressPercentage,
      overallCompletionStatus: progress.overallCompletionStatus,
      overallSuccessStatus: progress.overallSuccessStatus,
      totalLessons: progress.totalLessons,
      completedLessons: progress.completedLessons,
      inProgressLessons: progress.inProgressLessons,
      notStartedLessons: progress.notStartedLessons,
      totalTimeSpent: progress.totalTimeSpent,
      currentLesson: progress.currentLessonSlug,
      currentModule: progress.currentModuleSlug,
      contentProgress: progress.contentProgress,
      lessonProgress: progress.lessonProgress,
      activeSessions: progress.getActiveSessions().length,
      firstAccessed: progress.firstAccessed,
      lastAccessed: progress.lastAccessed,
      completedAt: progress.completedAt,
    };
  }

  @Get('courses/:courseId/lessons')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get lesson progress details',
    description:
      'Get detailed progress information for all lessons in a course',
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
  async getLessonProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const progress = await this.unifiedProgressService.getCourseProgressSummary(
      userId,
      courseId,
    );

    return {
      courseId: progress.courseId,
      lessons: Object.entries(progress.lessonProgress).map(
        ([lessonSlug, lessonData]) => ({
          lessonSlug,
          ...lessonData,
        }),
      ),
    };
  }

  @Delete('courses/:courseId/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Reset course progress',
    description:
      'Reset all progress for a course for the authenticated user. This will reset all lesson progress, content progress, SCORM sessions, and course-level aggregates to their initial state.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course progress reset successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found or no progress record exists',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unauthorized - user not authenticated',
  })
  async resetCourseProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const progress = await this.unifiedProgressService.resetCourseProgress(
      userId,
      courseId,
    );

    // Count lessons that were reset
    const lessonsReset = Object.keys(progress.lessonProgress).length;

    return {
      success: true,
      message: 'Course progress reset successfully',
      data: {
        courseId: progress.courseId,
        lessonsReset,
        resetAt: new Date().toISOString(),
      },
    };
  }

  @Get('courses/:courseId/lessons/:lessonSlug')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get specific lesson progress',
    description: 'Get detailed progress information for a specific lesson',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiParam({
    name: 'lessonSlug',
    description: 'Lesson slug',
    example: 'lesson-1-js-overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson progress retrieved successfully',
  })
  async getSpecificLessonProgress(
    @Param('courseId', ParseUUIDPipe) courseId: string,
    @Param('lessonSlug') lessonSlug: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const lessonProgress = await this.unifiedProgressService.getLessonProgress(
      userId,
      courseId,
      lessonSlug,
    );

    if (!lessonProgress) {
      return null;
    }

    return lessonProgress;
  }

  @Put('lessons/update')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Update lesson progress',
    description: 'Update progress for a specific lesson within a module',
  })
  @ApiBody({
    type: UpdateLessonProgressDto,
    description:
      'Lesson progress update data (requires moduleSlug and lessonSlug)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Lesson progress updated successfully',
  })
  async updateLessonProgress(
    @Body() dto: UpdateLessonProgressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!dto.courseId || !dto.lessonSlug || !dto.moduleSlug) {
      throw new BadRequestException(
        'Missing required fields: courseId, moduleSlug, lessonSlug',
      );
    }

    const updateData: LessonProgressUpdate = {
      courseId: dto.courseId,
      lessonSlug: dto.lessonSlug,
      moduleSlug: dto.moduleSlug,
      completionStatus: dto.completionStatus as any,
      progressPercentage: dto.progressPercentage,
      timeSpent: dto.timeSpent,
      score: dto.score,
      passed: dto.passed,
      bookmark: dto.bookmark,
      completedAt: dto.completedAt,
      contentProgress: dto.contentProgress,
      scormData: dto.scormData,
      metadata: dto.metadata,
    };

    const progress = await this.unifiedProgressService.updateLessonProgress(
      userId,
      updateData,
    );

    return {
      courseId: progress.courseId,
      overallProgress: progress.overallProgressPercentage,
      lessonProgress: progress.getLessonProgress(dto.lessonSlug),
    };
  }

  @Post('video/track')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Track video progress',
    description:
      'Track video viewing progress and update unified progress data',
  })
  @ApiBody({
    type: TrackVideoProgressDto,
    description: 'Video progress tracking data',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Video progress tracked successfully',
  })
  async trackVideoProgress(
    @Body() dto: TrackVideoProgressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!dto.courseId || !dto.lessonSlug || !dto.playbackId) {
      throw new BadRequestException(
        'Missing required fields: courseId, lessonSlug, playbackId',
      );
    }

    if (dto.currentTime < 0 || dto.duration <= 0) {
      throw new BadRequestException('Invalid time values');
    }

    if (dto.progressPercentage < 0 || dto.progressPercentage > 100) {
      throw new BadRequestException(
        'Progress percentage must be between 0 and 100',
      );
    }

    const progressEvent: VideoProgressEvent = {
      playbackId: dto.playbackId,
      currentTime: dto.currentTime,
      duration: dto.duration,
      progressPercentage: dto.progressPercentage,
      eventType: dto.eventType,
      timestamp: new Date(),
    };

    const progress = await this.unifiedProgressService.trackVideoProgress(
      userId,
      dto.courseId,
      dto.lessonSlug,
      dto.moduleSlug,
      progressEvent,
    );

    return {
      courseId: progress.courseId,
      overallProgress: progress.overallProgressPercentage,
      lessonProgress: progress.getLessonProgress(dto.lessonSlug),
      videoProgress: progressEvent.progressPercentage,
    };
  }

  @Get('video/analytics/:playbackId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get video analytics',
    description: 'Get analytics data for a specific video playback ID',
  })
  @ApiParam({
    name: 'playbackId',
    description: 'Mux video playback ID',
    example: 'vD12345',
  })
  @ApiQuery({
    name: 'courseId',
    required: true,
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'lessonSlug',
    required: true,
    description: 'Lesson slug',
    example: 'lesson-1-js-overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Video analytics retrieved successfully',
  })
  async getVideoAnalytics(
    @Param('playbackId') playbackId: string,
    @Query('courseId') courseId: string,
    @Query('lessonSlug') lessonSlug: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!courseId || !lessonSlug) {
      throw new BadRequestException(
        'Missing required query parameters: courseId, lessonSlug',
      );
    }

    const analytics = await this.unifiedProgressService.getVideoAnalytics(
      courseId,
      lessonSlug,
      playbackId,
    );

    return analytics;
  }

  @Get('video/bookmark/:playbackId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get video bookmark',
    description: 'Get the last watched position for a video',
  })
  @ApiParam({
    name: 'playbackId',
    description: 'Mux video playback ID',
    example: 'vD12345',
  })
  @ApiQuery({
    name: 'courseId',
    required: true,
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'lessonSlug',
    required: true,
    description: 'Lesson slug',
    example: 'lesson-1-js-overview',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Video bookmark retrieved successfully',
  })
  async getVideoBookmark(
    @Param('playbackId') playbackId: string,
    @Query('courseId') courseId: string,
    @Query('lessonSlug') lessonSlug: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!courseId || !lessonSlug) {
      throw new BadRequestException(
        'Missing required query parameters: courseId, lessonSlug',
      );
    }

    const bookmark = await this.unifiedProgressService.getVideoBookmark(
      userId,
      courseId,
      lessonSlug,
      playbackId,
    );

    if (!bookmark) {
      return null;
    }

    return {
      ...bookmark,
      progressPercentage: (bookmark.currentTime / bookmark.duration) * 100,
    };
  }

  @Put('video/bookmark')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Set video bookmark',
    description: 'Set a bookmark/resume position for a video',
  })
  @ApiBody({
    type: SetVideoBookmarkDto,
    description: 'Video bookmark data',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Video bookmark set successfully',
  })
  async setVideoBookmark(
    @Body() dto: SetVideoBookmarkDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    if (!dto.courseId || !dto.lessonSlug || !dto.playbackId) {
      throw new BadRequestException(
        'Missing required fields: courseId, lessonSlug, playbackId',
      );
    }

    if (dto.currentTime < 0 || dto.duration <= 0) {
      throw new BadRequestException('Invalid time values');
    }

    await this.unifiedProgressService.setVideoBookmark(
      userId,
      dto.courseId,
      dto.lessonSlug,
      dto.moduleSlug,
      dto.playbackId,
      dto.currentTime,
      dto.duration,
    );

    return {
      currentTime: dto.currentTime,
      duration: dto.duration,
      progressPercentage: (dto.currentTime / dto.duration) * 100,
    };
  }

  @Get('sessions/active')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get active SCORM sessions',
    description: 'Get all active SCORM sessions for the authenticated user',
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

    const activeSessions =
      await this.unifiedProgressService.getActiveScormSessions(
        userId,
        courseId,
      );

    return {
      sessions: activeSessions,
      count: activeSessions.length,
    };
  }

  @Get('debug/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test unified progress endpoint',
    description:
      'Simple test endpoint to verify the unified progress API is working',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API is working correctly',
  })
  async testEndpoint() {
    return {
      message: 'Unified Progress Tracking API is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
      features: [
        'Unified course progress tracking',
        'Real-time video progress tracking',
        'Lesson progress management',
        'SCORM session integration',
        'Video bookmark management',
        'Analytics and insights',
        'Single table architecture',
      ],
    };
  }
}
