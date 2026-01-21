import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  HttpCode,
  HttpStatus,
  BadRequestException,
  Res,
  Req,
} from '@nestjs/common';
import { Response, Request } from 'express';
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
import { SubmitAnswerDto } from '../../rq-resilience/dto/submit-answer.dto';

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
    @Req() req: Request,
  ): Promise<RequestAccessCodeResponseDto> {
    try {
      // Get frontend URL from request headers (Origin or Referer)
      // Origin header is more reliable for CORS requests
      let baseUrl = req.get('origin') || req.get('referer');
      
      // If no Origin/Referer, fallback to backend URL
      if (!baseUrl) {
        const protocol = req.protocol || 'http';
        const host = req.get('host') || '';
        baseUrl = `${protocol}://${host}`;
      } else {
        // Remove trailing slash and path from referer if present
        if (baseUrl.includes('/rri-landing')) {
          baseUrl = baseUrl.split('/rri-landing')[0];
        }
        // Remove trailing slash
        baseUrl = baseUrl.replace(/\/$/, '');
      }

      const result = await this.rriLandingPageService.requestAccessCode(
        requestAccessCodeDto.email,
        requestAccessCodeDto.assessmentId,
        baseUrl,
      );

      return {
        success: true,
        message: 'Access code has been sent to your email',
        link: result.link || null,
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

  @Post('external-responses/:responseId/answers')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Save answers for external assessment response',
    description:
      'Public endpoint to save answers for an external assessment response. The responseId should be from rq_external_assessment_response table.',
  })
  @ApiResponse({
    status: 200,
    description: 'Answers saved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Response not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Assessment already submitted or invalid request',
  })
  async saveExternalAnswers(
    @Param('responseId') responseId: string,
    @Body() body: { answers: SubmitAnswerDto[]; currentQuestionIndex?: number },
  ) {
    try {
      const savedAnswers = await this.rriLandingPageService.saveExternalAnswers(
        responseId,
        body.answers,
        body.currentQuestionIndex,
      );

      return {
        success: true,
        message: 'Answers saved successfully',
        answers: savedAnswers,
        count: savedAnswers.length,
      };
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to save answers');
    }
  }

  @Get('external-responses/:responseId/scores')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get domain scores for a completed external assessment',
    description:
      'Public endpoint to get domain scores for a completed external assessment. Returns the same format as the regular assessment scores API. The responseId should be from rq_external_assessment_response table.',
  })
  @ApiResponse({
    status: 200,
    description: 'Assessment scores retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Response not found',
  })
  @ApiResponse({
    status: 400,
    description: 'Assessment not yet completed or results not calculated',
  })
  async getExternalAssessmentScores(
    @Param('responseId') responseId: string,
  ) {
    try {
      return await this.rriLandingPageService.getExternalAssessmentScores(
        responseId,
      );
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to get assessment scores');
    }
  }

  @Get('external-responses/:responseId/questions-with-answers')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all questions with their answers grouped by sections',
    description:
      'Public endpoint to get all questions with their answers grouped by sections with scores. The responseId should be from rq_external_assessment_response table and answers are fetched from rq_external_assessment_answer table.',
  })
  @ApiResponse({
    status: 200,
    description: 'Questions with answers retrieved successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Response not found',
  })
  async getExternalQuestionsWithAnswers(
    @Param('responseId') responseId: string,
  ) {
    try {
      return await this.rriLandingPageService.getExternalQuestionsWithAnswers(
        responseId,
      );
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to get questions with answers');
    }
  }

  @Get('external-responses/:responseId/pdf')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Generate PDF report for external assessment response',
    description:
      'Public endpoint to generate PDF report for an external assessment response. The responseId should be from rq_external_assessment_response table.',
  })
  @ApiResponse({
    status: 200,
    description: 'PDF generated successfully',
    headers: {
      'Content-Type': { description: 'application/pdf' },
      'Content-Disposition': {
        description: 'attachment; filename="rq-assessment-report.pdf"',
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Response not found' })
  async generateExternalPDF(
    @Param('responseId') responseId: string,
    @Res() res: Response,
  ) {
    try {
      const pdfBuffer = await this.rriLandingPageService.generateExternalPDF(
        responseId,
      );

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="rq-external-assessment-report-${responseId}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      });

      res.send(pdfBuffer);
    } catch (error) {
      if (error.status) {
        throw error;
      }
      res.status(500).json({
        error: 'Failed to generate PDF',
        message: error.message,
      });
    }
  }

  @Post('external-responses/:responseId/submit')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Submit an external assessment',
    description:
      'Public endpoint to submit an external assessment. The responseId should be from rq_external_assessment_response table and answers are fetched from rq_external_assessment_answer table.',
  })
  @ApiResponse({
    status: 200,
    description: 'Assessment submitted successfully',
  })
  @ApiResponse({ status: 404, description: 'Response not found' })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or already submitted',
  })
  async submitExternalAssessment(
    @Param('responseId') responseId: string,
    @Req() req: Request,
  ) {
    try {
      // Get frontend URL from request headers (Origin or Referer)
      // Origin header is more reliable for CORS requests
      let baseUrl = req.get('origin') || req.get('referer');
      
      // If no Origin/Referer, fallback to backend URL
      if (!baseUrl) {
        const protocol = req.protocol || 'http';
        const host = req.get('host') || '';
        baseUrl = `${protocol}://${host}`;
      } else {
        // Remove trailing slash and path from referer if present
        if (baseUrl.includes('/rri-landing') || baseUrl.includes('/external-responses')) {
          baseUrl = baseUrl.split('/rri-landing')[0].split('/external-responses')[0];
        }
        // Remove trailing slash
        baseUrl = baseUrl.replace(/\/$/, '');
      }
      
      return await this.rriLandingPageService.submitExternalAssessment(
        responseId,
        baseUrl,
      );
    } catch (error) {
      if (error.status) {
        throw error;
      }
      throw new BadRequestException('Failed to submit assessment');
    }
  }
}

