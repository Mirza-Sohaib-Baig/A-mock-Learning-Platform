import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { CourseEnrollment, EnrollmentStatus } from '../entities/course-enrollment.entity';
import { Course } from '../entities/course.entity';
import { User } from '../../users/entities/user.entity';

@Injectable()
export class CourseEnrollmentService {
  constructor(
    @InjectRepository(CourseEnrollment)
    private enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * Enroll a single student in a course
   */
  async enrollStudent(courseId: string, userId: string): Promise<CourseEnrollment> {
    // Check if course exists
    const course = await this.courseRepository.findOne({ where: { courseId } });
    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Check if user exists
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    // Check if already enrolled
    const existingEnrollment = await this.enrollmentRepository.findOne({
      where: { courseId, userId }
    });

    if (existingEnrollment) {
      if (existingEnrollment.enrollmentStatus === EnrollmentStatus.DROPPED) {
        // Re-enroll if previously dropped
        existingEnrollment.enrollmentStatus = EnrollmentStatus.ENROLLED;
        existingEnrollment.enrollmentDate = new Date();
        existingEnrollment.progressPercentage = 0;
        return await this.enrollmentRepository.save(existingEnrollment);
      } else {
        throw new ConflictException(`User ${userId} is already enrolled in course ${courseId}`);
      }
    }

    // Create new enrollment
    const enrollment = this.enrollmentRepository.create({
      courseId,
      userId,
      enrollmentStatus: EnrollmentStatus.ENROLLED,
      enrollmentDate: new Date(),
      progressPercentage: 0,
    });

    return await this.enrollmentRepository.save(enrollment);
  }

  /**
   * Enroll multiple students in a course
   */
  async enrollStudents(courseId: string, userIds: string[]): Promise<CourseEnrollment[]> {
    // Check if course exists
    const course = await this.courseRepository.findOne({ where: { courseId } });
    if (!course) {
      throw new NotFoundException(`Course with ID ${courseId} not found`);
    }

    // Check if all users exist
    const users = await this.userRepository.find({ where: { userId: In(userIds) } });
    if (users.length !== userIds.length) {
      const foundUserIds = users.map(u => u.userId);
      const missingUserIds = userIds.filter(id => !foundUserIds.includes(id));
      throw new NotFoundException(`Users not found: ${missingUserIds.join(', ')}`);
    }

    // Check existing enrollments
    const existingEnrollments = await this.enrollmentRepository.find({
      where: { courseId, userId: In(userIds) }
    });

    const existingUserIds = existingEnrollments.map(e => e.userId);
    const newUserIds = userIds.filter(id => !existingUserIds.includes(id));

    const enrollments: CourseEnrollment[] = [];

    // Handle existing enrollments (re-enroll if dropped)
    for (const existing of existingEnrollments) {
      if (existing.enrollmentStatus === EnrollmentStatus.DROPPED) {
        existing.enrollmentStatus = EnrollmentStatus.ENROLLED;
        existing.enrollmentDate = new Date();
        existing.progressPercentage = 0;
        enrollments.push(await this.enrollmentRepository.save(existing));
      }
    }

    // Create new enrollments
    for (const userId of newUserIds) {
      const enrollment = this.enrollmentRepository.create({
        courseId,
        userId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
        enrollmentDate: new Date(),
        progressPercentage: 0,
      });
      enrollments.push(await this.enrollmentRepository.save(enrollment));
    }

    return enrollments;
  }

  /**
   * Update enrollment status
   */
  async updateEnrollmentStatus(
    courseId: string, 
    userId: string, 
    status: EnrollmentStatus
  ): Promise<CourseEnrollment> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { courseId, userId }
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment not found for course ${courseId} and user ${userId}`);
    }

    enrollment.enrollmentStatus = status;
    
    if (status === EnrollmentStatus.COMPLETED) {
      enrollment.completionDate = new Date();
      enrollment.progressPercentage = 100;
    }

    return await this.enrollmentRepository.save(enrollment);
  }

  /**
   * Get all enrollments for a course
   */
  async getCourseEnrollments(courseId: string): Promise<CourseEnrollment[]> {
    return await this.enrollmentRepository.find({
      where: { courseId },
      relations: ['user'],
      order: { enrollmentDate: 'ASC' }
    });
  }

  /**
   * Get all enrollments for a user
   */
  async getUserEnrollments(userId: string): Promise<CourseEnrollment[]> {
    return await this.enrollmentRepository.find({
      where: { userId },
      relations: ['course'],
      order: { enrollmentDate: 'DESC' }
    });
  }

  /**
   * Check if user is enrolled in course
   */
  async isUserEnrolled(courseId: string, userId: string): Promise<boolean> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { 
        courseId, 
        userId, 
        enrollmentStatus: In([EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED]) 
      }
    });
    return !!enrollment;
  }

  /**
   * Get enrollment count for a course
   */
  async getCourseEnrollmentCount(courseId: string): Promise<number> {
    return await this.enrollmentRepository.count({
      where: { 
        courseId, 
        enrollmentStatus: In([EnrollmentStatus.ENROLLED, EnrollmentStatus.COMPLETED]) 
      }
    });
  }

  /**
   * Remove student from course (drop enrollment)
   */
  async dropStudent(courseId: string, userId: string): Promise<void> {
    const enrollment = await this.enrollmentRepository.findOne({
      where: { courseId, userId }
    });

    if (!enrollment) {
      throw new NotFoundException(`Enrollment not found for course ${courseId} and user ${userId}`);
    }

    enrollment.enrollmentStatus = EnrollmentStatus.DROPPED;
    await this.enrollmentRepository.save(enrollment);
  }
}
