import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  BadRequestException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { CaseManagementService } from '../services/case-management.service';
import { CreateCaseDto } from '../dto/create-case.dto';
import { UpdateCaseDto } from '../dto/update-case.dto';
import { CaseResponseDto } from '../dto/case-response.dto';
import { FindCasesDto } from '../dto/find-cases.dto';
import { CreateCaseNoteDto } from '../dto/create-case-note.dto';
import { CaseNoteResponseDto } from '../dto/case-note-response.dto';
import { LearnerResponseDto } from '../dto/learner-response.dto';
import { CoachResponseDto } from '../dto/coach-response.dto';
import { CASE_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { SYSTEM_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { CaseFlagType } from '../entities/case.entity';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('Case Management')
@Controller('cases')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class CaseManagementController {
  constructor(
    private readonly caseManagementService: CaseManagementService,
  ) {}

  @Post()
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_CREATE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Create a new case' })
  @ApiResponse({
    status: 201,
    description: 'Case created successfully',
    type: CaseResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async create(
    @Body() createCaseDto: CreateCaseDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<CaseResponseDto> {
    return this.caseManagementService.create(createCaseDto, req.user);
  }

  @Get()
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get all cases with filtering and pagination' })
  @ApiResponse({
    status: 200,
    description: 'Cases retrieved successfully',
    type: [CaseResponseDto],
  })
  async findAll(
    @Query() findCasesDto: FindCasesDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    items: CaseResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.caseManagementService.findAll(findCasesDto, req.user);
  }

  @Get('learners')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get learners enrolled in a course' })
  @ApiQuery({
    name: 'courseId',
    required: true,
    description: 'Course ID to fetch learners for',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Learners retrieved successfully',
    type: [LearnerResponseDto],
  })
  @ApiResponse({ status: 400, description: 'Bad request - courseId is required' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getCourseLearners(
    @Query('courseId') courseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<LearnerResponseDto[]> {
    if (!courseId) {
      throw new BadRequestException('courseId query parameter is required');
    }
    return this.caseManagementService.getCourseLearners(courseId, req.user);
  }

  @Get('coaches')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_COACHES_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get coaches assigned to a course' })
  @ApiQuery({
    name: 'courseId',
    required: true,
    description: 'Course ID to fetch coaches for',
    type: String,
  })
  @ApiResponse({
    status: 200,
    description: 'Coaches retrieved successfully',
    type: [CoachResponseDto],
  })
  @ApiResponse({ status: 400, description: 'Bad request - courseId is required' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getCourseCoaches(
    @Query('courseId') courseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<CoachResponseDto[]> {
    if (!courseId) {
      throw new BadRequestException('courseId query parameter is required');
    }
    return this.caseManagementService.getCourseCoaches(courseId, req.user);
  }

  @Get('options/flag-types')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_CREATE,
    CASE_PERMISSIONS.CASE_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get available flag types for cases' })
  @ApiResponse({
    status: 200,
    description: 'Flag types retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        flagTypes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              value: { type: 'string', example: 'attendance_issue' },
              label: { type: 'string', example: 'Attendance Issue' },
            },
          },
        },
      },
    },
  })
  getFlagTypes(): { flagTypes: Array<{ value: string; label: string }> } {
    // Map enum values to user-friendly labels
    const flagTypeLabels: Record<CaseFlagType, string> = {
      [CaseFlagType.CONTENT_UNDERSTANDING_ISSUE]: 'Content Understanding Issue',
      [CaseFlagType.ASSESSMENT_DIFFICULTY_CONFUSION]: 'Assessment Difficulty / Confusion',
      [CaseFlagType.ASSIGNMENT_SUBMISSION_ISSUE]: 'Assignment Submission Issue',
      [CaseFlagType.TECHNICAL_PLATFORM_ISSUE]: 'Technical / Platform Issue',
      [CaseFlagType.PACING_WORKLOAD_CONCERN]: 'Pacing / Workload Concern',
      [CaseFlagType.ATTENDANCE_ISSUE]: 'Attendance Issue',
      [CaseFlagType.FEEDBACK_REQUEST]: 'Feedback Request',
      [CaseFlagType.PERSONAL_WELLBEING_CONCERN]: 'Personal / Wellbeing Concern',
    };

    const flagTypes = Object.values(CaseFlagType).map((value) => ({
      value,
      label: flagTypeLabels[value],
    }));

    return { flagTypes };
  }

  @Get(':id/history')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get complete case history (notes and status changes timeline)' })
  @ApiResponse({
    status: 200,
    description: 'Case history retrieved successfully',
    type: [CaseNoteResponseDto],
  })
  @ApiResponse({ status: 404, description: 'Case not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async getCaseHistory(
    @Param('id') caseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<CaseNoteResponseDto[]> {
    return this.caseManagementService.getCaseHistory(caseId, req.user);
  }

  @Post(':id/notes')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_EDIT,
    CASE_PERMISSIONS.CASE_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Add a note to a case' })
  @ApiResponse({
    status: 201,
    description: 'Note created successfully',
    type: CaseNoteResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Case not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async createNote(
    @Param('id') caseId: string,
    @Body() createNoteDto: CreateCaseNoteDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<CaseNoteResponseDto> {
    return this.caseManagementService.createNote(
      caseId,
      createNoteDto,
      req.user,
    );
  }

  @Get(':id/notes')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get all notes for a case (notes only, excludes status changes)' })
  @ApiResponse({
    status: 200,
    description: 'Notes retrieved successfully',
    type: [CaseNoteResponseDto],
  })
  @ApiResponse({ status: 404, description: 'Case not found' })
  async getCaseNotes(
    @Param('id') caseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<CaseNoteResponseDto[]> {
    return this.caseManagementService.getCaseNotes(caseId, req.user);
  }

  @Get(':id')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get a case by ID' })
  @ApiResponse({
    status: 200,
    description: 'Case retrieved successfully',
    type: CaseResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Case not found' })
  async findOne(
    @Param('id') caseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<CaseResponseDto> {
    return this.caseManagementService.findOne(caseId, req.user);
  }

  @Put(':id')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_EDIT,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Update a case' })
  @ApiResponse({
    status: 200,
    description: 'Case updated successfully',
    type: CaseResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Case not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async update(
    @Param('id') caseId: string,
    @Body() updateCaseDto: UpdateCaseDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<CaseResponseDto> {
    return this.caseManagementService.update(caseId, updateCaseDto, req.user);
  }

  @Delete(':id')
  @RequirePermissions(
    CASE_PERMISSIONS.CASE_DELETE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Delete a case' })
  @ApiResponse({ status: 200, description: 'Case deleted successfully' })
  @ApiResponse({ status: 404, description: 'Case not found' })
  @ApiResponse({ status: 403, description: 'Forbidden' })
  async remove(
    @Param('id') caseId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<{ message: string }> {
    await this.caseManagementService.remove(caseId, req.user);
    return { message: 'Case deleted successfully' };
  }
}

