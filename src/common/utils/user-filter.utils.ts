import { User } from '../../modules/users/entities/user.entity';
import { SYSTEM_PERMISSIONS } from '../constants/permissions.constants';

/**
 * Utility functions for user-based data filtering
 */
export class UserFilterUtils {
  /**
   * Check if a user is a superadmin (full system access)
   * Note: Regular 'admin' role is now organization-scoped, not system-wide
   * Checks via permission, not role name
   */
  static isSuperadmin(user: any): boolean {
    if (!user) return false;

    // Check permissions array (loaded from JWT strategy)
    if (user.permissions && Array.isArray(user.permissions)) {
      return user.permissions.includes(SYSTEM_PERMISSIONS.SUPERADMIN);
    }

    // Fallback: check if permissions is a Set
    if (user.permissions && user.permissions instanceof Set) {
      return user.permissions.has(SYSTEM_PERMISSIONS.SUPERADMIN);
    }

    return false;
  }

  /**
   * Get user-based filter conditions for courses
   * Returns conditions that show courses where user is either creator or instructor
   */
  static getCourseFilterConditions(userId: string, isSuperadmin: boolean) {
    if (isSuperadmin) {
      return {}; // Superadmin sees all courses
    }

    return {
      $or: [
        { createdBy: userId }, // Courses created by the user
        { instructor: { userId } }, // Courses where user is the instructor
      ],
    };
  }

  /**
   * Get user-based filter conditions for exams
   * Returns conditions that show exams where user is either creator or course instructor
   */
  static getExamFilterConditions(userId: string, isSuperadmin: boolean) {
    if (isSuperadmin) {
      return {}; // Superadmin sees all exams
    }

    return {
      $or: [
        { createdBy: userId }, // Exams created by the user
        { 'course.instructor.userId': userId }, // Exams for courses where user is instructor
      ],
    };
  }

  /**
   * Get user-based filter conditions for resources
   * Returns conditions that show resources uploaded by the user
   */
  static getResourceFilterConditions(userId: string, isSuperadmin: boolean) {
    if (isSuperadmin) {
      return {}; // Superadmin sees all resources
    }

    return {
      uploadedById: userId, // Resources uploaded by the user
    };
  }

  /**
   * Get user-based filter conditions for users (admin panel)
   * Regular users can only see themselves, superadmin sees all
   */
  static getUserFilterConditions(userId: string, isSuperadmin: boolean) {
    if (isSuperadmin) {
      return {}; // Superadmin sees all users
    }

    return {
      userId: userId, // Users can only see themselves
    };
  }

  /**
   * Add user-based filtering to a TypeORM query builder
   */
  static addCourseFilterToQueryBuilder(
    queryBuilder: any,
    userId: string,
    isSuperadmin: boolean,
    alias: string = 'course',
  ) {
    if (!isSuperadmin) {
      queryBuilder.andWhere(
        `(${alias}.created_by = :userId OR ${alias}.instructor_id = :userId)`,
        { userId },
      );
    }
    return queryBuilder;
  }

  /**
   * Add user-based filtering to a TypeORM query builder for exams
   */
  static addExamFilterToQueryBuilder(
    queryBuilder: any,
    userId: string,
    isSuperadmin: boolean,
    alias: string = 'exam',
  ) {
    if (!isSuperadmin) {
      queryBuilder
        .leftJoin(`${alias}.course`, 'course')
        .andWhere(
          `(${alias}.created_by = :userId OR course.instructor_id = :userId)`,
          { userId },
        );
    }
    return queryBuilder;
  }

  /**
   * Add user-based filtering to a TypeORM query builder for resources
   */
  static addResourceFilterToQueryBuilder(
    queryBuilder: any,
    userId: string,
    isSuperadmin: boolean,
    alias: string = 'resource',
  ) {
    if (!isSuperadmin) {
      queryBuilder.andWhere(`${alias}.uploaded_by_id = :userId`, { userId });
    }
    return queryBuilder;
  }

  /**
   * Add user-based filtering to a TypeORM query builder for users
   */
  static addUserFilterToQueryBuilder(
    queryBuilder: any,
    userId: string,
    isSuperadmin: boolean,
    alias: string = 'user',
  ) {
    if (!isSuperadmin) {
      queryBuilder.andWhere(`${alias}.user_id = :userId`, { userId });
    }
    return queryBuilder;
  }
}
