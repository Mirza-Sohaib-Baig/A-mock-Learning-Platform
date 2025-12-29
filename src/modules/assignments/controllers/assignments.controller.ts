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
} from '@nestjs/swagger';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import { AssignmentsService } from '../services/assignments.service';
import {
  SubmitAssignmentFormDataDto,
  AssignmentSubmissionResponseDto,
  AssignmentDetailsResponseDto,
} from '../dto/submit-assignment.dto';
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
}
