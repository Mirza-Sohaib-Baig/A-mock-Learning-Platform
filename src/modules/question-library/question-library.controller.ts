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
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { RequirePermissions } from '../../common/decorators/permissions.decorator';
import {
  QUESTION_PERMISSIONS,
  EXAM_PERMISSIONS,
  COURSE_PERMISSIONS,
} from '../../common/constants/permissions.constants';
import { QuestionLibraryService } from './question-library.service';
import { CreateQuestionLibraryDto } from './dto/create-question-library.dto';
import { UpdateQuestionLibraryDto } from './dto/update-question-library.dto';
import { AddQuestionsToExamDto } from './dto/add-questions-to-exam.dto';
import {
  QuestionLibrary,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from './entities/question-library.entity';
import { ExamQuestion } from '../exams/entities/exam-question.entity';

@ApiTags('Question Library')
@Controller('question-library')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class QuestionLibraryController {
  constructor(
    private readonly questionLibraryService: QuestionLibraryService,
  ) {}

  @Post()
  @RequirePermissions(
    QUESTION_PERMISSIONS.QUESTION_CREATE,
    QUESTION_PERMISSIONS.QUESTION_EDIT,
  )
  @ApiOperation({
    summary: 'Create a new question in the library',
    description: 'Add a new question to the question library',
  })
  @ApiResponse({
    status: 201,
    description: 'Question created successfully',
    type: QuestionLibrary,
  })
  async create(
    @Body() createQuestionLibraryDto: CreateQuestionLibraryDto,
    @Request() req,
  ): Promise<QuestionLibrary> {
    return this.questionLibraryService.create(
      createQuestionLibraryDto,
      req.user?.userId,
    );
  }

  @Get()
  @ApiOperation({
    summary: 'Get all questions from the library',
    description:
      'Retrieve questions from the library with optional filtering and pagination. Use "all" to include all types, levels, or categories.',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({
    name: 'questionType',
    required: false,
    enum: [...Object.values(QuestionType), 'all'],
    description: 'Filter by question type. Use "all" to include all types.',
  })
  @ApiQuery({
    name: 'difficultyLevel',
    required: false,
    enum: [...Object.values(DifficultyLevel), 'all'],
    description: 'Filter by difficulty level. Use "all" to include all levels.',
  })
  @ApiQuery({
    name: 'category',
    required: false,
    enum: [...Object.values(QuestionCategory), 'all'],
    description: 'Filter by category. Use "all" to include all categories.',
  })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean })
  @ApiResponse({ status: 200, description: 'Questions retrieved successfully' })
  async findAll(
    @Query('page') page = 1,
    @Query('limit') limit = 10,
    @Query('search') search = '',
    @Query('questionType') questionType?: QuestionType | 'all',
    @Query('difficultyLevel') difficultyLevel?: DifficultyLevel | 'all',
    @Query('category') category?: QuestionCategory | 'all',
    @Query('isActive') isActive?: boolean,
  ): Promise<{ items: QuestionLibrary[]; total: number }> {
    return this.questionLibraryService.findAll({
      page: Number(page),
      limit: Number(limit),
      search,
      questionType,
      difficultyLevel,
      category,
      isActive: isActive === undefined ? undefined : Boolean(isActive),
    });
  }

  @Get('categories')
  @ApiOperation({
    summary: 'Get question categories',
    description: 'Get all available question categories',
  })
  @ApiResponse({
    status: 200,
    description: 'Categories retrieved successfully',
  })
  async getQuestionCategories(): Promise<any> {
    return this.questionLibraryService.getQuestionCategories();
  }

  @Get('categories/:category')
  @ApiOperation({
    summary: 'Get questions by category',
    description: 'Get all questions from a specific category',
  })
  @ApiResponse({
    status: 200,
    description: 'Questions retrieved successfully',
    type: [QuestionLibrary],
  })
  async getQuestionsByCategory(
    @Param('category') category: QuestionCategory,
  ): Promise<QuestionLibrary[]> {
    return this.questionLibraryService.getQuestionsByCategory(category);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'Get a specific question from the library',
    description: 'Retrieve a single question by its ID',
  })
  @ApiResponse({
    status: 200,
    description: 'Question retrieved successfully',
    type: QuestionLibrary,
  })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async findOne(@Param('id') id: string): Promise<QuestionLibrary> {
    return this.questionLibraryService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(
    QUESTION_PERMISSIONS.QUESTION_CREATE,
    QUESTION_PERMISSIONS.QUESTION_EDIT,
  )
  @ApiOperation({
    summary: 'Update a question in the library',
    description: 'Update an existing question in the library',
  })
  @ApiResponse({
    status: 200,
    description: 'Question updated successfully',
    type: QuestionLibrary,
  })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async update(
    @Param('id') id: string,
    @Body() updateQuestionLibraryDto: UpdateQuestionLibraryDto,
  ): Promise<QuestionLibrary> {
    return this.questionLibraryService.update(id, updateQuestionLibraryDto);
  }

  @Delete(':id')
  @RequirePermissions(
    QUESTION_PERMISSIONS.QUESTION_CREATE,
    QUESTION_PERMISSIONS.QUESTION_EDIT,
  )
  @ApiOperation({
    summary: 'Delete a question from the library',
    description:
      'Remove a question from the library (only if not used in any exams)',
  })
  @ApiResponse({ status: 200, description: 'Question deleted successfully' })
  @ApiResponse({ status: 404, description: 'Question not found' })
  @ApiResponse({
    status: 400,
    description: 'Cannot delete question that is being used in exams',
  })
  async remove(@Param('id') id: string): Promise<void> {
    return this.questionLibraryService.remove(id);
  }

  @Post('duplicate/:id')
  @RequirePermissions(
    QUESTION_PERMISSIONS.QUESTION_CREATE,
    QUESTION_PERMISSIONS.QUESTION_EDIT,
  )
  @ApiOperation({
    summary: 'Duplicate a question in the library',
    description: 'Create a copy of an existing question in the library',
  })
  @ApiResponse({
    status: 201,
    description: 'Question duplicated successfully',
    type: QuestionLibrary,
  })
  @ApiResponse({ status: 404, description: 'Question not found' })
  async duplicateQuestion(
    @Param('id') id: string,
    @Request() req,
  ): Promise<QuestionLibrary> {
    return this.questionLibraryService.duplicateQuestion(id, req.user?.userId);
  }

  @Post('exams/:examId/add-questions')
  @RequirePermissions(
    QUESTION_PERMISSIONS.QUESTION_VIEW,
    EXAM_PERMISSIONS.EXAM_CREATE,
    COURSE_PERMISSIONS.ASSESSMENT_CREATE,
  )
  @ApiOperation({
    summary: 'Add questions from library to an exam',
    description: 'Add multiple questions from the library to a specific exam',
  })
  @ApiResponse({
    status: 201,
    description: 'Questions added to exam successfully',
    type: [ExamQuestion],
  })
  @ApiResponse({
    status: 400,
    description: 'Some questions not found in library',
  })
  async addQuestionsToExam(
    @Param('examId') examId: string,
    @Body() addQuestionsDto: AddQuestionsToExamDto,
  ): Promise<ExamQuestion[]> {
    return this.questionLibraryService.addQuestionsToExam(
      examId,
      addQuestionsDto,
    );
  }
}
