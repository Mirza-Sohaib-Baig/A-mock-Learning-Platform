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

@ApiTags('Exams')
@Controller('exams')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ExamsController {
  constructor(private readonly examsService: ExamsService) {}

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
  @ApiOperation({ summary: 'Delete exam' })
  @ApiResponse({ status: 200, description: 'Exam deleted successfully' })
  @ApiResponse({ status: 404, description: 'Exam not found' })
  async remove(@Param('id') examId: string): Promise<void> {
    return this.examsService.remove(examId);
  }

  // Questions Tab - Question Management (Same for all exam types)
  @Post(':id/questions')
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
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
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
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
  @UseGuards(RolesGuard)
  @Roles(Role.Admin, Role.Editor)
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
} 