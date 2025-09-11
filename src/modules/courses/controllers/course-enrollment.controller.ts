import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
  Query,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CourseEnrollmentService } from '../services/course-enrollment.service';
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../entities/course-enrollment.entity';

@ApiTags('Course Enrollments')
@Controller('courses')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CourseEnrollmentController {
  constructor(private readonly enrollmentService: CourseEnrollmentService) {}

  @Post(':courseId/enroll')
  @ApiOperation({ summary: 'Enroll a student in a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: 201,
    description: 'Student enrolled successfully',
    type: CourseEnrollment,
  })
  @ApiResponse({ status: 404, description: 'Course or user not found' })
  @ApiResponse({ status: 409, description: 'Student already enrolled' })
  async enrollStudent(
    @Param('courseId') courseId: string,
    @Body('userId') userId: string,
  ): Promise<CourseEnrollment> {
    return await this.enrollmentService.enrollStudent(courseId, userId);
  }

  @Post(':courseId/enroll-bulk')
  @ApiOperation({ summary: 'Enroll multiple students in a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: 201,
    description: 'Students enrolled successfully',
    type: [CourseEnrollment],
  })
  @ApiResponse({ status: 404, description: 'Course or users not found' })
  async enrollStudents(
    @Param('courseId') courseId: string,
    @Body('userIds') userIds: string[],
  ): Promise<CourseEnrollment[]> {
    return await this.enrollmentService.enrollStudents(courseId, userIds);
  }

  @Post(':courseId/enrollments/:userId/status')
  @ApiOperation({ summary: 'Update enrollment status' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'Enrollment status updated successfully',
    type: CourseEnrollment,
  })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async updateEnrollmentStatus(
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
    @Body('status') status: EnrollmentStatus,
  ): Promise<CourseEnrollment> {
    return await this.enrollmentService.updateEnrollmentStatus(
      courseId,
      userId,
      status,
    );
  }

  @Get(':courseId/enrollments')
  @ApiOperation({ summary: 'Get all enrollments for a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiQuery({
    name: 'status',
    enum: EnrollmentStatus,
    required: false,
    description: 'Filter by enrollment status',
  })
  @ApiResponse({
    status: 200,
    description: 'Course enrollments retrieved successfully',
    type: [CourseEnrollment],
  })
  async getCourseEnrollments(
    @Param('courseId') courseId: string,
    @Query('status') status?: EnrollmentStatus,
  ): Promise<CourseEnrollment[]> {
    const enrollments =
      await this.enrollmentService.getCourseEnrollments(courseId);

    if (status) {
      return enrollments.filter((e) => e.enrollmentStatus === status);
    }

    return enrollments;
  }

  @Get('users/:userId/enrollments')
  @ApiOperation({ summary: 'Get all enrollments for a user' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiQuery({
    name: 'status',
    enum: EnrollmentStatus,
    required: false,
    description: 'Filter by enrollment status',
  })
  @ApiResponse({
    status: 200,
    description: 'User enrollments retrieved successfully',
    type: [CourseEnrollment],
  })
  async getUserEnrollments(
    @Param('userId') userId: string,
    @Query('status') status?: EnrollmentStatus,
  ): Promise<CourseEnrollment[]> {
    const enrollments = await this.enrollmentService.getUserEnrollments(userId);

    if (status) {
      return enrollments.filter((e) => e.enrollmentStatus === status);
    }

    return enrollments;
  }

  @Get(':courseId/enrollments/count')
  @ApiOperation({ summary: 'Get enrollment count for a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: 200,
    description: 'Enrollment count retrieved successfully',
    schema: { type: 'number' },
  })
  async getCourseEnrollmentCount(
    @Param('courseId') courseId: string,
  ): Promise<number> {
    return await this.enrollmentService.getCourseEnrollmentCount(courseId);
  }

  @Get(':courseId/enrollments/:userId/check')
  @ApiOperation({ summary: 'Check if user is enrolled in course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'Enrollment status checked successfully',
    schema: { type: 'boolean' },
  })
  async isUserEnrolled(
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
  ): Promise<boolean> {
    return await this.enrollmentService.isUserEnrolled(courseId, userId);
  }

  @Delete(':courseId/enrollments/:userId')
  @ApiOperation({ summary: 'Drop student from course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiParam({ name: 'userId', description: 'User ID' })
  @ApiResponse({
    status: 200,
    description: 'Student dropped from course successfully',
  })
  @ApiResponse({ status: 404, description: 'Enrollment not found' })
  async dropStudent(
    @Param('courseId') courseId: string,
    @Param('userId') userId: string,
  ): Promise<{ message: string }> {
    await this.enrollmentService.dropStudent(courseId, userId);
    return { message: 'Student dropped from course successfully' };
  }
}
