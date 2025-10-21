import { Injectable } from '@nestjs/common';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import { Course } from '../entities/course.entity';
import { FindCoursesDto, SortOrder } from '../dto/find-courses.dto';
import { CourseWithEnrollmentCount } from '../dto/paginated-courses-response.dto';
import { EnrollmentStatus } from '../entities/course-enrollment.entity';
import { UserFilterUtils } from '../../../common/utils/user-filter.utils';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class CourseRepository {
  constructor(
    @InjectRepository(Course)
    private readonly repository: Repository<Course>,
  ) {}

  async findAll(
    params: FindCoursesDto,
    userId?: string,
    isSuperadmin?: boolean,
    user?: any,
  ): Promise<{ items: CourseWithEnrollmentCount[]; total: number }> {
    const { search, page = 1, limit = 10, sortOrder = SortOrder.DESC } = params;

    // First, get the courses with instructor information
    const baseQuery = this.repository
      .createQueryBuilder('course')
      .leftJoinAndSelect('course.instructor', 'instructor')
      .leftJoinAndSelect('course.creator', 'creator');

    // Apply tenant-based filtering (organization isolation)
    if (user) {
      // Use TenantFilterUtils for proper organization-based filtering
      TenantFilterUtils.getOrganizationQueryBuilderConditions(
        baseQuery,
        user,
        'course.organizationId'
      );
    } else if (userId && !isSuperadmin) {
      // Fallback to old user-based filtering if no user object
      baseQuery.andWhere(
        '(course.created_by = :userId OR course.instructor_id = :userId)',
        { userId }
      );
    }

    if (search) {
      baseQuery.andWhere(
        'course.title ILIKE :search OR course.description ILIKE :search',
        { search: `%${search}%` },
      );
    }

    // Order by creation date in descending order (newest first)
    baseQuery.orderBy('course.dateCreated', sortOrder);

    // Get total count for pagination
    const total = await baseQuery.getCount();

    // Apply pagination
    const offset = (page - 1) * limit;
    baseQuery.skip(offset).take(limit);

    const courses = await baseQuery.getMany();

    // Get enrollment counts for these courses in a separate query
    const courseIds = courses.map((course) => course.courseId);
    let enrollmentCounts: any[] = [];

    if (courseIds.length > 0) {
      enrollmentCounts = await this.repository
        .createQueryBuilder('course')
        .leftJoin(
          'course.enrollments',
          'enrollment',
          'enrollment.enrollmentStatus = :enrolledStatus',
          { enrolledStatus: EnrollmentStatus.ENROLLED },
        )
        .select('course.courseId', 'courseId')
        .addSelect('COUNT(enrollment.enrollmentId)', 'enrolledStudentsCount')
        .where('course.courseId IN (:...courseIds)', { courseIds })
        .groupBy('course.courseId')
        .getRawMany();
    }

    // Create a map of course ID to enrollment count
    const enrollmentCountMap = enrollmentCounts.reduce(
      (map, row) => {
        map[row.courseId] = parseInt(row.enrolledStudentsCount || '0', 10);
        return map;
      },
      {} as Record<string, number>,
    );

    // Map the enrollment counts to the course entities
    const items: CourseWithEnrollmentCount[] = courses.map((course) => ({
      ...course,
      enrolledStudentsCount: enrollmentCountMap[course.courseId] || 0,
    }));

    return { items, total };
  }

  async findOne(courseId: string): Promise<Course | null> {
    return this.repository.findOne({
      where: { courseId },
      relations: ['instructor', 'creator'],
    });
  }

  async create(courseData: Partial<Course>): Promise<Course> {
    const course = this.repository.create(courseData);
    return this.repository.save(course);
  }

  async update(
    courseId: string,
    courseData: Partial<Course>,
  ): Promise<Course | null> {
    const result = await this.repository.update(courseId, courseData);
    if (result.affected === 0) {
      return null;
    }
    return this.findOne(courseId);
  }

  async delete(courseId: string): Promise<boolean> {
    const result = await this.repository.delete(courseId);
    return (result.affected ?? 0) > 0;
  }
}
