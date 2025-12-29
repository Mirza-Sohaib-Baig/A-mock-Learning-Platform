import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import {
  EVENT_PERMISSIONS,
  SYSTEM_PERMISSIONS,
} from '../../../common/constants/permissions.constants';
import { ScheduledCourseService } from '../services/scheduled-course.service';
import { CreateScheduledCourseDto } from '../dto/create-scheduled-course.dto';
import { ScheduledCourseResponseDto } from '../dto/scheduled-course-response.dto';

@ApiTags('Scheduled Courses')
@Controller('scheduled-courses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class ScheduledCourseController {
  constructor(
    private readonly scheduledCourseService: ScheduledCourseService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_CREATE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Create a new scheduled instructor-led course' })
  @ApiResponse({
    status: 201,
    description: 'Scheduled course created successfully',
    type: ScheduledCourseResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  @ApiResponse({ status: 404, description: 'Instructor not found' })
  async createScheduledCourse(
    @Body() createDto: CreateScheduledCourseDto,
    @Request() req,
  ): Promise<ScheduledCourseResponseDto> {
    const user = req.user;
    return this.scheduledCourseService.createScheduledCourse(
      createDto,
      user.userId,
    );
  }

  @Get(':scheduledCourseId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_VIEW,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get a scheduled course by ID' })
  @ApiParam({ name: 'scheduledCourseId', description: 'Scheduled course ID' })
  @ApiResponse({
    status: 200,
    description: 'Scheduled course retrieved successfully',
    type: ScheduledCourseResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Scheduled course not found' })
  async getScheduledCourse(
    @Param('scheduledCourseId') scheduledCourseId: string,
  ): Promise<ScheduledCourseResponseDto> {
    return this.scheduledCourseService.getScheduledCourse(scheduledCourseId);
  }

  @Get('instructor/:instructorId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_VIEW,
    EVENT_PERMISSIONS.EVENT_LIST,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get scheduled courses by instructor ID' })
  @ApiParam({ name: 'instructorId', description: 'Instructor user ID' })
  @ApiResponse({
    status: 200,
    description: 'Scheduled courses retrieved successfully',
    type: [ScheduledCourseResponseDto],
  })
  async getScheduledCoursesByInstructor(
    @Param('instructorId') instructorId: string,
  ): Promise<ScheduledCourseResponseDto[]> {
    return this.scheduledCourseService.getScheduledCoursesByInstructor(
      instructorId,
    );
  }

  @Get('course/:courseId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_VIEW,
    EVENT_PERMISSIONS.EVENT_LIST,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Get scheduled courses by course ID' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: 200,
    description: 'Scheduled courses retrieved successfully',
    type: [ScheduledCourseResponseDto],
  })
  async getScheduledCoursesByCourseId(
    @Param('courseId') courseId: string,
  ): Promise<ScheduledCourseResponseDto[]> {
    return this.scheduledCourseService.getScheduledCoursesByCourseId(courseId);
  }

  @Put(':scheduledCourseId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_EDIT,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @ApiOperation({ summary: 'Update a scheduled course' })
  @ApiParam({ name: 'scheduledCourseId', description: 'Scheduled course ID' })
  @ApiResponse({
    status: 200,
    description: 'Scheduled course updated successfully',
    type: ScheduledCourseResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Scheduled course not found' })
  @ApiResponse({ status: 400, description: 'Bad request - validation failed' })
  async updateScheduledCourse(
    @Param('scheduledCourseId') scheduledCourseId: string,
    @Body() updateData: Partial<CreateScheduledCourseDto>,
  ): Promise<ScheduledCourseResponseDto> {
    return this.scheduledCourseService.updateScheduledCourse(
      scheduledCourseId,
      updateData,
    );
  }

  @Delete(':scheduledCourseId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermissions(
    EVENT_PERMISSIONS.EVENT_DELETE,
    SYSTEM_PERMISSIONS.SUPERADMIN,
  )
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a scheduled course' })
  @ApiParam({ name: 'scheduledCourseId', description: 'Scheduled course ID' })
  @ApiResponse({
    status: 204,
    description: 'Scheduled course deleted successfully',
  })
  @ApiResponse({ status: 404, description: 'Scheduled course not found' })
  async deleteScheduledCourse(
    @Param('scheduledCourseId') scheduledCourseId: string,
  ): Promise<void> {
    return this.scheduledCourseService.deleteScheduledCourse(scheduledCourseId);
  }
}
