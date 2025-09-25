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
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import { VideoAnalyticsService, VideoProgressEvent } from '../services/video-analytics.service';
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
  courseId: string;
  lessonSlug: string;
  moduleSlug: string;
  playbackId: string;
  currentTime: number;
  duration: number;
  progressPercentage: number;
  eventType: 'play' | 'pause' | 'seek' | 'complete' | 'progress';
}

export class SetVideoBookmarkDto {
  courseId: string;
  lessonSlug: string;
  moduleSlug: string;
  playbackId: string;
  currentTime: number;
  duration: number;
}

@ApiTags('Video Progress Tracking')
@Controller('video-progress')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class VideoProgressController {
  constructor(private readonly videoAnalyticsService: VideoAnalyticsService) {}

  @Post('track')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Track video progress',
    description: 'Track video viewing progress and update SCORM session data',
  })
  @ApiBody({
    type: TrackVideoProgressDto,
    description: 'Video progress tracking data',
    examples: {
      play: {
        summary: 'Video started playing',
        value: {
          courseId: '550e8400-e29b-41d4-a716-446655440000',
          lessonSlug: 'lesson-1-js-overview',
          moduleSlug: 'module-1-js-basics',
          playbackId: 'vD12345',
          currentTime: 0,
          duration: 360,
          progressPercentage: 0,
          eventType: 'play',
        },
      },
      progress: {
        summary: 'Video progress update',
        value: {
          courseId: '550e8400-e29b-41d4-a716-446655440000',
          lessonSlug: 'lesson-1-js-overview',
          moduleSlug: 'module-1-js-basics',
          playbackId: 'vD12345',
          currentTime: 120,
          duration: 360,
          progressPercentage: 33.33,
          eventType: 'progress',
        },
      },
      complete: {
        summary: 'Video completed',
        value: {
          courseId: '550e8400-e29b-41d4-a716-446655440000',
          lessonSlug: 'lesson-1-js-overview',
          moduleSlug: 'module-1-js-basics',
          playbackId: 'vD12345',
          currentTime: 360,
          duration: 360,
          progressPercentage: 100,
          eventType: 'complete',
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Video progress tracked successfully',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        message: { type: 'string' },
        data: {
          type: 'object',
          properties: {
            progressPercentage: { type: 'number' },
            completionStatus: { type: 'string' },
            engagementScore: { type: 'number' },
          },
        },
      },
    },
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid request data',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  async trackVideoProgress(
    @Body() dto: TrackVideoProgressDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    // Validate required fields
    if (!dto.courseId || !dto.lessonSlug || !dto.playbackId) {
      throw new BadRequestException('Missing required fields: courseId, lessonSlug, playbackId');
    }

    if (dto.currentTime < 0 || dto.duration <= 0) {
      throw new BadRequestException('Invalid time values');
    }

    if (dto.progressPercentage < 0 || dto.progressPercentage > 100) {
      throw new BadRequestException('Progress percentage must be between 0 and 100');
    }

    const progressEvent: VideoProgressEvent = {
      playbackId: dto.playbackId,
      currentTime: dto.currentTime,
      duration: dto.duration,
      progressPercentage: dto.progressPercentage,
      eventType: dto.eventType,
      timestamp: new Date(),
    };

    await this.videoAnalyticsService.trackVideoProgress(
      userId,
      dto.courseId,
      dto.lessonSlug,
      dto.moduleSlug,
      progressEvent,
    );

    return {
      success: true,
      message: 'Video progress tracked successfully',
      data: {
        progressPercentage: dto.progressPercentage,
        completionStatus: dto.progressPercentage >= 95 ? 'completed' : 'in_progress',
        engagementScore: this.calculateEngagementScore(progressEvent),
      },
    };
  }

  @Get('analytics/:playbackId')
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
    schema: {
      type: 'object',
      properties: {
        playbackId: { type: 'string' },
        totalViews: { type: 'number' },
        averageWatchTime: { type: 'number' },
        completionRate: { type: 'number' },
        engagementScore: { type: 'number' },
        dropOffPoints: { type: 'array', items: { type: 'number' } },
      },
    },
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
      throw new BadRequestException('Missing required query parameters: courseId, lessonSlug');
    }

    const analytics = await this.videoAnalyticsService.getVideoAnalytics(
      courseId,
      lessonSlug,
      playbackId,
    );

    return {
      success: true,
      data: analytics,
    };
  }

  @Get('bookmark/:playbackId')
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
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean' },
        data: {
          type: 'object',
          properties: {
            currentTime: { type: 'number' },
            duration: { type: 'number' },
            progressPercentage: { type: 'number' },
          },
        },
      },
    },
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
      throw new BadRequestException('Missing required query parameters: courseId, lessonSlug');
    }

    const bookmark = await this.videoAnalyticsService.getVideoBookmark(
      userId,
      courseId,
      lessonSlug,
      playbackId,
    );

    if (!bookmark) {
      return {
        success: true,
        data: null,
        message: 'No bookmark found for this video',
      };
    }

    return {
      success: true,
      data: {
        ...bookmark,
        progressPercentage: (bookmark.currentTime / bookmark.duration) * 100,
      },
    };
  }

  @Put('bookmark')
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
      throw new BadRequestException('Missing required fields: courseId, lessonSlug, playbackId');
    }

    if (dto.currentTime < 0 || dto.duration <= 0) {
      throw new BadRequestException('Invalid time values');
    }

    await this.videoAnalyticsService.setVideoBookmark(
      userId,
      dto.courseId,
      dto.lessonSlug,
      dto.moduleSlug,
      dto.playbackId,
      dto.currentTime,
      dto.duration,
    );

    return {
      success: true,
      message: 'Video bookmark set successfully',
      data: {
        currentTime: dto.currentTime,
        duration: dto.duration,
        progressPercentage: (dto.currentTime / dto.duration) * 100,
      },
    };
  }

  @Get('debug/test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test video progress endpoint',
    description: 'Simple test endpoint to verify the video progress API is working',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'API is working correctly',
  })
  async testEndpoint() {
    return {
      message: 'Video Progress Tracking API is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
      features: [
        'Real-time video progress tracking',
        'SCORM session integration',
        'Video bookmark management',
        'Analytics and insights',
        'Mux video integration',
      ],
    };
  }

  /**
   * Calculate engagement score based on video interaction
   */
  private calculateEngagementScore(progressEvent: VideoProgressEvent): number {
    let score = 0;
    
    // Base score from progress percentage
    score += progressEvent.progressPercentage * 0.6;
    
    // Bonus for completion
    if (progressEvent.eventType === 'complete') {
      score += 20;
    }
    
    // Bonus for seeking (indicates active engagement)
    if (progressEvent.eventType === 'seek') {
      score += 10;
    }
    
    return Math.min(score, 100);
  }
}
