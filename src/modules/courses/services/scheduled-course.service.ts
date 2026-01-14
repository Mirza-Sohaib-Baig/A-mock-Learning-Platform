import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ScheduledCourse,
  RecurrenceType,
  DayOfWeek,
} from '../entities/scheduled-course.entity';
import {
  CourseSession,
  SessionStatus,
} from '../entities/course-session.entity';
import { Course } from '../entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CreateScheduledCourseDto } from '../dto/create-scheduled-course.dto';
import {
  ScheduledCourseResponseDto,
  CourseSessionResponseDto,
} from '../dto/scheduled-course-response.dto';

@Injectable()
export class ScheduledCourseService {
  private readonly logger = new Logger(ScheduledCourseService.name);

  constructor(
    @InjectRepository(ScheduledCourse)
    private scheduledCourseRepository: Repository<ScheduledCourse>,
    @InjectRepository(CourseSession)
    private courseSessionRepository: Repository<CourseSession>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
  ) {}

  async createScheduledCourse(
    createDto: CreateScheduledCourseDto,
    createdByUserId: string,
  ): Promise<ScheduledCourseResponseDto> {
    // Validate instructor exists
    const instructor = await this.userRepository.findOne({
      where: { userId: createDto.instructorId },
    });

    if (!instructor) {
      throw new NotFoundException(
        `Instructor with ID ${createDto.instructorId} not found`,
      );
    }

    // Validate dates
    this.validateScheduledCourseData(createDto);

    // Create scheduled course
    const scheduledCourse = new ScheduledCourse();
    scheduledCourse.courseId = createDto.courseId || null;
    scheduledCourse.courseName = createDto.courseName;
    scheduledCourse.instructorId = createDto.instructorId;
    scheduledCourse.startDate = new Date(createDto.startDate);
    scheduledCourse.endDate = new Date(createDto.endDate);
    scheduledCourse.recurrence = createDto.recurrence;
    scheduledCourse.daySchedules = createDto.daySchedules;
    scheduledCourse.registrationStartDate = createDto.registrationStartDate
      ? new Date(createDto.registrationStartDate)
      : null;
    scheduledCourse.registrationEndDate = createDto.registrationEndDate
      ? new Date(createDto.registrationEndDate)
      : null;
    scheduledCourse.totalCourseDurationWeeks =
      createDto.totalCourseDurationWeeks || null;
    scheduledCourse.customRecurrenceConfig = createDto.customRecurrenceConfig;

    const savedScheduledCourse =
      await this.scheduledCourseRepository.save(scheduledCourse);

    // Handle case where save returns an array (shouldn't happen with single entity)
    const scheduledCourseEntity = Array.isArray(savedScheduledCourse)
      ? savedScheduledCourse[0]
      : savedScheduledCourse;

    // Update course table's instructor_id if courseId is provided
    if (createDto.courseId) {
      const course = await this.courseRepository.findOne({
        where: { courseId: createDto.courseId },
        relations: ['instructor'],
      });
      if (course) {
        const instructor = await this.userRepository.findOne({
          where: { userId: createDto.instructorId },
        });
        if (instructor) {
          course.instructor = instructor;
          await this.courseRepository.save(course);
          this.logger.log(
            `Updated instructor_id for course ${createDto.courseId} to ${createDto.instructorId}`,
          );
        }
      }
    }

    // Generate sessions based on the schedule
    await this.generateSessions(scheduledCourseEntity);

    // Fetch the scheduled course with relations for response
    const scheduledCourseWithRelations =
      await this.scheduledCourseRepository.findOne({
        where: { scheduledCourseId: scheduledCourseEntity.scheduledCourseId },
        relations: ['instructor', 'sessions'],
      });

    if (!scheduledCourseWithRelations) {
      throw new Error('Failed to retrieve created scheduled course');
    }

    // Return the created scheduled course with sessions
    return this.mapToResponseDto(scheduledCourseWithRelations);
  }

  async getScheduledCourse(
    scheduledCourseId: string,
  ): Promise<ScheduledCourseResponseDto> {
    const scheduledCourse = await this.scheduledCourseRepository.findOne({
      where: { scheduledCourseId },
      relations: ['instructor', 'sessions'],
    });

    if (!scheduledCourse) {
      throw new NotFoundException(
        `Scheduled course with ID ${scheduledCourseId} not found`,
      );
    }

    return this.mapToResponseDto(scheduledCourse);
  }

  async getScheduledCoursesByInstructor(
    instructorId: string,
  ): Promise<ScheduledCourseResponseDto[]> {
    const scheduledCourses = await this.scheduledCourseRepository.find({
      where: { instructorId },
      relations: ['instructor', 'sessions'],
      order: { createdAt: 'DESC' },
    });

    return scheduledCourses.map((course) => this.mapToResponseDto(course));
  }

  async getScheduledCoursesByCourseId(
    courseId: string,
  ): Promise<ScheduledCourseResponseDto[]> {
    const scheduledCourses = await this.scheduledCourseRepository.find({
      where: { courseId },
      relations: ['instructor', 'sessions'],
      order: { createdAt: 'DESC' },
    });

    return scheduledCourses.map((course) => this.mapToResponseDto(course));
  }

  async updateScheduledCourse(
    scheduledCourseId: string,
    updateData: Partial<CreateScheduledCourseDto>,
  ): Promise<ScheduledCourseResponseDto> {
    const scheduledCourse = await this.scheduledCourseRepository.findOne({
      where: { scheduledCourseId },
      relations: ['sessions'],
    });

    if (!scheduledCourse) {
      throw new NotFoundException(
        `Scheduled course with ID ${scheduledCourseId} not found`,
      );
    }

    // Update the scheduled course
    Object.assign(scheduledCourse, updateData);
    const updatedScheduledCourse =
      await this.scheduledCourseRepository.save(scheduledCourse);

    // Update course table's instructor_id if courseId exists and instructorId is being updated
    if (scheduledCourse.courseId && updateData.instructorId) {
      const course = await this.courseRepository.findOne({
        where: { courseId: scheduledCourse.courseId },
        relations: ['instructor'],
      });
      if (course) {
        const instructor = await this.userRepository.findOne({
          where: { userId: updateData.instructorId },
        });
        if (instructor) {
          course.instructor = instructor;
          await this.courseRepository.save(course);
          this.logger.log(
            `Updated instructor_id for course ${scheduledCourse.courseId} to ${updateData.instructorId}`,
          );
        }
      }
    }

    // Regenerate sessions if schedule changed
    if (
      updateData.startDate ||
      updateData.endDate ||
      updateData.daySchedules ||
      updateData.recurrence
    ) {
      // Delete existing future sessions
      await this.courseSessionRepository.delete({
        scheduledCourseId,
        status: SessionStatus.SCHEDULED,
      });

      // Generate new sessions
      await this.generateSessions(updatedScheduledCourse);
    }

    return this.mapToResponseDto(updatedScheduledCourse);
  }

  async deleteScheduledCourse(scheduledCourseId: string): Promise<void> {
    const scheduledCourse = await this.scheduledCourseRepository.findOne({
      where: { scheduledCourseId },
    });

    if (!scheduledCourse) {
      throw new NotFoundException(
        `Scheduled course with ID ${scheduledCourseId} not found`,
      );
    }

    // Delete all sessions first (cascade should handle this, but being explicit)
    await this.courseSessionRepository.delete({ scheduledCourseId });

    // Delete the scheduled course
    await this.scheduledCourseRepository.remove(scheduledCourse);
  }

  private validateScheduledCourseData(
    createDto: CreateScheduledCourseDto,
  ): void {
    const startDate = new Date(createDto.startDate);
    const endDate = new Date(createDto.endDate);

    // Validate end date is after start date
    if (endDate <= startDate) {
      throw new BadRequestException('End date must be after start date');
    }

    // Validate day selection based on recurrence type
    const selectedDays = Object.keys(createDto.daySchedules);

    if (createDto.recurrence === RecurrenceType.BI_WEEKLY) {
      // Bi-weekly: exactly 2 days must be selected
      if (selectedDays.length !== 2) {
        throw new BadRequestException(
          'Bi-weekly recurrence requires exactly 2 days to be selected',
        );
      }
    } else if (createDto.recurrence === RecurrenceType.CUSTOM) {
      // Custom: at least one day must be selected
      if (selectedDays.length === 0) {
        throw new BadRequestException(
          'Custom recurrence requires at least one day to be selected',
        );
      }
    } else if (createDto.recurrence === RecurrenceType.WEEKLY) {
      // Weekly: at least one day must be selected
      if (selectedDays.length === 0) {
        throw new BadRequestException(
          'Weekly recurrence requires at least one day to be selected in daySchedules',
        );
      }
    }

    // Validate time format and end time > start time for each day
    for (const [day, schedule] of Object.entries(createDto.daySchedules)) {
      if (!schedule) continue;

      const startTime = this.parseTime(schedule.startTime);
      const endTime = this.parseTime(schedule.endTime);

      if (endTime <= startTime) {
        throw new BadRequestException(
          `End time must be after start time for ${day}`,
        );
      }
    }

    // Validate registration dates if provided
    if (createDto.registrationStartDate && createDto.registrationEndDate) {
      const regStartDate = new Date(createDto.registrationStartDate);
      const regEndDate = new Date(createDto.registrationEndDate);

      if (regEndDate <= regStartDate) {
        throw new BadRequestException(
          'Registration end date must be after registration start date',
        );
      }
    }
  }

  private parseTime(timeString: string): number {
    const [hours, minutes] = timeString.split(':').map(Number);
    return hours * 60 + minutes; // Convert to minutes for comparison
  }

  private async generateSessions(
    scheduledCourse: ScheduledCourse,
  ): Promise<void> {
    const sessions: CourseSession[] = [];
    const startDate = new Date(scheduledCourse.startDate);
    const endDate = new Date(scheduledCourse.endDate);

    // Get selected days
    const selectedDays = Object.keys(
      scheduledCourse.daySchedules,
    ) as DayOfWeek[];
    const dayOfWeekMap = {
      [DayOfWeek.MONDAY]: 1,
      [DayOfWeek.TUESDAY]: 2,
      [DayOfWeek.WEDNESDAY]: 3,
      [DayOfWeek.THURSDAY]: 4,
      [DayOfWeek.FRIDAY]: 5,
      [DayOfWeek.SATURDAY]: 6,
      [DayOfWeek.SUNDAY]: 0,
    };

    // Calculate interval based on recurrence
    let interval = 1; // weeks
    if (scheduledCourse.recurrence === RecurrenceType.BI_WEEKLY) {
      interval = 2;
    } else if (scheduledCourse.recurrence === RecurrenceType.CUSTOM) {
      interval = scheduledCourse.customRecurrenceConfig?.interval || 1;
    }

    // Generate sessions
    let currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      for (const day of selectedDays) {
        const dayOfWeek = dayOfWeekMap[day];
        const sessionDate = new Date(currentDate);

        // Find the next occurrence of this day
        while (sessionDate.getDay() !== dayOfWeek) {
          sessionDate.setDate(sessionDate.getDate() + 1);
        }

        if (sessionDate <= endDate) {
          const daySchedule = scheduledCourse.daySchedules[day];
          if (daySchedule) {
            const session = this.courseSessionRepository.create({
              scheduledCourseId: scheduledCourse.scheduledCourseId,
              sessionDate: sessionDate,
              startTime: daySchedule.startTime,
              endTime: daySchedule.endTime,
              instructorId: scheduledCourse.instructorId,
              status: SessionStatus.SCHEDULED,
            });
            sessions.push(session);
          }
        }
      }

      // Move to next interval
      currentDate.setDate(currentDate.getDate() + 7 * interval);
    }

    // Save all sessions
    if (sessions.length > 0) {
      await this.courseSessionRepository.save(sessions);
    }
  }

  private mapToResponseDto(
    scheduledCourse: ScheduledCourse,
  ): ScheduledCourseResponseDto {
    return {
      scheduledCourseId: scheduledCourse.scheduledCourseId,
      courseId: scheduledCourse.courseId,
      courseName: scheduledCourse.courseName,
      instructorId: scheduledCourse.instructorId,
      instructorName:
        scheduledCourse.instructor?.firstName &&
        scheduledCourse.instructor?.lastName
          ? `${scheduledCourse.instructor.firstName} ${scheduledCourse.instructor.lastName}`
          : scheduledCourse.instructor?.email,
      startDate:
        scheduledCourse.startDate instanceof Date
          ? scheduledCourse.startDate.toISOString().split('T')[0]
          : scheduledCourse.startDate,
      endDate:
        scheduledCourse.endDate instanceof Date
          ? scheduledCourse.endDate.toISOString().split('T')[0]
          : scheduledCourse.endDate,
      recurrence: scheduledCourse.recurrence,
      daySchedules: scheduledCourse.daySchedules,
      registrationStartDate:
        scheduledCourse.registrationStartDate instanceof Date
          ? scheduledCourse.registrationStartDate.toISOString()
          : scheduledCourse.registrationStartDate || undefined,
      registrationEndDate:
        scheduledCourse.registrationEndDate instanceof Date
          ? scheduledCourse.registrationEndDate.toISOString()
          : scheduledCourse.registrationEndDate || undefined,
      totalCourseDurationWeeks:
        scheduledCourse.totalCourseDurationWeeks ?? undefined,
      isActive: scheduledCourse.isActive,
      createdAt: scheduledCourse.createdAt.toISOString(),
      updatedAt: scheduledCourse.updatedAt.toISOString(),
      sessions: scheduledCourse.sessions?.map((session) => ({
        sessionId: session.sessionId,
        sessionDate:
          session.sessionDate instanceof Date
            ? session.sessionDate.toISOString().split('T')[0]
            : session.sessionDate,
        startTime: session.startTime,
        endTime: session.endTime,
        status: session.status,
        meetingLink: session.meetingLink,
        meetingId: session.meetingId,
        passcode: session.passcode,
      })),
    };
  }
}
