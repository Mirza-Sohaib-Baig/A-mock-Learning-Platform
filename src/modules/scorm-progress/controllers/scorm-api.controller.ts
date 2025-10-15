import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  UseGuards,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  Req,
  Res,
  Headers,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
  ApiHeader,
} from '@nestjs/swagger';
import {
  Request as ExpressRequest,
  Response as ExpressResponse,
} from 'express';
import { ScormApiService } from '../services/scorm-api.service';
import { ScormApiRequestDto, ScormApiResponseDto } from '../dto/scorm-api.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';

interface AuthenticatedRequest extends ExpressRequest {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('SCORM API')
@Controller('scorm-api')
export class ScormApiController {
  constructor(private readonly scormApiService: ScormApiService) {}

  /**
   * Standard SCORM API endpoint
   * This endpoint handles all SCORM API calls from SCOs
   */
  @Post()
  @Public() // SCORM content may not have authentication headers
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'SCORM API endpoint',
    description:
      'Standard SCORM API endpoint for communication between SCOs and LMS',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM API response',
    type: ScormApiResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid SCORM API request',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  async scormApi(
    @Body() request: ScormApiRequestDto,
    @Req() req: AuthenticatedRequest,
    @Res() res: ExpressResponse,
    @Headers('authorization') authHeader?: string,
  ) {
    // Extract user ID from JWT token if present
    let userId: string | null = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        // In a real implementation, you would decode the JWT token here
        // For now, we'll extract from the request body or query params
        userId = request.metadata?.userId || (req.query.userId as string);
      } catch (error) {
        // Token is invalid, but we'll continue without authentication
        // SCORM content might not always send proper auth headers
      }
    }

    // If no user ID from auth, try to get from request
    if (!userId) {
      userId = request.metadata?.userId || (req.query.userId as string);
    }

    if (!userId) {
      return res.status(HttpStatus.UNAUTHORIZED).json({
        result: 'false',
        errorCode: '401',
        errorString: 'User not authenticated',
        diagnostic: 'User ID is required for SCORM API calls',
      });
    }

    try {
      const response = await this.scormApiService.processScormApiRequest(
        userId,
        request,
      );

      // Set proper headers for SCORM API response
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization',
      );

      return res.json(response);
    } catch (error) {
      return res.status(HttpStatus.BAD_REQUEST).json({
        result: 'false',
        errorCode: '101',
        errorString: 'General Exception',
        diagnostic: error.message,
      });
    }
  }

  /**
   * SCORM API endpoint with authentication
   * This endpoint requires JWT authentication
   */
  @Post('authenticated')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Authenticated SCORM API endpoint',
    description: 'SCORM API endpoint with JWT authentication',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM API response',
    type: ScormApiResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  async scormApiAuthenticated(
    @Body() request: ScormApiRequestDto,
    @Req() req: AuthenticatedRequest,
  ): Promise<ScormApiResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return await this.scormApiService.processScormApiRequest(userId, request);
  }

  /**
   * SCORM API endpoint for GET requests (for debugging)
   */
  @Get()
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'SCORM API GET endpoint',
    description: 'SCORM API endpoint for GET requests (useful for debugging)',
  })
  @ApiQuery({
    name: 'method',
    description: 'SCORM API method',
    example: 'LMSInitialize',
  })
  @ApiQuery({
    name: 'parameter',
    description: 'SCORM API parameter',
    required: false,
    example: 'cmi.core.lesson_status',
  })
  @ApiQuery({
    name: 'value',
    description: 'SCORM API value',
    required: false,
    example: 'completed',
  })
  @ApiQuery({
    name: 'userId',
    description: 'User ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'courseId',
    description: 'Course ID',
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiQuery({
    name: 'scoId',
    description: 'SCO ID',
    required: false,
    example: 'sco_lesson_1',
  })
  @ApiQuery({
    name: 'sessionId',
    description: 'Session ID',
    required: false,
    example: '550e8400-e29b-41d4-a716-446655440001',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM API response',
    type: ScormApiResponseDto,
  })
  async scormApiGet(
    @Query('method') method: string,
    @Query('parameter') parameter?: string,
    @Query('value') value?: string,
    @Query('userId') userId?: string,
    @Query('courseId') courseId?: string,
    @Query('scoId') scoId?: string,
    @Query('sessionId') sessionId?: string,
  ): Promise<ScormApiResponseDto> {
    if (!method) {
      return {
        result: 'false',
        errorCode: '201',
        errorString: 'Invalid argument error',
        diagnostic: 'Method parameter is required',
      };
    }

    if (!userId) {
      return {
        result: 'false',
        errorCode: '401',
        errorString: 'User not authenticated',
        diagnostic: 'User ID is required',
      };
    }

    const request: ScormApiRequestDto = {
      method,
      parameter,
      value,
      courseId,
      scoId,
      sessionId,
      metadata: {
        userId,
      },
    };

    return await this.scormApiService.processScormApiRequest(userId, request);
  }

  /**
   * SCORM API test endpoint
   */
  @Get('test')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'SCORM API test endpoint',
    description: 'Test endpoint to verify SCORM API is working',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM API test response',
  })
  async testScormApi() {
    return {
      message: 'SCORM API is working!',
      timestamp: new Date().toISOString(),
      status: 'success',
      supportedMethods: [
        'LMSInitialize',
        'LMSFinish',
        'LMSGetValue',
        'LMSSetValue',
        'LMSCommit',
        'LMSGetLastError',
        'LMSGetErrorString',
        'LMSGetDiagnostic',
      ],
      apiVersion: '1.2',
      compliance: 'SCORM 1.2 and 2004',
    };
  }

  /**
   * SCORM API documentation endpoint
   */
  @Get('docs')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'SCORM API documentation',
    description: 'Documentation for SCORM API usage',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'SCORM API documentation',
  })
  async scormApiDocs() {
    return {
      title: 'SCORM API Documentation',
      version: '1.2',
      description: 'Standard SCORM API implementation for Stellar LMS',
      endpoints: {
        'POST /api/scorm-api': {
          description: 'Main SCORM API endpoint (no auth required)',
          contentType: 'application/json',
          parameters: {
            method: 'SCORM API method name',
            parameter: 'CMI parameter (for GetValue/SetValue)',
            value: 'CMI value (for SetValue)',
            courseId: 'Course ID (for Initialize)',
            scoId: 'SCO ID (for Initialize)',
            sessionId: 'Session ID (for existing sessions)',
            metadata: 'Additional metadata including userId',
          },
        },
        'POST /api/scorm-api/authenticated': {
          description: 'Authenticated SCORM API endpoint',
          contentType: 'application/json',
          authentication: 'Bearer JWT token required',
        },
        'GET /api/scorm-api': {
          description: 'SCORM API endpoint for GET requests (debugging)',
          parameters: 'Query parameters for method, parameter, value, etc.',
        },
      },
      supportedMethods: {
        LMSInitialize: 'Initialize a SCORM session',
        LMSFinish: 'Terminate a SCORM session',
        LMSGetValue: 'Get a value from CMI data model',
        LMSSetValue: 'Set a value in CMI data model',
        LMSCommit: 'Commit current session data',
        LMSGetLastError: 'Get the last error code',
        LMSGetErrorString: 'Get error string for error code',
        LMSGetDiagnostic: 'Get diagnostic information',
      },
      cmiDataModel: {
        core: {
          student_id: 'Student identifier',
          student_name: 'Student name',
          lesson_location: 'Current location in lesson',
          credit: 'Credit mode (credit/no-credit)',
          lesson_status: 'Lesson completion status',
          entry: 'Entry mode (ab-initio/resume)',
          score_raw: 'Raw score',
          score_max: 'Maximum possible score',
          score_min: 'Minimum possible score',
          total_time: 'Total time spent',
          lesson_mode: 'Lesson mode (normal/browse/review)',
          exit: 'Exit mode',
          session_time: 'Current session time',
          suspend_data: 'Suspend data for resuming',
          launch_data: 'Launch data',
          comments: 'Comments from learner',
          comments_from_lms: 'Comments from LMS',
        },
        student_data: {
          mastery_score: 'Mastery score threshold',
          max_time_allowed: 'Maximum time allowed',
          time_limit_action: 'Action when time limit exceeded',
        },
        student_preference: {
          audio: 'Audio level preference',
          language: 'Language preference',
          delivery_speed: 'Delivery speed preference',
          audio_captioning: 'Audio captioning preference',
        },
        interactions: 'Learner interactions data',
        objectives: 'Learning objectives data',
      },
      errorCodes: {
        '0': 'No error',
        '101': 'General Exception',
        '201': 'Invalid argument error',
        '202': 'Element cannot have children',
        '203': 'Element not an array - cannot have count',
        '301': 'Not initialized',
        '401': 'Not implemented',
        '402': 'Invalid set value, element is a keyword',
        '403': 'Element is read only',
        '404': 'Element is write only',
        '405': 'Incorrect Data Type',
      },
      examples: {
        initialize: {
          method: 'LMSInitialize',
          courseId: 'course-123',
          scoId: 'sco-1',
          metadata: { userId: 'user-123' },
        },
        getValue: {
          method: 'LMSGetValue',
          parameter: 'cmi.core.lesson_status',
          sessionId: 'session-123',
          metadata: { userId: 'user-123' },
        },
        setValue: {
          method: 'LMSSetValue',
          parameter: 'cmi.core.lesson_status',
          value: 'completed',
          sessionId: 'session-123',
          metadata: { userId: 'user-123' },
        },
        finish: {
          method: 'LMSFinish',
          sessionId: 'session-123',
          metadata: { userId: 'user-123' },
        },
      },
    };
  }
}
