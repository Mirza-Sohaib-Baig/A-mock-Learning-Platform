import {
    Injectable,
    NotFoundException,
    BadRequestException,
    ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Report } from '../entities/report.entity';
import { CourseEnrollment } from '../../courses/entities/course-enrollment.entity';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { GenerateReportDto } from '../dto/report-filters.dto';
import {
    ReportDto,
    ReportDataDto,
    ReportResponseDto,
    ReportListDto,
} from '../dto/report-response.dto';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class ReportsService {
    constructor(
        @InjectRepository(Report)
        private reportRepository: Repository<Report>,
        @InjectRepository(CourseEnrollment)
        private enrollmentRepository: Repository<CourseEnrollment>,
        @InjectRepository(User)
        private userRepository: Repository<User>,
        @InjectRepository(Course)
        private courseRepository: Repository<Course>,
    ) { }

    async generateReport(
        dto: GenerateReportDto,
        userId: string,
        user?: any,
    ): Promise<ReportResponseDto> {
        // Validate that at least one filter is provided
        const hasFilters = this.validateFilters(dto);
        if (!hasFilters) {
            throw new BadRequestException(
                'At least one filter or metric must be selected',
            );
        }

        // Build and execute query
        const queryResults = await this.buildAndExecuteQuery(dto, user);

        // Format the data
        const reportData = this.formatReportData(queryResults, dto);

        // Save report configuration to database
        const report = this.reportRepository.create({
            title: dto.title,
            createdBy: userId,
            filterConfig: dto,
            reportType: dto.outputType as any || 'table',
            outputFormat: dto.exportFormat as any || 'csv',
        });

        const savedReport = await this.reportRepository.save(report);

        // Generate filter summary
        const filterSummary = this.generateFilterSummary(dto);

        return {
            report: ReportDto.fromEntity(savedReport, filterSummary),
            data: reportData,
        };
    }

    async getReportById(
        reportId: string,
        userId: string,
        user?: any,
    ): Promise<ReportResponseDto> {
        const report = await this.reportRepository.findOne({
            where: { reportId },
        });

        if (!report) {
            throw new NotFoundException('Report not found');
        }

        // Verify ownership (unless superadmin)
        if (report.createdBy !== userId && !TenantFilterUtils.isSuperadmin(user)) {
            throw new ForbiddenException('You do not have access to this report');
        }

        // Regenerate report data using stored filters
        const filters = report.filterConfig as GenerateReportDto;
        const queryResults = await this.buildAndExecuteQuery(filters, user);
        const reportData = this.formatReportData(queryResults, filters);

        const filterSummary = this.generateFilterSummary(filters);

        return {
            report: ReportDto.fromEntity(report, filterSummary),
            data: reportData,
        };
    }

    async listReports(userId: string, user?: any): Promise<ReportListDto> {
        let query = this.reportRepository
            .createQueryBuilder('report')
            .orderBy('report.generatedAt', 'DESC');

        // Non-superadmins can only see their own reports
        if (!TenantFilterUtils.isSuperadmin(user)) {
            query = query.where('report.createdBy = :userId', { userId });
        }

        const reports = await query.getMany();

        const reportDtos = reports.map((report) => {
            const filterSummary = this.generateFilterSummary(
                report.filterConfig as GenerateReportDto,
            );
            return ReportDto.fromEntity(report, filterSummary);
        });

        return {
            reports: reportDtos,
            totalReports: reports.length,
        };
    }

    async deleteReport(
        reportId: string,
        userId: string,
        user?: any,
    ): Promise<void> {
        const report = await this.reportRepository.findOne({
            where: { reportId },
        });

        if (!report) {
            throw new NotFoundException('Report not found');
        }

        // Verify ownership (unless superadmin)
        if (report.createdBy !== userId && !TenantFilterUtils.isSuperadmin(user)) {
            throw new ForbiddenException('You do not have access to this report');
        }

        await this.reportRepository.delete(reportId);
    }

    private validateFilters(dto: GenerateReportDto): boolean {
        return !!(
            dto.userRoles?.length ||
            dto.statuses?.length ||
            dto.courseIds?.length ||
            dto.enrollmentDateRange ||
            dto.assessmentTypes?.length ||
            dto.engagementMetrics ||
            dto.evaluationMetrics ||
            dto.employmentMetrics ||
            dto.completionMetrics ||
            dto.organizationIds?.length ||
            dto.dateRange
        );
    }

    private async buildAndExecuteQuery(
        filters: GenerateReportDto,
        user?: any,
    ): Promise<any[]> {
        // Start with base query
        const query = this.enrollmentRepository
            .createQueryBuilder('enrollment')
            .leftJoin('enrollment.user', 'user')
            .leftJoin('enrollment.course', 'course')
            // Explicitly select required fields for raw query results
            .addSelect('user.firstName', 'user_firstName')
            .addSelect('user.lastName', 'user_lastName')
            .addSelect('enrollment.enrollmentDate', 'enrollment_enrollmentDate')
            .addSelect('enrollment.enrollmentStatus', 'enrollment_enrollmentStatus')
            .addSelect('course.title', 'course_title');

        // Track which joins we've added to avoid duplicates
        const joins = new Set<string>();

        // Apply user role filters
        if (filters.userRoles && filters.userRoles.length > 0) {
            if (!joins.has('roles')) {
                query.leftJoin('user.roles', 'role');
                joins.add('roles');
            }
            query.andWhere('role.name IN (:...roles)', { roles: filters.userRoles });
        }

        // Apply enrollment status filters
        if (filters.statuses && filters.statuses.length > 0) {
            const enrollmentStatuses = filters.statuses.filter((s) =>
                ['enrolled', 'completed', 'suspended'].includes(s.toLowerCase()),
            );
            const userStatuses = filters.statuses.filter((s) =>
                ['active', 'inactive'].includes(s.toLowerCase()),
            );

            if (enrollmentStatuses.length > 0) {
                query.andWhere('enrollment.enrollmentStatus IN (:...enrollmentStatuses)', {
                    enrollmentStatuses: enrollmentStatuses.map((s) => s.toLowerCase()),
                });
            }

            if (userStatuses.length > 0) {
                // User status is an integer: 1 = active, 0 = inactive
                const statusValues = userStatuses.map((s) =>
                    s.toLowerCase() === 'active' ? 1 : 0,
                );
                query.andWhere('user.status IN (:...userStatuses)', {
                    userStatuses: statusValues,
                });
            }
        }

        // Apply course filters
        if (filters.courseIds && filters.courseIds.length > 0) {
            query.andWhere('course.courseId IN (:...courseIds)', {
                courseIds: filters.courseIds,
            });
        }

        // Apply enrollment date range
        if (filters.enrollmentDateRange) {
            query.andWhere('enrollment.enrollmentDate >= :enrollmentFrom', {
                enrollmentFrom: new Date(filters.enrollmentDateRange.from),
            });
            query.andWhere('enrollment.enrollmentDate <= :enrollmentTo', {
                enrollmentTo: new Date(filters.enrollmentDateRange.to),
            });
        }

        // Apply general date range filter
        if (filters.dateRange) {
            query.andWhere('enrollment.enrollmentDate >= :dateFrom', {
                dateFrom: new Date(filters.dateRange.from),
            });
            query.andWhere('enrollment.enrollmentDate <= :dateTo', {
                dateTo: new Date(filters.dateRange.to),
            });
        }

        // Apply organization filters
        if (filters.organizationIds && filters.organizationIds.length > 0) {
            if (!joins.has('userOrganizations')) {
                query.leftJoin('user.userOrganizations', 'userOrg');
                joins.add('userOrganizations');
            }
            query.andWhere('userOrg.organizationId IN (:...orgIds)', {
                orgIds: filters.organizationIds,
            });
        }

        // Apply tenant filtering automatically
        if (user && !TenantFilterUtils.isSuperadmin(user)) {
            if (!joins.has('userOrganizations')) {
                query.leftJoin('user.userOrganizations', 'userOrg');
                joins.add('userOrganizations');
            }
            TenantFilterUtils.getOrganizationQueryBuilderConditions(
                query,
                user,
                'course.organizationId',
            );
        }

        // Add assessment data if needed
        if (
            (filters.assessmentTypes && filters.assessmentTypes.length > 0) ||
            filters.evaluationMetrics?.scores ||
            filters.evaluationMetrics?.attempts
        ) {
            query
                .leftJoin('exam_instances', 'examInstance', 'examInstance.userId = user.userId')
                .leftJoin('exams', 'exam', 'exam.examId = examInstance.examId')
                .leftJoin('course_quiz_attempts', 'quizAttempt', 'quizAttempt.userId = user.userId')
                .leftJoin('course_quizzes', 'quiz', 'quiz.quizId = quizAttempt.quizId');

            // Filter by assessment types
            if (filters.assessmentTypes && filters.assessmentTypes.length > 0) {
                const examCategories = filters.assessmentTypes
                    .filter((t) =>
                        [
                            'pre_assessment',
                            'post_assessment',
                            'practicum',
                            'proctored',
                            'quiz',
                        ].includes(t.toLowerCase()),
                    )
                    .map((t) => t.toLowerCase());

                if (examCategories.length > 0) {
                    query.andWhere(
                        '(exam.examCategory IN (:...examCategories) OR quiz.quizType IN (:...quizTypes))',
                        {
                            examCategories,
                            quizTypes: examCategories,
                        },
                    );
                }
            }

            // Add selection for scores and attempts
            if (filters.evaluationMetrics?.scores) {
                query
                    .addSelect('COALESCE(examInstance.score, quizAttempt.score, 0)', 'assessmentScore')
                    .addSelect('COALESCE(examInstance.percentage, quizAttempt.percentage, 0)', 'assessmentPercentage');
            }

            if (filters.evaluationMetrics?.attempts) {
                query
                    .addSelect('COALESCE(examInstance.attemptNumber, quizAttempt.attemptNumber, 0)', 'attemptCount');
            }
        }

        // Track if we need GROUP BY (when using aggregate functions)
        let needsGroupBy = false;

        // Add engagement metrics if needed
        if (
            filters.engagementMetrics?.activityHours ||
            filters.engagementMetrics?.loginFrequency
        ) {
            if (filters.engagementMetrics.activityHours) {
                query
                    .leftJoin('learner_activities', 'activity', 'activity.userId = user.userId')
                    .addSelect('COALESCE(SUM(activity.durationMinutes), 0)', 'totalActivityMinutes');
                needsGroupBy = true;
            }

            if (filters.engagementMetrics.loginFrequency) {
                query.addSelect('user.lastActive', 'lastActive');
            }
        }

        // Add employment metrics if needed
        if (filters.employmentMetrics) {
            query.leftJoin('employment_history', 'employment', 'employment.user_id = user.userId');

            if (filters.employmentMetrics.employmentStatus) {
                query
                    .addSelect('employment.isCurrent', 'isCurrentlyEmployed')
                    .addSelect('employment.employmentType', 'employmentType');
            }

            if (filters.employmentMetrics.wages) {
                query
                    .addSelect('employment.salary', 'salary')
                    .addSelect('employment.salaryCurrency', 'salaryCurrency');
            }

            // Only include current employment
            query.andWhere(
                '(employment.isCurrent = :current OR employment.isCurrent IS NULL)',
                { current: true },
            );
        }

        // Add completion metrics if needed
        if (filters.completionMetrics?.courseCompletion) {
            query
                .leftJoin('course_progress_unified', 'progress',
                    'progress.course_id = enrollment.course_id AND progress.user_id = enrollment.user_id')
                .addSelect('progress.overall_progress_percentage', 'progressPercentage')
                .addSelect('progress.overall_completion_status', 'completionStatus')
                .addSelect('enrollment.completionDate', 'completionDate');
        }

        // Apply GROUP BY if needed (when using aggregate functions like SUM)
        if (needsGroupBy) {
            query
                .groupBy('enrollment.enrollmentId')
                .addGroupBy('user.userId')
                .addGroupBy('user.firstName')
                .addGroupBy('user.lastName')
                .addGroupBy('course.courseId')
                .addGroupBy('course.title')
                .addGroupBy('enrollment.enrollmentDate')
                .addGroupBy('enrollment.enrollmentStatus');

            // Add optional fields to GROUP BY if they were selected
            if (filters.engagementMetrics?.loginFrequency) {
                query.addGroupBy('user.lastActive');
            }

            if (filters.completionMetrics?.courseCompletion) {
                query
                    .addGroupBy('progress.overall_progress_percentage')
                    .addGroupBy('progress.overall_completion_status')
                    .addGroupBy('enrollment.completionDate');
            }

            if (filters.employmentMetrics?.employmentStatus) {
                query
                    .addGroupBy('employment.isCurrent')
                    .addGroupBy('employment.employmentType');
            }

            if (filters.employmentMetrics?.wages) {
                query
                    .addGroupBy('employment.salary')
                    .addGroupBy('employment.salaryCurrency');
            }

            if (filters.evaluationMetrics?.scores) {
                // These are aggregate functions (COALESCE with MAX/MIN), so they don't need GROUP BY
                // But if we have other non-aggregate fields from exam/quiz tables, they would need it
            }

            if (filters.evaluationMetrics?.attempts) {
                // Same as above - COALESCE is fine in SELECT with GROUP BY
            }
        }

        // Apply sorting
        const sortBy = filters.sortBy || 'enrollmentDate';
        const sortOrder = filters.sortOrder || 'DESC';

        switch (sortBy) {
            case 'learnerName':
                query.orderBy('user.firstName', sortOrder).addOrderBy('user.lastName', sortOrder);
                break;
            case 'courseName':
                query.orderBy('course.title', sortOrder);
                break;
            case 'completionRate':
                if (filters.completionMetrics?.courseCompletion) {
                    query.orderBy('progress.overall_progress_percentage', sortOrder);
                } else {
                    query.orderBy('enrollment.progressPercentage', sortOrder);
                }
                break;
            case 'enrollmentDate':
            default:
                query.orderBy('enrollment.enrollmentDate', sortOrder);
                break;
        }

        // Execute query
        const results = await query.getRawMany();
        return results;
    }

    private formatReportData(
        queryResults: any[],
        filters: GenerateReportDto,
    ): ReportDataDto {
        // Determine columns based on selected metrics
        const columns = this.determineColumns(filters);

        // Format rows
        const rows = queryResults.map((result) => this.formatRow(result, filters));

        return {
            columns,
            rows,
            totalRecords: queryResults.length,
        };
    }

    private determineColumns(filters: GenerateReportDto): string[] {
        const columns: string[] = [
            'Student Name',
            'Course Title',
            'Enrollment Date',
            'Status',
        ];

        if (filters.completionMetrics?.courseCompletion) {
            columns.push('Completion %');
        }

        if (filters.evaluationMetrics?.scores) {
            columns.push('Assessment Score');
        }

        if (filters.evaluationMetrics?.attempts) {
            columns.push('Attempts');
        }

        if (filters.engagementMetrics?.activityHours) {
            columns.push('Activity Hours');
        }

        if (filters.engagementMetrics?.loginFrequency) {
            columns.push('Last Login');
        }

        if (filters.employmentMetrics?.employmentStatus) {
            columns.push('Employment Status');
        }

        if (filters.employmentMetrics?.wages) {
            columns.push('Salary');
        }

        return columns;
    }

    private formatRow(result: any, filters: GenerateReportDto): any[] {
        const row: any[] = [
            `${result.user_firstName || ''} ${result.user_lastName || ''}`.trim() ||
            'N/A',
            result.course_title || 'N/A',
            result.enrollment_enrollmentDate
                ? new Date(result.enrollment_enrollmentDate).toLocaleDateString()
                : 'N/A',
            result.enrollment_enrollmentStatus || 'N/A',
        ];

        if (filters.completionMetrics?.courseCompletion) {
            const progress = result.progressPercentage || result.enrollment_progressPercentage || 0;
            row.push(`${Math.round(progress)}%`);
        }

        if (filters.evaluationMetrics?.scores) {
            const score = result.assessmentScore || result.assessmentPercentage || 0;
            row.push(`${Math.round(score)}%`);
        }

        if (filters.evaluationMetrics?.attempts) {
            row.push(result.attemptCount || 0);
        }

        if (filters.engagementMetrics?.activityHours) {
            const hours = Math.round((result.totalActivityMinutes || 0) / 60);
            row.push(`${hours} hrs`);
        }

        if (filters.engagementMetrics?.loginFrequency) {
            const lastActive = result.lastActive || result.user_lastActive;
            row.push(
                lastActive ? new Date(lastActive).toLocaleDateString() : 'Never',
            );
        }

        if (filters.employmentMetrics?.employmentStatus) {
            const status = result.isCurrentlyEmployed
                ? `Employed (${result.employmentType || 'N/A'})`
                : 'Unemployed';
            row.push(status);
        }

        if (filters.employmentMetrics?.wages) {
            const salary = result.salary
                ? `${result.salaryCurrency || 'USD'} ${result.salary}`
                : 'N/A';
            row.push(salary);
        }

        return row;
    }

    private generateFilterSummary(filters: GenerateReportDto): string {
        const parts: string[] = [];

        if (filters.userRoles?.length) {
            parts.push(`Roles: ${filters.userRoles.join(', ')}`);
        }

        if (filters.courseIds?.length) {
            parts.push(`${filters.courseIds.length} course(s) selected`);
        }

        if (filters.statuses?.length) {
            parts.push(`Status: ${filters.statuses.join(', ')}`);
        }

        if (filters.enrollmentDateRange) {
            parts.push(
                `Enrolled: ${filters.enrollmentDateRange.from} to ${filters.enrollmentDateRange.to}`,
            );
        }

        if (filters.assessmentTypes?.length) {
            parts.push(`Assessments: ${filters.assessmentTypes.join(', ')}`);
        }

        if (filters.organizationIds?.length) {
            parts.push(`${filters.organizationIds.length} organization(s)`);
        }

        return parts.length > 0 ? parts.join(' | ') : 'No filters applied';
    }
}

