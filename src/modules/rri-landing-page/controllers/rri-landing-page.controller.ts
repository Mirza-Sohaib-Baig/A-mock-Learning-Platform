import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  BadRequestException,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBody,
} from '@nestjs/swagger';
import { Public } from '../../../common/decorators/public.decorator';
import { RriLandingPageService } from '../services/rri-landing-page.service';
import {
  LandingPageAssessmentsResponseDto,
} from '../dto/landing-page-assessment.dto';
import { RequestAccessCodeDto } from '../dto/request-access-code.dto';
import { VerifyAccessCodeDto } from '../dto/verify-access-code.dto';
import {
  RequestAccessCodeResponseDto,
  VerifyAccessCodeResponseDto,
} from '../dto/access-code-response.dto';
import { AssessmentQuestionsResponseDto } from '../dto/assessment-questions.dto';

@ApiTags('RRI Landing Page')
@Controller('rri-landing')
export class RriLandingPageController {
  constructor(
    private readonly rriLandingPageService: RriLandingPageService,
  ) {}

  @Get('assessments')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get active assessments for RRI landing page',
    description:
      'Public endpoint to get all assessments that are active on the website. No authentication required.',
  })
  @ApiResponse({
    status: 200,
    description: 'Active assessments retrieved successfully',
    type: LandingPageAssessmentsResponseDto,
  })
  async getActiveAssessments(): Promise<LandingPageAssessmentsResponseDto> {
    const assessments = await this.rriLandingPageService.getActiveAssessments();

    return {
      assessments,
      total: assessments.length,
    };
  }

  @Post('request-code')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request access code via email',
    description:
      'Public endpoint to request a 6-digit access code via email. The code will be sent to the provided email address.',
  })
  @ApiBody({ type: RequestAccessCodeDto })
  @ApiResponse({
    status: 200,
    description: 'Access code sent successfully',
    type: RequestAccessCodeResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid email format or missing required fields',
  })
  @ApiResponse({
    status: 404,
    description: 'Assessment not found or not available',
  })
  @ApiResponse({
    status: 429,
    description: 'Rate limit exceeded (1 request per minute per email)',
  })
  @ApiResponse({
    status: 500,
    description: 'Server error occurred while sending email',
  })
  async requestAccessCode(
    @Body() requestAccessCodeDto: RequestAccessCodeDto,
  ): Promise<RequestAccessCodeResponseDto> {
    try {
      await this.rriLandingPageService.requestAccessCode(
        requestAccessCodeDto.email,
        requestAccessCodeDto.assessmentId,
      );

      return {
        success: true,
        message: 'Access code has been sent to your email',
      };
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to send access code');
    }
  }

  @Post('verify-code')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify access code',
    description:
      'Public endpoint to verify the 6-digit access code. Returns an access token and redirect URL upon successful verification.',
  })
  @ApiBody({ type: VerifyAccessCodeDto })
  @ApiResponse({
    status: 200,
    description: 'Access code verified successfully',
    type: VerifyAccessCodeResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid code format or missing required fields',
  })
  @ApiResponse({
    status: 401,
    description: 'Invalid or expired code',
  })
  @ApiResponse({
    status: 500,
    description: 'Server error occurred while verifying code',
  })
  async verifyAccessCode(
    @Body() verifyAccessCodeDto: VerifyAccessCodeDto,
  ): Promise<VerifyAccessCodeResponseDto> {
    try {
      const result = await this.rriLandingPageService.verifyAccessCode(
        verifyAccessCodeDto.email,
        verifyAccessCodeDto.code,
        verifyAccessCodeDto.assessmentId,
      );

      return {
        success: true,
        ...result,
      };
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to verify access code');
    }
  }

  @Get('assessments/:assessmentId/questions')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get assessment with sections and questions',
    description:
      'Public endpoint to get assessment details with all sections and questions ordered by order field. No authentication required.',
  })
  @ApiResponse({
    status: 200,
    description: 'Assessment with questions retrieved successfully',
    type: AssessmentQuestionsResponseDto,
  })
  @ApiResponse({
    status: 404,
    description: 'Assessment not found or not available',
  })
  async getAssessmentWithQuestions(
    @Param('assessmentId') assessmentId: string,
  ): Promise<AssessmentQuestionsResponseDto> {
    try {
      return await this.rriLandingPageService.getAssessmentWithQuestions(
        assessmentId,
      );
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to retrieve assessment with questions');
    }
  }
}

