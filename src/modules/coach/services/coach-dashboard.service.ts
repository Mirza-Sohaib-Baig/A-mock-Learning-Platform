import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CourseCoachAssignment } from '../../courses/entities/course-coach-assignment.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { Case, CaseStatus } from '../../case-management/entities/case.entity';
import {
  CoachDashboardResponseDto,
  AssignedStudentsDto,
  UniqueStudentsCoachedDto,
  FlaggedStudentsDto,
  FlaggedStudentsCountDto,
} from '../dto/coach-dashboard.dto';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class CoachDashboardService {
  private readonly logger = new Logger(CoachDashboardService.name);

  constructor(
    @InjectRepository(CourseCoachAssignment)
    private courseCoachAssignmentRepository: Repository<CourseCoachAssignment>,
    @InjectRepository(CourseEnrollment)
    private enrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(Case)
    private caseRepository: Repository<Case>,
  ) {}

  /**
   * Get coach dashboard data
   */
  async getDashboardData(
    user: any,
  ): Promise<CoachDashboardResponseDto> {
    try {
      const coachId = user.userId;
      const organizationIds = TenantFilterUtils.getUserOrganizationIds(user);

      if (organizationIds.length === 0) {
        this.logger.warn(
          `Coach ${coachId} has no organization access`,
        );
        return this.getEmptyDashboard();
      }

      // Get all metrics in parallel
      const [assignedStudents, uniqueStudentsCoached, flaggedStudents] =
        await Promise.all([
          this.getAssignedStudents(coachId, organizationIds),
          this.getUniqueStudentsCoached(coachId, organizationIds),
          this.getFlaggedStudents(coachId, organizationIds),
        ]);

      return {
        assignedStudents,
        uniqueStudentsCoached,
        flaggedStudents,
      };
    } catch (error) {
      this.logger.error('Error in getDashboardData:', error);
      return this.getEmptyDashboard();
    }
  }

  /**
   * Get assigned students (count of students enrolled in courses assigned to the coach)
   */
  private async getAssignedStudents(
    coachId: string,
    organizationIds: string[],
  ): Promise<AssignedStudentsDto> {
    try {
      // Get all courses assigned to this coach
      const assignedCourses = await this.courseCoachAssignmentRepository
        .createQueryBuilder('assignment')
        .innerJoin('assignment.course', 'course')
        .where('assignment.coachId = :coachId', { coachId })
        .andWhere('course.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .select('assignment.courseId')
        .getMany();

      if (assignedCourses.length === 0) {
        return { total: 0 };
      }

      const courseIds = assignedCourses.map((a) => a.courseId);

      // Count unique students enrolled in these courses
      const uniqueStudents = await this.enrollmentRepository
        .createQueryBuilder('enrollment')
        .where('enrollment.courseId IN (:...courseIds)', { courseIds })
        .select('DISTINCT enrollment.userId')
        .getRawMany();

      return {
        total: uniqueStudents.length,
      };
    } catch (error) {
      this.logger.error('Error in getAssignedStudents:', error);
      return { total: 0 };
    }
  }

  /**
   * Get unique students coached (count of unique learners flagged by the coach)
   */
  private async getUniqueStudentsCoached(
    coachId: string,
    organizationIds: string[],
  ): Promise<UniqueStudentsCoachedDto> {
    try {
      // Count unique learners from cases where the coach is assigned
      const uniqueLearners = await this.caseRepository
        .createQueryBuilder('case')
        .where('case.assignedTo = :coachId', { coachId })
        .andWhere('case.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .select('DISTINCT case.learnerId')
        .getRawMany();

      return {
        total: uniqueLearners.length,
      };
    } catch (error) {
      this.logger.error('Error in getUniqueStudentsCoached:', error);
      return { total: 0 };
    }
  }

  /**
   * Get flagged students (count management of learners flagged by the coach)
   */
  private async getFlaggedStudents(
    coachId: string,
    organizationIds: string[],
  ): Promise<FlaggedStudentsDto> {
    try {
      // Get all cases assigned to this coach
      const cases = await this.caseRepository
        .createQueryBuilder('case')
        .where('case.assignedTo = :coachId', { coachId })
        .andWhere('case.organizationId IN (:...organizationIds)', {
          organizationIds,
        })
        .select(['case.status'])
        .getMany();

      // Count cases by status
      const countByStatus = {
        open: 0,
        inProgress: 0,
        resolved: 0,
        closed: 0,
      };

      cases.forEach((caseItem) => {
        switch (caseItem.status) {
          case CaseStatus.OPEN:
            countByStatus.open++;
            break;
          case CaseStatus.IN_PROGRESS:
            countByStatus.inProgress++;
            break;
          case CaseStatus.RESOLVED:
            countByStatus.resolved++;
            break;
          case CaseStatus.CLOSED:
            countByStatus.closed++;
            break;
        }
      });

      const count: FlaggedStudentsCountDto = {
        total: cases.length,
        open: countByStatus.open,
        inProgress: countByStatus.inProgress,
        resolved: countByStatus.resolved,
        closed: countByStatus.closed,
      };

      return {
        count,
      };
    } catch (error) {
      this.logger.error('Error in getFlaggedStudents:', error);
      return {
        count: {
          total: 0,
          open: 0,
          inProgress: 0,
          resolved: 0,
          closed: 0,
        },
      };
    }
  }

  /**
   * Get empty dashboard response
   */
  private getEmptyDashboard(): CoachDashboardResponseDto {
    return {
      assignedStudents: { total: 0 },
      uniqueStudentsCoached: { total: 0 },
      flaggedStudents: {
        count: {
          total: 0,
          open: 0,
          inProgress: 0,
          resolved: 0,
          closed: 0,
        },
      },
    };
  }
}

