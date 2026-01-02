import {
  Controller,
  Post,
  Get,
  Param,
  Body,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
  Request,
  HttpStatus,
  HttpCode,
  UnauthorizedException,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiBearerAuth,
  ApiConsumes,
  ApiQuery,
} from '@nestjs/swagger';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AssignmentsService } from '../services/assignments.service';
import {
  SubmitAssignmentFormDataDto,
  AssignmentSubmissionResponseDto,
  AssignmentDetailsResponseDto,
} from '../dto/submit-assignment.dto';
import {
  AssignmentSubmissionListResponseDto,
} from '../dto/assignment-submission-list.dto';
import {
  LearnerAssignmentSubmissionListResponseDto,
} from '../dto/learner-assignment-submission-list.dto';
import {
  AssignmentSubmissionDetailResponseDto,
} from '../dto/assignment-submission-detail.dto';
import {
  GradeAssignmentDto,
  GradeAssignmentResponseDto,
} from '../dto/grade-assignment.dto';
import { Query } from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { ASSESSMENT_PERMISSIONS } from '../../../common/constants/permissions.constants';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@ApiTags('Assignments')
@Controller('assignments')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class AssignmentsController {
  constructor(private readonly assignmentsService: AssignmentsService) {}

  @Post(':courseId/assignments/:assignmentPath/submit')
  @HttpCode(HttpStatus.OK)
  @UseInterceptors(
    FileFieldsInterceptor([
      { name: 'files', maxCount: 10 }, // For file requirements
      { name: 'zipFiles', maxCount: 5 }, // For ZIP code submissions
    ]),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Submit assignment with mixed content types',
    description:
      'Submit an assignment that may contain files, links, text, or code submissions. Supports multiple requirement types in a single submission.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: '670406d0-b3bd-4d60-9611-efdd68f85d88',
  })
  @ApiParam({
    name: 'assignmentPath',
    description: 'The path to the assignment within the course',
    example: 'module-1/lesson-1-2/testing-assignment-feature',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assignment submitted successfully',
    type: AssignmentSubmissionResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid submission data or assignment constraints violated',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Assignment or course not found',
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @RequirePermissions(
    ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
    ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT,
  )
  async submitAssignment(
    @Param('courseId') courseId: string,
    @Param('assignmentPath') assignmentPath: string,
    @Body() submitDto: SubmitAssignmentFormDataDto,
    @UploadedFiles()
    files: {
      files?: Express.Multer.File[];
      zipFiles?: Express.Multer.File[];
    },
    @Request() req: AuthenticatedRequest,
  ): Promise<AssignmentSubmissionResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.assignmentsService.submitAssignment(
      courseId,
      assignmentPath,
      submitDto,
      files,
      userId,
    );
  }

  @Get('my-submissions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get learner\'s own assignment submissions',
    description:
      'Retrieve all assignment submissions for the current learner with filtering and pagination.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Submissions retrieved successfully',
    type: LearnerAssignmentSubmissionListResponseDto,
  })
  @ApiQuery({
    name: 'page',
    required: false,
    description: 'Page number for pagination',
    example: 1,
    type: Number,
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    description: 'Number of items per page',
    example: 10,
    type: Number,
  })
  @ApiQuery({
    name: 'courseId',
    required: false,
    description: 'Filter by course ID',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    description: 'Filter by status (graded, pending)',
    enum: ['graded', 'pending'],
  })
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW)
  async getMySubmissions(
    @Request() req: AuthenticatedRequest,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('courseId') courseId?: string,
    @Query('status') status?: string,
  ): Promise<LearnerAssignmentSubmissionListResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.assignmentsService.getMySubmissions(userId, {
      page,
      limit,
      courseId,
      status,
    });
  }

  @Get('my-submissions/:instanceId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get learner\'s own assignment submission detail',
    description:
      'Retrieve detailed information about a specific assignment submission, including requirements, submissions, marks, and feedback.',
  })
  @ApiParam({
    name: 'instanceId',
    description: 'Assignment instance ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Submission details retrieved successfully',
    type: AssignmentSubmissionDetailResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'No permission to view this submission',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Submission not found',
  })
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW)
  async getMySubmissionDetail(
    @Param('instanceId') instanceId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<AssignmentSubmissionDetailResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.assignmentsService.getMySubmissionDetail(instanceId, userId);
  }

  @Get(':courseId/assignments/:assignmentPath')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get assignment details with user submissions',
    description:
      'Retrieve assignment content, requirements, and user submission history for a specific assignment.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: '670406d0-b3bd-4d60-9611-efdd68f85d88',
  })
  @ApiParam({
    name: 'assignmentPath',
    description: 'The path to the assignment within the course',
    example: 'module-1/lesson-1-2/testing-assignment-feature',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Assignment details retrieved successfully',
    type: AssignmentDetailsResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Assignment not found',
  })
  @RequirePermissions(
    ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
    ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT,
  )
  async getAssignment(
    @Param('courseId') courseId: string,
    @Param('assignmentPath') assignmentPath: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<AssignmentDetailsResponseDto> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.assignmentsService.getAssignmentDetails(
      courseId,
      assignmentPath,
      userId,
    );
  }

  @Get(':courseId/assignments/:assignmentPath/submissions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get user assignment submissions',
    description:
      'Retrieve all submissions made by the current user for a specific assignment.',
  })
  @ApiParam({
    name: 'courseId',
    description: 'The unique identifier of the course',
    example: '670406d0-b3bd-4d60-9611-efdd68f85d88',
  })
  @ApiParam({
    name: 'assignmentPath',
    description: 'The path to the assignment within the course',
    example: 'module-1/lesson-1-2/testing-assignment-feature',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'User submissions retrieved successfully',
    type: [AssignmentSubmissionResponseDto],
  })
  @ApiResponse({
    status: HttpStatus.UNAUTHORIZED,
    description: 'User not authenticated',
  })
  @RequirePermissions(
    ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
    ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT,
  )
  async getUserSubmissions(
    @Param('courseId') courseId: string,
    @Param('assignmentPath') assignmentPath: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<AssignmentSubmissionResponseDto[]> {
    const userId = req.user?.userId;
    if (!userId) {
      throw new UnauthorizedException('User not authenticated');
    }

    return this.assignmentsService.getUserSubmissions(
      userId,
      courseId,
      assignmentPath,
    );
  }

  @Get('submissions')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get all assignment submissions (for instructors/admins)',
    description:
      'Retrieve all assignment submissions with filtering. Instructors see submissions from their courses, admins see all.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Submissions retrieved successfully',
    type: AssignmentSubmissionListResponseDto,
  })
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW)
  async getAllSubmissions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('learnerId') learnerId?: string,
    @Query('courseId') courseId?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Request() req?: AuthenticatedRequest,
  ): Promise<AssignmentSubmissionListResponseDto> {
    return this.assignmentsService.findAllSubmissions(
      {
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        learnerId,
        courseId,
        status,
        search,
      },
      req?.user,
    );
  }

  @Get('submissions/:instanceId')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Get assignment submission details',
    description:
      'Get detailed view of a submission including all requirement submissions with download URLs for files.',
  })
  @ApiParam({
    name: 'instanceId',
    description: 'Assignment instance ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Submission details retrieved successfully',
    type: AssignmentSubmissionDetailResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Submission not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'No permission to view this submission',
  })
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW)
  async getSubmissionDetail(
    @Param('instanceId') instanceId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<AssignmentSubmissionDetailResponseDto> {
    return this.assignmentsService.getSubmissionDetail(
      instanceId,
      req?.user,
    );
  }

  @HttpCode(HttpStatus.OK)
  @Post('submissions/:instanceId/grade')
  @ApiOperation({
    summary: 'Grade an assignment submission',
    description:
      'Grade a submission by providing marks for each requirement. Calculates total score and percentage automatically.',
  })
  @ApiParam({
    name: 'instanceId',
    description: 'Assignment instance ID',
    example: '550e8400-e29b-41d4-a716-446655440000',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Submission graded successfully',
    type: GradeAssignmentResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid grading data',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Submission not found',
  })
  @ApiResponse({
    status: HttpStatus.FORBIDDEN,
    description: 'No permission to grade this submission',
  })
  @RequirePermissions(ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE)
  async gradeSubmission(
    @Param('instanceId') instanceId: string,
    @Body() gradeDto: GradeAssignmentDto,
    @Request() req: AuthenticatedRequest,
  ): Promise<GradeAssignmentResponseDto> {
    return this.assignmentsService.gradeSubmission(
      instanceId,
      gradeDto,
      req?.user,
    );
  }
}
