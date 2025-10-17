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
  Req,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { Request as ExpressRequest } from 'express';
import { ScormContentLauncherService } from '../services/scorm-content-launcher.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('SCORM Content Launcher')
@Controller('scorm-launcher')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ScormLauncherController {
  constructor(
    private readonly scormLauncherService: ScormContentLauncherService,
  ) {}

  @Post('launch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Launch SCORM content',
    description:
      'Launch SCORM content for a user and return launch URL and session information',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM content launched successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or SCO not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  async launchScormContent(
    @Body()
    body: {
      courseId: string;
      scoId: string;
      lessonSlug?: string;
      moduleSlug?: string;
    },
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const launchRequest = {
      courseId: body.courseId,
      scoId: body.scoId,
      userId,
      lessonSlug: body.lessonSlug,
      moduleSlug: body.moduleSlug,
    };

    return await this.scormLauncherService.launchScormContent(launchRequest);
  }

  @Get('courses/:courseId/info')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get SCORM content information',
    description: 'Get information about SCORM content in a course',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM content information retrieved successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course not found',
  })
  async getScormContentInfo(
    @Param('courseId') courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormLauncherService.getScormContentInfo(courseId);
  }

  @Get('courses/:courseId/validate')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Validate SCORM content access',
    description: 'Validate if user can access SCORM content in a course',
  })
  @ApiParam({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM content access validation result',
  })
  async validateScormContentAccess(
    @Param('courseId') courseId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const hasAccess =
      await this.scormLauncherService.validateScormContentAccess(
        courseId,
        userId,
      );

    return {
      hasAccess,
      courseId,
      userId,
      timestamp: new Date().toISOString(),
    };
  }

  @Get('launch-url')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate SCORM launch URL',
    description: 'Generate a launch URL for SCORM content (for testing)',
  })
  @ApiQuery({
    name: 'courseId',
    description: 'Course ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'scoId',
    description: 'SCO ID',
    example: 'sco_lesson_1',
  })
  @ApiQuery({
    name: 'lessonSlug',
    description: 'Lesson slug',
    required: false,
    example: 'lesson-1-js-overview',
  })
  @ApiQuery({
    name: 'moduleSlug',
    description: 'Module slug',
    required: false,
    example: 'module-1-javascript-basics',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM launch URL generated successfully',
  })
  async generateLaunchUrl(
    @Req() req: AuthenticatedRequest,
    @Query('courseId') courseId: string,
    @Query('scoId') scoId: string,
    @Query('lessonSlug') lessonSlug?: string,
    @Query('moduleSlug') moduleSlug?: string,
  ) {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    const launchRequest = {
      courseId,
      scoId,
      userId,
      lessonSlug,
      moduleSlug,
    };

    return await this.scormLauncherService.launchScormContent(launchRequest);
  }

  @Get('test')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Test SCORM launcher',
    description: 'Test endpoint to verify SCORM launcher is working',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM launcher test response',
  })
  async testScormLauncher() {
    return {
      message: 'SCORM Content Launcher is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
      features: [
        'SCORM content launching',
        'Session management',
        'Content validation',
        'Launch URL generation',
        'SCORM API integration',
      ],
      supportedVersions: ['SCORM 1.2', 'SCORM 2004'],
    };
  }
}
