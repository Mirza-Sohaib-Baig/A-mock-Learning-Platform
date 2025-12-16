import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
  Res,
} from '@nestjs/common';
import { Response } from 'express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { Logger } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { USER_PERMISSIONS, COURSE_PERMISSIONS, ASSESSMENT_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { RQResilienceService } from '../services/rq-resilience.service';
import { CreateAssessmentDto } from '../dto/create-assessment.dto';
import { UpdateAssessmentDto } from '../dto/update-assessment.dto';
import { CreateSectionDto } from '../dto/create-section.dto';
import { UpdateSectionDto } from '../dto/update-section.dto';
import { ReorderSectionsDto } from '../dto/reorder-sections.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { UpdateQuestionDto } from '../dto/update-question.dto';
import { ReorderQuestionsDto } from '../dto/reorder-questions.dto';
import { SubmitAnswerDto } from '../dto/submit-answer.dto';
import { SetCareerStageDto } from '../dto/set-career-stage.dto';
import { AssessmentResultsDto } from '../dto/assessment-results.dto';

@ApiTags('RQ Resilience')
@Controller('rq-resilience')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class RQResilienceController {
  private readonly logger = new Logger(RQResilienceController.name);

  constructor(private readonly rqResilienceService: RQResilienceService) {}

  // ==================== Assessment Endpoints ====================

  @Post('assessments')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_CREATE, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new RQ resilience assessment' })
  @ApiResponse({ status: 201, description: 'Assessment created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async createAssessment(
    @Body() createAssessmentDto: CreateAssessmentDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.createAssessment(
      createAssessmentDto,
      req.user.userId,
      req.user,
    );
  }

  @Get('assessments')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, COURSE_PERMISSIONS.ASSESSMENT_VIEW)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all RQ resilience assessments' })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number',
    example: 1,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Items per page',
    example: 10,
  })
  @ApiQuery({ name: 'search', required: false, description: 'Search term' })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status',
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Assessments retrieved successfully',
  })
  async findAllAssessments(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('status') status?: string,
    @Query('courseId') courseId?: string,
    @Request() req?: any,
  ) {
    return this.rqResilienceService.findAllAssessments(
      { page, limit, search, status, courseId },
      req?.user,
    );
  }

  @Get('assessments/:id')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a specific RQ resilience assessment' })
  @ApiResponse({
    status: 200,
    description: 'Assessment retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  async findAssessmentById(@Param('id') id: string, @Request() req: any) {
    return this.rqResilienceService.findAssessmentById(id, req.user);
  }

  @Patch('assessments/:id')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update an RQ resilience assessment' })
  @ApiResponse({ status: 200, description: 'Assessment updated successfully' })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  @ApiResponse({
    status: 400,
    description: 'Cannot update published assessment',
  })
  async updateAssessment(
    @Param('id') id: string,
    @Body() updateAssessmentDto: UpdateAssessmentDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.updateAssessment(
      id,
      updateAssessmentDto,
      req.user,
    );
  }

  @Delete('assessments/:id')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an RQ resilience assessment' })
  @ApiResponse({ status: 204, description: 'Assessment deleted successfully' })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  @ApiResponse({
    status: 400,
    description: 'Cannot delete published assessment',
  })
  async deleteAssessment(@Param('id') id: string, @Request() req: any) {
    await this.rqResilienceService.deleteAssessment(id, req.user);
  }

  @Post('assessments/:id/publish')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Publish an RQ resilience assessment' })
  @ApiResponse({
    status: 200,
    description: 'Assessment published successfully',
  })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  @ApiResponse({ status: 400, description: 'Assessment validation failed' })
  async publishAssessment(@Param('id') id: string, @Request() req: any) {
    return this.rqResilienceService.publishAssessment(id, req.user);
  }

  @Get('assessments/:id/preview')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Preview an RQ resilience assessment' })
  @ApiResponse({
    status: 200,
    description: 'Assessment preview retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  async previewAssessment(@Param('id') id: string, @Request() req: any) {
    return this.rqResilienceService.findAssessmentById(id, req.user);
  }

  // ==================== Section Endpoints ====================

  @Post('assessments/:assessmentId/sections')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a section to an assessment' })
  @ApiResponse({ status: 201, description: 'Section created successfully' })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  async createSection(
    @Param('assessmentId') assessmentId: string,
    @Body() createSectionDto: CreateSectionDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.createSection(
      assessmentId,
      createSectionDto,
      req.user,
    );
  }

  @Patch('sections/:sectionId')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a section' })
  @ApiResponse({ status: 200, description: 'Section updated successfully' })
  @ApiResponse({ status: 404, description: 'Section not found' })
  async updateSection(
    @Param('sectionId') sectionId: string,
    @Body() updateSectionDto: UpdateSectionDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.updateSection(
      sectionId,
      updateSectionDto,
      req.user,
    );
  }

  @Delete('sections/:sectionId')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a section' })
  @ApiResponse({ status: 204, description: 'Section deleted successfully' })
  @ApiResponse({ status: 404, description: 'Section not found' })
  async deleteSection(
    @Param('sectionId') sectionId: string,
    @Request() req: any,
  ) {
    await this.rqResilienceService.deleteSection(sectionId, req.user);
  }

  @Patch('assessments/:assessmentId/sections/reorder')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder sections within an assessment' })
  @ApiResponse({ status: 200, description: 'Sections reordered successfully' })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  async reorderSections(
    @Param('assessmentId') assessmentId: string,
    @Body() reorderSectionsDto: ReorderSectionsDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.reorderSections(
      assessmentId,
      reorderSectionsDto,
      req.user,
    );
  }

  // ==================== Question Endpoints ====================

  @Post('sections/:sectionId/questions')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Add a question to a section' })
  @ApiResponse({ status: 201, description: 'Question created successfully' })
  @ApiResponse({ status: 404, description: 'Section not found' })
  async createQuestion(
    @Param('sectionId') sectionId: string,
    @Body() createQuestionDto: CreateQuestionDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.createQuestion(
      sectionId,
      createQuestionDto,
      req.user,
    );
  }

  @Patch('questions/:questionId')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update a question' })
  @ApiResponse({ status: 200, description: 'Question updated successfully' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async updateQuestion(
    @Param('questionId') questionId: string,
    @Body() updateQuestionDto: UpdateQuestionDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.updateQuestion(
      questionId,
      updateQuestionDto,
      req.user,
    );
  }

  @Delete('questions/:questionId')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a question' })
  @ApiResponse({ status: 204, description: 'Question deleted successfully' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async deleteQuestion(
    @Param('questionId') questionId: string,
    @Request() req: any,
  ) {
    await this.rqResilienceService.deleteQuestion(questionId, req.user);
  }

  @Patch('sections/:sectionId/questions/reorder')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT, USER_PERMISSIONS.ACCOUNT_EDIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reorder questions within a section' })
  @ApiResponse({ status: 200, description: 'Questions reordered successfully' })
  @ApiResponse({ status: 404, description: 'Section not found' })
  async reorderQuestions(
    @Param('sectionId') sectionId: string,
    @Body() reorderDto: ReorderQuestionsDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.reorderQuestions(
      sectionId,
      reorderDto,
      req.user,
    );
  }

  // ==================== Learner Response Endpoints ====================

  @Post('assessments/:assessmentId/start')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Start an assessment (for learners)' })
  @ApiResponse({ status: 201, description: 'Assessment started successfully' })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  @ApiResponse({ status: 400, description: 'Assessment not published' })
  async startAssessment(
    @Param('assessmentId') assessmentId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.startAssessment(
      assessmentId,
      req.user.userId,
    );
  }

  @Post('responses/:responseId/career-stage')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set career stage for an assessment response' })
  @ApiResponse({ status: 200, description: 'Career stage set successfully' })
  @ApiResponse({ status: 404, description: 'Response not found' })
  @ApiResponse({
    status: 400,
    description: 'Cannot change career stage after submission',
  })
  async setCareerStage(
    @Param('responseId') responseId: string,
    @Body() setCareerStageDto: SetCareerStageDto,
    @Request() req: any,
  ) {
    return this.rqResilienceService.setCareerStage(
      responseId,
      req.user.userId,
      setCareerStageDto,
    );
  }

  @Post('responses/:responseId/answers')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Save answers to an assessment' })
  @ApiResponse({ status: 200, description: 'Answers saved successfully' })
  @ApiResponse({ status: 404, description: 'Response not found' })
  @ApiResponse({ status: 400, description: 'Assessment already submitted' })
  async saveAnswers(
    @Param('responseId') responseId: string,
    @Body() body: { answers: SubmitAnswerDto[]; currentQuestionIndex?: number },
    @Request() req: any,
  ) {
    return this.rqResilienceService.saveAnswers(
      responseId,
      body.answers,
      req.user.userId,
      body.currentQuestionIndex,
    );
  }

  @Post('responses/:responseId/submit')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit an assessment' })
  @ApiResponse({
    status: 200,
    description: 'Assessment submitted successfully',
  })
  @ApiResponse({ status: 404, description: 'Response not found' })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or already submitted',
  })
  async submitAssessment(
    @Param('responseId') responseId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.submitAssessment(
      responseId,
      req.user.userId,
    );
  }

  @Get('responses/:responseId')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get a response with answers' })
  @ApiResponse({ status: 200, description: 'Response retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Response not found' })
  async getResponse(
    @Param('responseId') responseId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.getResponse(responseId, req.user.userId);
  }

  // ==================== Learner-Specific Endpoints ====================

  @Get('learner/assessments')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Get available assessments for learners (filtered by organization)',
  })
  @ApiResponse({
    status: 200,
    description: 'Assessments retrieved successfully',
  })
  async getAvailableAssessments(@Request() req: any) {
    return this.rqResilienceService.getAvailableAssessmentsForLearner(
      req.user.userId,
      req.user,
    );
  }

  @Get('learner/assessments/:assessmentId/overview')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get assessment overview (RQ model description)' })
  @ApiResponse({
    status: 200,
    description: 'Assessment overview retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Assessment not found' })
  async getAssessmentOverview(
    @Param('assessmentId') assessmentId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.getAssessmentOverview(
      assessmentId,
      req.user.userId,
      req.user,
    );
  }

  @Get('learner/assessments/:assessmentId/response')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Check if user has a response for an assessment (completed or in-progress)',
  })
  @ApiResponse({
    status: 200,
    description: 'User response status retrieved successfully',
  })
  async getUserResponseForAssessment(
    @Param('assessmentId') assessmentId: string,
    @Request() req: any,
  ) {
    const response =
      await this.rqResilienceService.getUserResponseForAssessment(
        assessmentId,
        req.user.userId,
      );
    return {
      hasResponse: !!response,
      response: response
        ? {
            responseId: response.responseId,
            status: response.status,
            startedAt: response.startedAt,
            submittedAt: response.submittedAt,
            careerStage: response.careerStage,
            hasAnswers: response.answers && response.answers.length > 0,
            answerCount: response.answers ? response.answers.length : 0,
            isCompleted: response.status === 'completed',
          }
        : null,
    };
  }

  @Get('learner/responses/:responseId/questions')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get questions with progress for learner' })
  @ApiResponse({ status: 200, description: 'Questions retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Response not found' })
  async getQuestionsWithProgress(
    @Param('responseId') responseId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.getQuestionsWithProgress(
      responseId,
      req.user.userId,
      req.user,
    );
  }

  @Get('learner/responses/:responseId/results')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get assessment results with domain breakdown' })
  @ApiResponse({
    status: 200,
    description: 'Results retrieved successfully',
    type: AssessmentResultsDto,
  })
  @ApiResponse({ status: 404, description: 'Response not found' })
  @ApiResponse({ status: 400, description: 'Assessment not completed' })
  async getAssessmentResults(
    @Param('responseId') responseId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.getAssessmentResults(
      responseId,
      req.user.userId,
      req.user,
    );
  }

  @Get('learner/responses/:responseId/scores')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Get domain scores for a completed assessment (same format as submit response)',
  })
  @ApiResponse({ status: 200, description: 'Scores retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Response not found' })
  @ApiResponse({ status: 400, description: 'Assessment not completed' })
  async getAssessmentScores(
    @Param('responseId') responseId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.getAssessmentScores(
      responseId,
      req.user.userId,
      req.user,
    );
  }

  @Get('learner/responses/:responseId/questions-with-answers')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Get all questions with their answers grouped by sections with scores',
  })
  @ApiResponse({
    status: 200,
    description: 'Questions with answers retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Response not found' })
  async getQuestionsWithAnswers(
    @Param('responseId') responseId: string,
    @Request() req: any,
  ) {
    return this.rqResilienceService.getQuestionsWithAnswers(
      responseId,
      req.user.userId,
      req.user,
    );
  }

  @Get('learner/responses/:responseId/pdf')
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW, ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Generate PDF report for assessment response' })
  @ApiResponse({
    status: 200,
    description: 'PDF generated successfully',
    headers: {
      'Content-Type': { description: 'application/pdf' },
      'Content-Disposition': { description: 'attachment; filename="rq-assessment-report.pdf"' },
    },
  })
  @ApiResponse({ status: 404, description: 'Response not found' })
  async generatePDF(@Param('responseId') responseId: string, @Request() req: any, @Res() res: Response) {
    try {
      const pdfBuffer = await this.rqResilienceService.generatePDF(responseId, req.user.userId, req.user);

      res.set({
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="rq-assessment-report-${responseId}.pdf"`,
        'Content-Length': pdfBuffer.length.toString(),
      });

      res.send(pdfBuffer);
    } catch (error) {
      this.logger.error(`Failed to generate PDF: ${error.message}`, error.stack);
      res.status(500).json({
        error: 'Failed to generate PDF',
        message: error.message,
      });
    }
  }
}
