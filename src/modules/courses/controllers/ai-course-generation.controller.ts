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
  HttpCode
} from '@nestjs/common';
import { 
  GenerateCourseContentDto, 
  ModifyCourseContentDto, 
  SaveCourseContentDto,
  GenerateCourseContentResponseDto,
  ModifyCourseContentResponseDto,
  ConversationResponseDto,
  SaveCourseContentResponseDto
} from '../dto/generate-course-content.dto';
import { AiCourseGenerationService } from '../services/ai-course-generation.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';

@Controller('api/courses')
@UseGuards(JwtAuthGuard, RolesGuard)
export class AiCourseGenerationController {
  constructor(
    private readonly aiCourseGenerationService: AiCourseGenerationService,
  ) {}

  @Post('generate-content')
  @Roles(Role.Admin, Role.Editor)
  @HttpCode(HttpStatus.OK)
  async generateCourseContent(
    @Body(ValidationPipe) dto: GenerateCourseContentDto,
    @Request() req: any,
  ): Promise<GenerateCourseContentResponseDto> {
    const result = await this.aiCourseGenerationService.generateCourseContent(dto, req.user.userId, req.user);
    
    return {
      success: true,
      data: result,
    };
  }

  @Post('modify-content')
  @Roles(Role.Admin, Role.Editor)
  @HttpCode(HttpStatus.OK)
  async modifyCourseContent(
    @Body(ValidationPipe) dto: ModifyCourseContentDto,
    @Request() req: any,
  ): Promise<ModifyCourseContentResponseDto> {
    const result = await this.aiCourseGenerationService.modifyCourseContent(dto, req.user.userId);
    
    return {
      success: true,
      data: result,
    };
  }

  @Get('conversation/:conversationId')
  @Roles(Role.Admin, Role.Editor)
  @HttpCode(HttpStatus.OK)
  async getConversation(
    @Param('conversationId') conversationId: string,
    @Request() req: any,
  ): Promise<ConversationResponseDto> {
    const result = await this.aiCourseGenerationService.getConversation(conversationId, req.user.userId);
    
    return {
      success: true,
      data: result,
    };
  }

  @Post(':courseId/save-content')
  @Roles(Role.Admin, Role.Editor)
  @HttpCode(HttpStatus.OK)
  async saveCourseContent(
    @Param('courseId') courseId: string,
    @Body(ValidationPipe) dto: SaveCourseContentDto,
    @Request() req: any,
  ): Promise<SaveCourseContentResponseDto> {
    const result = await this.aiCourseGenerationService.saveCourseContent(courseId, dto, req.user.userId, req.user);
    
    return {
      success: true,
      data: result,
    };
  }
} 