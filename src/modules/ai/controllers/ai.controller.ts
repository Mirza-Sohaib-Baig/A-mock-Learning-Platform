import {
  Controller,
  Post,
  Body,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Get,
  ValidationPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiBody,
  ApiUnauthorizedResponse,
  ApiTooManyRequestsResponse,
  ApiInternalServerErrorResponse,
} from '@nestjs/swagger';
import { Throttle, ThrottlerGuard } from '@nestjs/throttler';
import { AiService } from '../services/ai.service';
import {
  GenerateQuestionsDto,
  GenerateQuestionsResponseDto,
  QuestionSuggestionDto,
} from '../dto/generate-questions.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';

@ApiTags('AI Question Generation')
@Controller('ai')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
@ApiBearerAuth()
export class AiController {
  constructor(private readonly aiService: AiService) {}

  @Post('generate-questions')
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { ttl: 60000, limit: 10 } }) // 10 requests per minute
  @ApiOperation({
    summary: 'Generate AI-powered question suggestions',
    description: 'Generate relevant questions for a course using OpenAI API. Rate limited to 10 requests per minute.',
  })
  @ApiBody({
    type: GenerateQuestionsDto,
    description: 'Question generation parameters',
    examples: {
      multipleChoice: {
        summary: 'Multiple Choice Questions',
        value: {
          courseName: 'CS101 - Introduction to Computer Science',
          courseId: '550e8400-e29b-41d4-a716-446655440000',
          questionType: 'multiple_choice',
          difficulty: 'medium',
          category: 'programming',
          numberOfQuestions: 3,
        },
      },
      essay: {
        summary: 'Essay Questions',
        value: {
          courseName: 'ENG201 - Advanced Writing',
          courseId: '660e8400-e29b-41d4-a716-446655440001',
          questionType: 'essay',
          difficulty: 'hard',
          category: 'literature',
          numberOfQuestions: 2,
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Questions generated successfully',
    type: GenerateQuestionsResponseDto,
    examples: {
      multipleChoice: {
        summary: 'Multiple Choice Response',
        value: {
          suggestions: [
            {
              question: 'What is the primary purpose of CS101 - Introduction to Computer Science?',
              options: {
                A: 'To teach basic concepts',
                B: 'To provide advanced knowledge',
                C: 'To prepare for exams',
                D: 'To develop practical skills',
              },
              correctAnswer: 'A',
              explanation: 'This course focuses on fundamental concepts and principles.',
              difficulty: 'easy',
              category: 'general',
            },
            {
              question: 'Which programming paradigm emphasizes data and functions that operate on that data?',
              options: {
                A: 'Procedural programming',
                B: 'Object-oriented programming',
                C: 'Functional programming',
                D: 'Event-driven programming',
              },
              correctAnswer: 'B',
              explanation: 'Object-oriented programming organizes code around objects that contain data and code.',
              difficulty: 'medium',
              category: 'programming',
            },
          ],
          totalGenerated: 2,
        },
      },
    },
  })
  @ApiUnauthorizedResponse({
    description: 'Unauthorized - Invalid or missing JWT token',
  })
  @ApiTooManyRequestsResponse({
    description: 'Too Many Requests - Rate limit exceeded (10 requests per minute)',
  })
  @ApiInternalServerErrorResponse({
    description: 'Internal Server Error - OpenAI API error or processing failure',
  })
  async generateQuestions(
    @Body(new ValidationPipe({ transform: true })) dto: GenerateQuestionsDto,
    @Request() req: any,
  ): Promise<GenerateQuestionsResponseDto> {
    const userId = req.user?.userId;
    
    if (!userId) {
      throw new Error('User ID not found in request');
    }

    const suggestions = await this.aiService.generateQuestions(dto, userId);

    return {
      suggestions,
      totalGenerated: suggestions.length,
    };
  }

  @Get('health')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'AI Service Health Check',
    description: 'Check if the AI service is properly configured and healthy',
  })
  @ApiResponse({
    status: 200,
    description: 'Health check response',
    schema: {
      type: 'object',
      properties: {
        status: {
          type: 'string',
          example: 'healthy',
        },
        openaiConfigured: {
          type: 'boolean',
          example: true,
        },
      },
    },
  })
  async healthCheck() {
    return await this.aiService.healthCheck();
  }
} 