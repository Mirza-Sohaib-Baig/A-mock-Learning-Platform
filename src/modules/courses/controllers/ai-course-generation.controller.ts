import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  UseGuards,
  Request,
  ValidationPipe,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  GenerateCourseContentDto,
  ModifyCourseContentDto,
  SaveCourseContentDto,
  GenerateCourseContentResponseDto,
  ModifyCourseContentResponseDto,
  ConversationResponseDto,
  SaveCourseContentResponseDto,
  UserCourseConversationsResponseDto,
} from '../dto/generate-course-content.dto';
import { AiCourseGenerationService } from '../services/ai-course-generation.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import {
  COURSE_PERMISSIONS,
} from '../../../common/constants/permissions.constants';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
    roles: string[];
  };
}

@Controller('courses/ai')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class AiCourseGenerationController {
  constructor(
    private readonly aiCourseGenerationService: AiCourseGenerationService,
  ) {}

  @Post('generate-content')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_CREATE,
    COURSE_PERMISSIONS.COURSE_EDIT,
    COURSE_PERMISSIONS.CONTENT_CREATE,
  )
  @HttpCode(HttpStatus.OK)
  async generateCourseContent(
    @Body(ValidationPipe) dto: GenerateCourseContentDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<GenerateCourseContentResponseDto> {
    const result = await this.aiCourseGenerationService.generateCourseContent(
      dto,
      req.user.userId,
      req.user,
    );

    return {
      success: true,
      data: result,
    };
  }

  @Post('modify-content')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_CREATE,
    COURSE_PERMISSIONS.COURSE_EDIT,
    COURSE_PERMISSIONS.CONTENT_CREATE,
  )
  @HttpCode(HttpStatus.OK)
  async modifyCourseContent(
    @Body(ValidationPipe) dto: ModifyCourseContentDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<ModifyCourseContentResponseDto> {
    const result = await this.aiCourseGenerationService.modifyCourseContent(
      dto,
      req.user.userId,
    );

    return {
      success: true,
      data: result,
    };
  }

  @Get(':courseId/conversations')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_CREATE,
    COURSE_PERMISSIONS.COURSE_EDIT,
    COURSE_PERMISSIONS.CONTENT_CREATE,
  )
  @HttpCode(HttpStatus.OK)
  async getUserCourseConversations(
    @Param('courseId') courseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<UserCourseConversationsResponseDto> {
    const result =
      await this.aiCourseGenerationService.getUserCourseConversations(
        courseId,
        req.user.userId,
        req.user,
      );

    return {
      success: true,
      data: result,
    };
  }

  @Get('conversation/:conversationId')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_CREATE,
    COURSE_PERMISSIONS.COURSE_EDIT,
    COURSE_PERMISSIONS.CONTENT_CREATE,
  )
  @HttpCode(HttpStatus.OK)
  async getConversation(
    @Param('conversationId') conversationId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<ConversationResponseDto> {
    const result = await this.aiCourseGenerationService.getConversation(
      conversationId,
      req.user.userId,
    );

    return {
      success: true,
      data: result,
    };
  }

  @Post(':courseId/save-content')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_CREATE,
    COURSE_PERMISSIONS.COURSE_EDIT,
    COURSE_PERMISSIONS.CONTENT_CREATE,
  )
  @HttpCode(HttpStatus.OK)
  async saveCourseContent(
    @Param('courseId') courseId: string,
    @Body(ValidationPipe) dto: SaveCourseContentDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<SaveCourseContentResponseDto> {
    const result = await this.aiCourseGenerationService.saveCourseContent(
      courseId,
      dto,
      req.user.userId,
      req.user,
    );

    return {
      success: true,
      data: result,
    };
  }
}
