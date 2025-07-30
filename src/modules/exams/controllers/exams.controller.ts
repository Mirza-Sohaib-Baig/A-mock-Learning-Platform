import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Query,
  Request,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { ExamsService } from '../services/exams.service';
import { CreateExamDto } from '../dto/create-exam.dto';
import { UpdateExamDto } from '../dto/update-exam.dto';
import { CreateQuestionDto } from '../dto/create-question.dto';
import { CreateRubricDto } from '../dto/create-rubric.dto';
import { PublishExamDto } from '../dto/publish-exam.dto';
import { Exam, ExamType } from '../entities/exam.entity';
import { ExamQuestion } from '../entities/exam-question.entity';
import { ExamRubric } from '../entities/exam-rubric.entity';
import { ExamStatus } from '../entities/exam.entity';
import { DuplicateExamDto } from '../dto/duplicate-exam.dto';
import { QuestionType, DifficultyLevel, QuestionCategory } from '../../question-library/entities/question-library.entity';

@ApiTags('Exams')
@Controller('exams')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

  @Get('categories-test')
  @ApiOperation({ 
    summary: 'Get question categories',
    description: 'Get all available question categories from database enum'
  })
  @ApiResponse({ status: 200, description: 'List of question categories' })
  // Using imported QuestionCategory enum
  async getQuestionCategories(): Promise<any> {
    try {
      const categories = Object.entries(QuestionCategory).map(([key, value]) => ({
        key,
        value,
        label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      }));

      return {
        message: 'Question categories retrieved successfully',
        categories
      };
    } catch (error) {
      return {
        message: 'Failed to get categories',
        error: error.message,
        categories: []
      };
    }
  }

  @Get('questions/categories')
  @ApiOperation({ 
    summary: 'Get question categories (original path)',
    description: 'Get all available question categories from database enum'
  })
  @ApiResponse({ status: 200, description: 'List of question categories' })
  // Using imported QuestionCategory enum
  async getQuestionCategoriesOriginal(): Promise<any> {
    try {
      const categories = Object.entries(QuestionCategory).map(([key, value]) => ({
        key,
        value,
        label: key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
      }));

      return categories; // Return just the array for the original path
    } catch (error) {
      return [];
    }
  }

  // Exam Details Tab - CRUD Operations (Same for all exam types)
  @Post()
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Create a new exam',
    description: 'Create exam details for Practicum, Proctored, or Practice Assignment exams'
  })
  @ApiResponse({ status: 201, description: 'Exam created successfully', type: Exam })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Conflict - exam title already exists' })
  async create(@Body() createExamDto: CreateExamDto, @Request() req): Promise<Exam> {
    return this.examsService.create(createExamDto, req.user.userId);
  }

  // Debug endpoint to check database structure
  @Get('practicum/debug/check-fields')
  @ApiOperation({ 
    summary: 'Debug: Check if practicum fields exist in database',
    description: 'Temporary endpoint to verify database structure'
  })
  async checkPracticumFields(): Promise<any> {
    try {
      // Try to query the exam table with practicum fields
      const result = await this.examsService.checkPracticumFields();
      return { success: true, fields: result };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  // Proctored-specific endpoints
  @Post('proctored')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Create a new proctored exam',
    description: 'Create a proctored exam with basic details (Tab 1)'
  })
  @ApiResponse({ status: 201, description: 'Proctored exam created successfully', type: Exam })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Conflict - exam title already exists' })
  async createProctoredExam(@Body() createExamDto: CreateExamDto, @Request() req): Promise<Exam> {
    // Ensure exam type is proctored
    createExamDto.examType = ExamType.PROCTORED;
    return this.examsService.create(createExamDto, req.user.userId);
  }

  @Get('proctored/:examId')
  @ApiOperation({ 
    summary: 'Get proctored exam by ID',
    description: 'Retrieve proctored exam details'
  })
  @ApiResponse({ status: 200, description: 'Proctored exam details' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getProctoredExam(@Param('examId') examId: string): Promise<Exam> {
    return this.examsService.findOne(examId);
  }

  @Patch('proctored/:examId/details')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Update proctored exam details (Tab 1)',
    description: 'Update basic exam configuration for proctored exams'
  })
  @ApiResponse({ status: 200, description: 'Exam details updated successfully', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updateProctoredExamDetails(
    @Param('examId') examId: string,
    @Body() updateExamDto: UpdateExamDto,
  ): Promise<Exam> {
    return this.examsService.update(examId, updateExamDto);
  }

  @Get('proctored/:examId/preview')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Get proctored exam preview (Tab 3)',
    description: 'Get exam summary for preview and validation'
  })
  @ApiResponse({ status: 200, description: 'Exam preview data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getProctoredExamPreview(@Param('examId') examId: string): Promise<any> {
    return this.examsService.getProctoredExamPreview(examId);
  }

  @Post('proctored/:examId/publish')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Publish proctored exam (Tab 3)',
    description: 'Publish the proctored exam'
  })
  @ApiResponse({ status: 200, description: 'Exam published successfully', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async publishProctoredExam(
    @Param('examId') examId: string,
    @Body() publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    return this.examsService.publishExam(examId, publishExamDto);
  }

  @Get('proctored/available')
  @ApiOperation({ 
    summary: 'Get available proctored exams',
    description: 'Get all published proctored exams available to students'
  })
  @ApiResponse({ status: 200, description: 'Available proctored exams' })
  async getAvailableProctoredExams(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('courseId') courseId?: string,
  ): Promise<{ items: Exam[]; total: number }> {
    return this.examsService.findAll({
      page,
      limit,
      examType: ExamType.PROCTORED,
      status: ExamStatus.PUBLISHED,
      courseId,
    });
  }

  @Post('proctored/:examId/start')
  @ApiOperation({ 
    summary: 'Start proctored exam',
    description: 'Start taking a proctored exam (creates an exam instance)'
  })
  @ApiResponse({ status: 201, description: 'Exam started successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async startProctoredExam(
    @Param('examId') examId: string,
    @Request() req,
  ): Promise<any> {
    return this.examsService.startProctoredExam(examId, req.user.userId);
  }

  @Post('proctored/instances/:instanceId/submit')
  @ApiOperation({ 
    summary: 'Submit proctored exam',
    description: 'Submit answers for a proctored exam'
  })
  @ApiResponse({ status: 200, description: 'Exam submitted successfully' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async submitProctoredExam(
    @Param('instanceId') instanceId: string,
    @Body() submissionData: any,
    @Request() req,
  ): Promise<any> {
    return this.examsService.submitProctoredExam(instanceId, submissionData, req.user.userId);
  }

  @Get('proctored/instances/my')
  @ApiOperation({ 
    summary: 'Get my proctored exam instances',
    description: 'Get all proctored exam instances for the current user'
  })
  @ApiResponse({ status: 200, description: 'User proctored exam instances' })
  async getMyProctoredInstances(@Request() req): Promise<any[]> {
    return this.examsService.getMyProctoredInstances(req.user.userId);
  }

  // Practicum-specific endpoints
  @Post('practicum')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Create a new practicum exam',
    description: 'Create a practicum exam with basic details (Tab 1)'
  })
  @ApiResponse({ status: 201, description: 'Practicum exam created successfully', type: Exam })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 409, description: 'Conflict - exam title already exists' })
  async createPracticumExam(@Body() createExamDto: CreateExamDto, @Request() req): Promise<Exam> {
    // Ensure exam type is practicum
    createExamDto.examType = ExamType.PRACTICUM;
    return this.examsService.create(createExamDto, req.user.userId);
  }

  @Get('practicum/:examId/complete')
  @ApiOperation({ 
    summary: 'Get complete practicum exam with all data',
    description: 'Get complete practicum exam including all tab data (details, problem, rubric, preview)'
  })
  @ApiResponse({ status: 200, description: 'Complete exam data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getCompletePracticumExam(@Param('examId') examId: string): Promise<any> {
    return this.examsService.getCompletePracticumExam(examId);
  }

  @Get('practicum/:examId')
  @ApiOperation({ 
    summary: 'Get practicum exam by ID with all tab data',
    description: 'Retrieve complete practicum exam with problem and rubric data'
  })
  @ApiResponse({ status: 200, description: 'Practicum exam details' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getPracticumExam(@Param('examId') examId: string): Promise<Exam> {
    return this.examsService.findOne(examId);
  }

  @Patch('practicum/:examId/details')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Update practicum exam details (Tab 1)',
    description: 'Update basic exam configuration for practicum exams'
  })
  @ApiResponse({ status: 200, description: 'Exam details updated successfully', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updatePracticumExamDetails(
    @Param('examId') examId: string,
    @Body() updateExamDto: UpdateExamDto,
  ): Promise<Exam> {
    return this.examsService.update(examId, updateExamDto);
  }

  @Patch('practicum/:examId/problem')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Update practicum problem definition (Tab 2)',
    description: 'Update the programming problem definition for practicum exams'
  })
  @ApiResponse({ status: 200, description: 'Problem updated successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updatePracticumProblem(
    @Param('examId') examId: string,
    @Body() problemData: any,
  ): Promise<any> {
    return this.examsService.updatePracticumProblem(examId, problemData);
  }

  @Patch('practicum/:examId/rubric')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Update practicum rubric (Tab 3)',
    description: 'Update the grading rubric for practicum exams'
  })
  @ApiResponse({ status: 200, description: 'Rubric updated successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async updatePracticumRubric(
    @Param('examId') examId: string,
    @Body() rubricData: any,
  ): Promise<any> {
    return this.examsService.updatePracticumRubric(examId, rubricData);
  }

  @Get('practicum/:examId/preview')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Get practicum exam preview (Tab 4)',
    description: 'Get exam summary for preview and validation'
  })
  @ApiResponse({ status: 200, description: 'Exam preview data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getPracticumExamPreview(@Param('examId') examId: string): Promise<any> {
    return this.examsService.getPracticumExamPreview(examId);
  }

  @Post('practicum/:examId/publish')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Publish practicum exam (Tab 4)',
    description: 'Publish the practicum exam'
  })
  @ApiResponse({ status: 200, description: 'Exam published successfully', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async publishPracticumExam(
    @Param('examId') examId: string,
    @Body() publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    return this.examsService.publishExam(examId, publishExamDto);
  }

  // Student-facing practicum endpoints
  @Get('practicum/available')
  @ApiOperation({ 
    summary: 'Get available practicum exams',
    description: 'Get all published practicum exams available to students'
  })
  @ApiResponse({ status: 200, description: 'List of available practicum exams' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'courseId', required: false, type: String })
  async getAvailablePracticumExams(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('courseId') courseId?: string,
  ): Promise<{ items: Exam[]; total: number }> {
    return this.examsService.findAll({
      page,
      limit,
      examType: ExamType.PRACTICUM,
      status: 'published' as any,
      courseId,
    });
  }

  @Post('practicum/:examId/start')
  @ApiOperation({ 
    summary: 'Start practicum exam',
    description: 'Start taking a practicum exam (creates an exam instance)'
  })
  @ApiResponse({ status: 201, description: 'Exam started successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async startPracticumExam(
    @Param('examId') examId: string,
    @Request() req,
  ): Promise<any> {
    return this.examsService.startPracticumExam(examId, req.user.userId);
  }

  @Post('practicum/instances/:instanceId/submit')
  @ApiOperation({ 
    summary: 'Submit practicum solution',
    description: 'Submit solution for a practicum exam'
  })
  @ApiResponse({ status: 200, description: 'Solution submitted successfully' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async submitPracticumSolution(
    @Param('instanceId') instanceId: string,
    @Body() submissionData: any,
    @Request() req,
  ): Promise<any> {
    return this.examsService.submitPracticumSolution(instanceId, submissionData, req.user.userId);
  }

  @Get('practicum/instances/my')
  @ApiOperation({ 
    summary: 'Get my practicum exam instances',
    description: 'Get current user\'s practicum exam instances'
  })
  @ApiResponse({ status: 200, description: 'List of user\'s practicum instances' })
  async getMyPracticumInstances(@Request() req): Promise<any[]> {
    return this.examsService.getMyPracticumInstances(req.user.userId);
  }

  // Grading and analytics endpoints
  @Post('practicum/instances/:instanceId/grade')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Grade practicum instance',
    description: 'Grade a submitted practicum instance'
  })
  @ApiResponse({ status: 200, description: 'Instance graded successfully' })
  @ApiResponse({ status: 404, description: 'Instance not found' })
  async gradePracticumInstance(
    @Param('instanceId') instanceId: string,
    @Body() gradingData: any,
    @Request() req,
  ): Promise<any> {
    return this.examsService.gradePracticumInstance(instanceId, gradingData, req.user.userId);
  }

  @Get('practicum/:examId/analytics')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Get practicum exam analytics',
    description: 'Get comprehensive analytics for a practicum exam'
  })
  @ApiResponse({ status: 200, description: 'Exam analytics data' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getPracticumExamAnalytics(@Param('examId') examId: string): Promise<any> {
    return this.examsService.getPracticumExamAnalytics(examId);
  }

  @Get()
  @ApiOperation({ summary: 'Get all exams with filtering and pagination' })
  @ApiResponse({ status: 200, description: 'List of exams' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, enum: ['draft', 'published', 'scheduled', 'archived'] })
  @ApiQuery({ name: 'examType', required: false, enum: ['practicum', 'proctored', 'practice_assignment'] })
  @ApiQuery({ name: 'courseId', required: false, type: String })
  async findAll(
    @Request() req,
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @Query('status') status?: string,
    @Query('examType') examType?: string,
    @Query('courseId') courseId?: string,
  ): Promise<{ items: Exam[]; total: number }> {
    return this.examsService.findAll({
      page,
      limit,
      search,
      status: status as any,
      examType: examType as ExamType,
      courseId,
      instructorId: req.user.role === 'editor' ? req.user.userId : undefined,
    });
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get exam by ID with all details' })
  @ApiResponse({ status: 200, description: 'Exam details', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async findOne(@Param('id') examId: string): Promise<Exam> {
    return this.examsService.findOne(examId);
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Update exam details',
    description: 'Update exam details (Exam Details Tab)'
  })
  @ApiResponse({ status: 200, description: 'Exam updated successfully', type: Exam })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async update(
    @Param('id') examId: string,
    @Body() updateExamDto: UpdateExamDto,
  ): Promise<Exam> {
    return this.examsService.update(examId, updateExamDto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Delete exam with all related data',
    description: 'Delete an exam along with all its questions, rubrics, and related data. This operation is irreversible.'
  })
  @ApiResponse({ status: 200, description: 'Exam and all related data deleted successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async remove(@Param('id') examId: string): Promise<{ message: string; examId: string; deletedData: any }> {
    await this.examsService.remove(examId);
    
    return {
      message: 'Exam and all related data deleted successfully',
      examId,
      deletedData: {
        exam: true,
        questions: true,
        rubrics: true
      }
    };
  }

  @Post(':id/duplicate')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Duplicate exam with all related data',
    description: 'Create a copy of an exam along with all its questions, rubrics, and related data. The duplicated exam will be in DRAFT status.'
  })
  @ApiResponse({ status: 201, description: 'Exam duplicated successfully', type: Exam })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  @ApiResponse({ status: 403, description: 'Forbidden - insufficient permissions' })
  @ApiResponse({ status: 500, description: 'Internal server error' })
  async duplicateExam(
    @Param('id') examId: string,
    @Body() body?: DuplicateExamDto
  ): Promise<Exam> {
    return this.examsService.duplicateExam(examId, body?.newTitle);
  }

  // Questions Tab - Question Management (Proctored/Practice exams)
  @Get(':id/questions')
  @ApiOperation({ 
    summary: 'Get exam questions',
    description: 'Get all questions for an exam (Questions Tab for Proctored/Practice exams)'
  })
  @ApiResponse({ status: 200, description: 'List of exam questions', type: [ExamQuestion] })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getQuestions(@Param('id') examId: string): Promise<ExamQuestion[]> {
    return this.examsService.getQuestions(examId);
  }

  @Get(':id/questions/category/:category')
  @ApiOperation({ 
    summary: 'Get exam questions by category',
    description: 'Get all questions for an exam filtered by category'
  })
  @ApiResponse({ status: 200, description: 'List of exam questions by category', type: [ExamQuestion] })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async getQuestionsByCategory(
    @Param('id') examId: string,
    @Param('category') category: string,
  ): Promise<ExamQuestion[]> {
    return this.examsService.getQuestionsByCategory(examId, category);
  }

  @Post(':id/questions')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Add question to exam',
    description: 'Add questions (Questions Tab for Proctored/Practice, Assessment Tab for Practicum)'
  })
  @ApiResponse({ status: 201, description: 'Question added successfully', type: ExamQuestion })
  @ApiResponse({ status: 400, description: 'Bad request - difficulty level required for Proctored/Practice exams' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async addQuestion(
    @Param('id') examId: string,
    @Body() createQuestionDto: CreateQuestionDto,
  ): Promise<ExamQuestion> {
    return this.examsService.addQuestion(examId, createQuestionDto);
  }

  @Patch('questions/:questionId')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Update question',
    description: 'Update question (Questions Tab for Proctored/Practice, Assessment Tab for Practicum)'
  })
  @ApiResponse({ status: 200, description: 'Question updated successfully', type: ExamQuestion })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async updateQuestion(
    @Param('questionId') questionId: string,
    @Body() updateQuestionDto: Partial<CreateQuestionDto>,
  ): Promise<ExamQuestion> {
    return this.examsService.updateQuestion(questionId, updateQuestionDto);
  }

  @Delete('questions/:questionId')
  // @UseGuards(RolesGuard) // Temporarily removed for testing
  // @Roles(Role.Admin, Role.Editor) // Temporarily removed for testing
  @ApiOperation({ 
    summary: 'Remove question from exam',
    description: 'Remove question (Questions Tab for Proctored/Practice, Assessment Tab for Practicum)'
  })
  @ApiResponse({ status: 200, description: 'Question removed successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async removeQuestion(@Param('questionId') questionId: string): Promise<void> {
    return this.examsService.removeQuestion(questionId);
  }

  // Rubrics Tab - Rubric Management (Only for Practicum exams)
  @Post(':id/rubrics')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Add rubric to exam',
    description: 'Add grading rubrics (Rubrics Tab - Practicum exams only)'
  })
  @ApiResponse({ status: 201, description: 'Rubric added successfully', type: ExamRubric })
  @ApiResponse({ status: 400, description: 'Bad request - rubrics only allowed for Practicum exams' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async addRubric(
    @Param('id') examId: string,
    @Body() createRubricDto: CreateRubricDto,
  ): Promise<ExamRubric> {
    return this.examsService.addRubric(examId, createRubricDto);
  }

  @Patch('rubrics/:rubricId')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Update rubric',
    description: 'Update grading rubric (Rubrics Tab - Practicum exams only)'
  })
  @ApiResponse({ status: 200, description: 'Rubric updated successfully', type: ExamRubric })
  @ApiResponse({ status: 400, description: 'Bad request - rubrics only allowed for Practicum exams' })
  @ApiResponse({ status: 404, description: 'Rubric not found' })
  async updateRubric(
    @Param('rubricId') rubricId: string,
    @Body() updateRubricDto: Partial<CreateRubricDto>,
  ): Promise<ExamRubric> {
    return this.examsService.updateRubric(rubricId, updateRubricDto);
  }

  @Delete('rubrics/:rubricId')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Remove rubric from exam',
    description: 'Remove grading rubric (Rubrics Tab - Practicum exams only)'
  })
  @ApiResponse({ status: 200, description: 'Rubric removed successfully' })
  @ApiResponse({ status: 400, description: 'Bad request - rubrics only allowed for Practicum exams' })
  @ApiResponse({ status: 404, description: 'Rubric not found' })
  async removeRubric(@Param('rubricId') rubricId: string): Promise<void> {
    return this.examsService.removeRubric(rubricId);
  }

  // Preview & Publish Tab - Publishing and Scheduling (Same for all exam types)
  @Post(':id/publish')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ 
    summary: 'Publish or schedule exam',
    description: 'Publish exam immediately or schedule for later (Preview & Publish Tab)'
  })
  @ApiResponse({ status: 200, description: 'Exam published successfully', type: Exam })
  @ApiResponse({ status: 400, description: 'Bad request - exam has no questions or missing requirements' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async publishExam(
    @Param('id') examId: string,
    @Body() publishExamDto: PublishExamDto,
  ): Promise<Exam> {
    return this.examsService.publishExam(examId, publishExamDto);
  }

  @Get('questions/library')
  @ApiOperation({ 
    summary: 'Get questions from library',
    description: 'Get questions from the question library for exam creation. Use "all" to include all types, levels, or categories.'
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ 
    name: 'questionType', 
    required: false, 
    type: String,
    description: 'Filter by question type. Use "all" to include all types.'
  })
  @ApiQuery({ 
    name: 'difficultyLevel', 
    required: false, 
    type: String,
    description: 'Filter by difficulty level. Use "all" to include all levels.'
  })
  @ApiQuery({ 
    name: 'category', 
    required: false, 
    type: String,
    description: 'Filter by category. Use "all" to include all categories.'
  })
  @ApiResponse({ status: 200, description: 'Questions from library retrieved successfully' })
  async getQuestionsFromLibrary(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @Query('questionType') questionType?: string,
    @Query('difficultyLevel') difficultyLevel?: string,
    @Query('category') category?: string,
  ): Promise<any> {
    return this.examsService.getQuestionsFromLibrary({
      page: Number(page),
      limit: Number(limit),
      search,
      questionType,
      difficultyLevel,
      category,
    });
  }
} 