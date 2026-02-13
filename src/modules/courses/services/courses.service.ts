import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, In } from 'typeorm';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { UserFilterUtils } from '../../../common/utils/user-filter.utils';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';
import {
  UnifiedCourseProgress,
  UnifiedCompletionStatus,
  UnifiedSuccessStatus,
  ProgressCalculationMethod,
} from '../../scorm-progress/entities/unified-course-progress.entity';
import { User } from '../../users/entities/user.entity';
import {
  CourseOutlineDataDto,
  CourseOutlineResponseDto,
} from '../dto/course-outline-response.dto';
import {
  CompletionStatus,
  CourseProgressSummaryDto,
  LessonProgressDto,
  ModuleProgressDto,
} from '../dto/course-progress-response.dto';
import { CreateCourseDto } from '../dto/create-course.dto';
import { FileResponseDto } from '../dto/file-response.dto';
import { FindCoursesDto } from '../dto/find-courses.dto';
import { PaginatedCoursesResponseDto } from '../dto/paginated-courses-response.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { UploadFileDto } from '../dto/upload-file.dto'; // Add FileType import
import {
  CourseEnrollment,
  EnrollmentStatus,
} from '../entities/course-enrollment.entity';
import { Course } from '../entities/course.entity';
import { ScheduledCourse } from '../entities/scheduled-course.entity';
import { CourseSession } from '../entities/course-session.entity';
import { CourseCoachAssignment } from '../entities/course-coach-assignment.entity';
import { Role } from '../../roles/entities/role.entity';
import { IsNull } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { CourseRepository } from '../repositories/course.repository';
import { CourseEnrollmentService } from './course-enrollment.service';
import { MuxService } from './mux.service';
import { SpacesService } from './spaces.service';
import { ExamsService } from '../../exams/services/exams.service';
import { AssignmentValidator } from '../utils/assignment-validator.util';

@Injectable()
export class CoursesService {
  private readonly logger = new Logger(CoursesService.name);

  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(CourseEnrollment)
    private readonly courseEnrollmentRepository: Repository<CourseEnrollment>,
    @InjectRepository(UnifiedCourseProgress)
    private readonly unifiedProgressRepository: Repository<UnifiedCourseProgress>,
    @InjectRepository(UserOrganization)
    private readonly userOrganizationRepository: Repository<UserOrganization>,
    @InjectRepository(ScheduledCourse)
    private readonly scheduledCourseRepository: Repository<ScheduledCourse>,
    @InjectRepository(CourseSession)
    private readonly courseSessionRepository: Repository<CourseSession>,
    @InjectRepository(CourseCoachAssignment)
    private readonly courseCoachAssignmentRepository: Repository<CourseCoachAssignment>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    private readonly courseRepo: CourseRepository,
    private readonly spacesService: SpacesService,
    private readonly muxService: MuxService, // Add this line
    private readonly examsService: ExamsService,
    private readonly enrollmentService: CourseEnrollmentService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Resolve course imageUrl to a full SAS URL when it's a blob path in our course-images container.
   * If imageUrl is an external URL (starts with http), return as-is.
   * For blob paths: returns full SAS URL; on SAS failure falls back to full blob URL (same format as bucketUrl).
   * Public so other modules (e.g. instructor/learner dashboard) can use the same resolution.
   */
  async resolveCourseImageUrl(
    imageUrl: string | null | undefined,
  ): Promise<string | null> {
    if (!imageUrl) return null;
    if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
      return imageUrl;
    }
    const containerName =
      this.spacesService.getCourseImagesContainerName();
    try {
      // SAS valid for 1 year for course images
      return await this.spacesService.getDownloadUrl(
        containerName,
        imageUrl,
        31536000,
      );
    } catch (error) {
      this.logger.warn(
        `Failed to generate SAS for course image ${imageUrl}, using blob URL: ${error?.message}`,
      );
      // Fallback: return full blob URL (same format as bucketUrl) so frontend always gets a full URL
      return this.spacesService.generateBlobUrl(containerName, imageUrl);
    }
  }

  async create(
    createCourseDto: CreateCourseDto,
    createdByUserId?: string,
    user?: any,
    imageFile?: Express.Multer.File,
  ): Promise<Course> {
    // Extract instructorId, organizationId, and coachIds from DTO
    const {
      instructorId,
      organizationId,
      coachIds,
      coaches,
      ...courseData
    } = createCourseDto;
    const finalCoachIds = coachIds || coaches;

    // Create course object
    const course = this.courseRepository.create(courseData);

    // Set the creator of the course
    if (createdByUserId) {
      course.createdBy = createdByUserId;
    }

    // Set organization ID based on user role
    const isSuperadmin = user ? TenantFilterUtils.isSuperadmin(user) : false;

    if (isSuperadmin) {
      // Superadmin can choose which organization to create the course for
      // Use organizationId from payload if provided, otherwise leave it null
      if (organizationId) {
        course.organizationId = organizationId;
      }
      // If no organizationId provided, superadmin can create global courses (organizationId = null)
    } else {
      // Non-superadmin users: ignore organizationId from payload (security)
      // Auto-extract organization from user's organization membership
      if (user) {
        const userOrganizationIds = TenantFilterUtils.getUserOrganizationIds(user);
        if (userOrganizationIds.length > 0) {
          // Use the first organization the user belongs to
          course.organizationId = userOrganizationIds[0];
        }
        // If user has no organization, course.organizationId will be null
      } else if (createdByUserId) {
        // Fallback: if user object not provided, query database
        const userOrg = await this.userOrganizationRepository.findOne({
          where: {
            userId: createdByUserId,
          },
        });

        if (userOrg) {
          course.organizationId = userOrg.organizationId;
        }
      }
    }

    // If instructorId is provided, find and set the instructor
    if (instructorId) {
      const instructor = await this.userRepository.findOne({
        where: { userId: instructorId },
      });

      if (!instructor) {
        throw new NotFoundException(
          `Instructor with ID ${instructorId} not found`,
        );
      }

      course.instructor = instructor;
    }

    // Save the course first to get the courseId
    const savedCourse = await this.courseRepository.save(course);

    try {
      // Create Azure Blob Storage container for the course
      const bucketName = await this.spacesService.createCourseBucket(
        savedCourse.courseId,
        savedCourse.title || 'Untitled Course',
      );

      // Update the course with container URL
      const bucketUrl = this.spacesService.generateContainerUrl(bucketName);

      const updatePayload: { bucketUrl: string; imageUrl?: string } = {
        bucketUrl,
      };

      // Upload course image if provided
      if (imageFile?.buffer && imageFile.mimetype) {
        const imagePath = await this.spacesService.uploadCourseImage(
          savedCourse.courseId,
          imageFile.buffer,
          imageFile.mimetype,
          imageFile.originalname,
        );
        updatePayload.imageUrl = imagePath;
      }

      await this.courseRepository.update(savedCourse.courseId, updatePayload);

      // Handle coach assignments if provided
      if (finalCoachIds && finalCoachIds.length > 0) {
        // Validate that course has an organization
        if (!savedCourse.organizationId) {
          this.logger.warn(
            'Cannot assign coaches to course without organization. Skipping coach assignments.',
          );
        } else {
          try {
            // Find the coach base role (system role with persona='coach')
            const coachBaseRole = await this.roleRepository.findOne({
              where: {
                persona: 'coach',
                organizationId: IsNull(),
                isSystemRole: true,
              },
            });

            if (coachBaseRole) {
              // Fetch all coaches to validate
              const coachesToValidate = await this.userRepository.find({
                where: { userId: In(finalCoachIds) },
                relations: ['roles', 'userOrganizations'],
              });

              // Validate each coach
              for (const coach of coachesToValidate) {
                // Check if user has coach role
                const hasCoachRole = coach.roles?.some(
                  (role) =>
                    role.baseRoleId === coachBaseRole.id ||
                    (role.baseRoleId === null && role.id === coachBaseRole.id),
                );

                if (!hasCoachRole) {
                  this.logger.warn(
                    `User ${coach.userId} does not have a coach role. Skipping assignment.`,
                  );
                  continue;
                }

                // Check if coach belongs to the same organization as the course
                const coachOrgIds =
                  coach.userOrganizations?.map((uo) => uo.organizationId) || [];
                if (!coachOrgIds.includes(savedCourse.organizationId)) {
                  this.logger.warn(
                    `Coach ${coach.userId} does not belong to the same organization as the course. Skipping assignment.`,
                  );
                  continue;
                }

                // Create assignment
                const assignment = this.courseCoachAssignmentRepository.create({
                  courseId: savedCourse.courseId,
                  coachId: coach.userId,
                });

                await this.courseCoachAssignmentRepository.save(assignment);
              }
              this.logger.log(
                `Assigned coaches to course ${savedCourse.courseId}`,
              );
            } else {
              this.logger.warn(
                'Coach base role not found in system. Skipping coach assignments.',
              );
            }
          } catch (error) {
            this.logger.error(
              `Failed to assign coaches to course ${savedCourse.courseId}: ${error.message}`,
            );
            // Don't fail course creation if coach assignment fails
          }
        }
      }

      // Return the updated course
      return this.findOne(savedCourse.courseId);
    } catch (error) {
      // If bucket creation fails, delete the course and throw error
      await this.courseRepository.remove(savedCourse);
      throw new Error(`Failed to create course: ${error.message}`);
    }
  }

  async findAll(
    params: FindCoursesDto,
    user?: User,
  ): Promise<PaginatedCoursesResponseDto> {
    const { page = 1, limit = 10 } = params;

    // Apply tenant-based filtering (organization isolation)
    const isSuperadmin = user ? TenantFilterUtils.isSuperadmin(user) : false;
    const userId = user?.userId;

    const { items, total } = await this.courseRepo.findAll(
      params,
      userId,
      isSuperadmin,
      user, // Pass full user object for tenant filtering
    );

    // Resolve imageUrl to full SAS URL for each course (exclude from spread so raw path never appears)
    const itemsWithResolvedImageUrl = await Promise.all(
      items.map(async (item) => {
        const { imageUrl: _omit, ...rest } = item;
        return {
          ...rest,
          imageUrl: await this.resolveCourseImageUrl(item.imageUrl) ?? null,
        };
      }),
    );

    return {
      items: itemsWithResolvedImageUrl,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByInstructor(
    instructorId: string,
    params: FindCoursesDto,
    user?: User,
  ): Promise<PaginatedCoursesResponseDto> {
    const { page = 1, limit = 10 } = params;

    // Apply tenant-based filtering (organization isolation)
    const isSuperadmin = user ? TenantFilterUtils.isSuperadmin(user) : false;
    const userId = user?.userId;

    const { items, total } = await this.courseRepo.findByInstructor(
      instructorId,
      params,
      userId,
      isSuperadmin,
      user, // Pass full user object for tenant filtering
    );

    // Resolve imageUrl to full SAS URL for each course (exclude from spread so raw path never appears)
    const itemsWithResolvedImageUrl = await Promise.all(
      items.map(async (item) => {
        const { imageUrl: _omit, ...rest } = item;
        return {
          ...rest,
          imageUrl: await this.resolveCourseImageUrl(item.imageUrl) ?? null,
        };
      }),
    );

    return {
      items: itemsWithResolvedImageUrl,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async getCoursesForDropdown(
    user?: User,
    organizationId?: string,
  ): Promise<Array<{ courseId: string; title: string }>> {
    let queryBuilder = this.courseRepository
      .createQueryBuilder('course')
      .select(['course.courseId', 'course.title'])
      .orderBy('course.title', 'ASC');

    // If organizationId is provided, filter by it
    if (organizationId) {
      queryBuilder.andWhere('course.organizationId = :organizationId', {
        organizationId,
      });
    } else if (user) {
      // Otherwise, apply organization-based filtering (same as /courses endpoint)
      // This filters by course.organizationId matching user's organization,
      // not by who created the course
      TenantFilterUtils.getOrganizationQueryBuilderConditions(
        queryBuilder,
        user,
        'course.organizationId',
      );
    }

    const courses = await queryBuilder.getMany();

    return courses.map((course) => ({
      courseId: course.courseId,
      title: course.title || 'Untitled Course',
    }));
  }

  async findOne(courseId: string, user?: User): Promise<Course> {
    const course = await this.courseRepo.findOne(courseId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Check if user has access to this course
    if (user) {
      const isSuperadmin = TenantFilterUtils.isSuperadmin(user);
      const userId = user.userId;

      if (!isSuperadmin) {
        // All non-superadmin users (including learners) should check organization access
        let hasAccess = false;

        // Check organization-based access if course has an organization
        if (course.organizationId) {
          hasAccess = TenantFilterUtils.canAccessOrganizationData(
            user,
            course.organizationId,
          );
        }

        // If user has no organization access, check if user is the creator or instructor of the course
        // This allows creators/instructors to access their own courses even if org doesn't match
        if (!hasAccess) {
          hasAccess =
            course.createdBy === userId ||
            course.instructor?.userId === userId;
        }

        if (!hasAccess) {
          throw new NotFoundException('Course not found');
        }
      }
    }

    // Get enrolled students for this course
    const enrollments = await this.courseEnrollmentRepository.find({
      where: {
        courseId,
        enrollmentStatus: EnrollmentStatus.ENROLLED,
      },
      relations: ['user'],
      order: { enrollmentDate: 'ASC' },
    });

    // Get scheduled course data if this is an instructor-led course
    let scheduledCourses: any[] = [];
    if (course.isInstructorLed) {
      try {
        const { ScheduledCourseService } = await import(
          './scheduled-course.service'
        );
        const scheduledCourseService = new ScheduledCourseService(
          this.scheduledCourseRepository,
          this.courseSessionRepository,
          this.userRepository,
          this.courseRepository,
        );
        scheduledCourses =
          await scheduledCourseService.getScheduledCoursesByCourseId(courseId);
      } catch (error) {
        this.logger.error(
          `Failed to fetch scheduled courses for course ${courseId}:`,
          error,
        );
        // Don't fail the entire request if scheduled course fetch fails
      }
    }

    // Add isLocked to manifest if user is provided
    let manifestWithLocks = course.manifest;
    if (user?.userId && course.manifest) {
      manifestWithLocks = await this.addLockStatusToManifest(
        courseId,
        user.userId,
        course.manifest,
      );
    }

    // Get assigned coaches for this course
    const coachAssignments = course.coachAssignments || [];
    const coaches = coachAssignments.map((assignment) => ({
      userId: assignment.coach?.userId,
      username: assignment.coach?.username,
      firstName: assignment.coach?.firstName,
      lastName: assignment.coach?.lastName,
      email: assignment.coach?.email,
    })).filter((coach) => coach.userId); // Filter out any null coaches

    // Resolve imageUrl to full SAS URL (or blob URL fallback) when it's a blob path in our course-images container
    const resolvedImageUrl = await this.resolveCourseImageUrl(
      course.imageUrl,
    );

    // Build response: exclude imageUrl from spread then set resolved value so serialization never sees raw path
    const { imageUrl: _omit, ...courseRest } = course;
    const courseWithEnrolledStudents = {
      ...courseRest,
      imageUrl: resolvedImageUrl ?? null,
      manifest: manifestWithLocks,
      enrolledStudents: enrollments.map((enrollment) => ({
        userId: enrollment.userId,
        username: enrollment.user.username,
        firstName: enrollment.user.firstName,
        lastName: enrollment.user.lastName,
        email: enrollment.user.email,
        enrollmentDate: enrollment.enrollmentDate,
        progressPercentage: enrollment.progressPercentage,
      })),
      coaches: coaches,
      scheduledCourses: scheduledCourses,
    };

    return courseWithEnrolledStudents;
  }

  async update(
    courseId: string,
    updateCourseDto: UpdateCourseDto,
    imageFile?: Express.Multer.File,
  ): Promise<Course> {
    const course = await this.findOne(courseId);

    // Upload course image if provided
    if (imageFile?.buffer && imageFile.mimetype) {
      const imagePath = await this.spacesService.uploadCourseImage(
        courseId,
        imageFile.buffer,
        imageFile.mimetype,
        imageFile.originalname,
      );
      (updateCourseDto as any).imageUrl = imagePath;
    }

    // Extract instructorId, studentIds, coachIds, and scheduledCourseData from DTO
    const {
      instructorId,
      studentIds,
      students,
      coachIds,
      coaches,
      scheduledCourseData,
      ...updateData
    } = updateCourseDto;

    // Use either studentIds or students field, prioritizing studentIds
    const finalStudentIds = studentIds || students;
    // Use either coachIds or coaches field, prioritizing coachIds
    const finalCoachIds = coachIds || coaches;

    // Create the update object with proper typing (exclude scheduledCourseData)
    const updateObject: Partial<Course> = { ...updateData };

    // Validate assignments in manifest if manifest is being updated
    if (updateData.manifest) {
      await this.validateManifestAssignments(courseId, updateData.manifest);
    }

    // If instructorId is provided, find and set the instructor
    if (instructorId !== undefined) {
      if (instructorId) {
        const instructor = await this.userRepository.findOne({
          where: { userId: instructorId },
        });

        if (!instructor) {
          throw new NotFoundException(
            `Instructor with ID ${instructorId} not found`,
          );
        }

        updateObject.instructor = instructor;
      } else {
        // If instructorId is null/empty, remove the instructor
        updateObject.instructor = undefined;
      }
    }

    // Update course basic information
    const updatedCourse = await this.courseRepo.update(courseId, updateObject);
    if (!updatedCourse) {
      throw new NotFoundException('Course not found');
    }

    // Handle student enrollments if provided
    if (finalStudentIds !== undefined) {
      try {
        // Get current enrollments for this course
        const currentEnrollments = await this.courseEnrollmentRepository.find({
          where: {
            courseId,
            enrollmentStatus: EnrollmentStatus.ENROLLED,
          },
        });

        const currentStudentIds = currentEnrollments.map((e) => e.userId);
        const newStudentIds = finalStudentIds || [];

        // Find students to remove (in current but not in new list)
        const studentsToRemove = currentStudentIds.filter(
          (id) => !newStudentIds.includes(id),
        );

        // Find students to add (in new but not in current list)
        const studentsToAdd = newStudentIds.filter(
          (id) => !currentStudentIds.includes(id),
        );

        // Remove students who are no longer in the list
        if (studentsToRemove.length > 0) {
          await this.courseEnrollmentRepository
            .createQueryBuilder()
            .update(CourseEnrollment)
            .set({ enrollmentStatus: EnrollmentStatus.SUSPENDED })
            .where('courseId = :courseId', { courseId })
            .andWhere('userId IN (:...userIds)', { userIds: studentsToRemove })
            .andWhere('enrollmentStatus = :status', {
              status: EnrollmentStatus.ENROLLED,
            })
            .execute();
          this.logger.log(
            `Removed ${studentsToRemove.length} students from course ${courseId}`,
          );
        }

        // Add new students
        if (studentsToAdd.length > 0) {
          await this.enrollmentService.enrollStudents(courseId, studentsToAdd);
          this.logger.log(
            `Enrolled ${studentsToAdd.length} students in course ${courseId}`,
          );
        }

        // If no students provided, remove all enrollments
        if (newStudentIds.length === 0 && currentStudentIds.length > 0) {
          await this.courseEnrollmentRepository
            .createQueryBuilder()
            .update(CourseEnrollment)
            .set({ enrollmentStatus: EnrollmentStatus.SUSPENDED })
            .where('courseId = :courseId', { courseId })
            .andWhere('enrollmentStatus = :status', {
              status: EnrollmentStatus.ENROLLED,
            })
            .execute();
          this.logger.log(`Removed all students from course ${courseId}`);
        }
      } catch (error) {
        this.logger.error(
          `Failed to update student enrollments in course ${courseId}: ${error.message}`,
        );
        // Don't fail the entire update if enrollment fails
        // You might want to handle this differently based on your requirements
      }
    }

    // Handle coach assignments if provided
    if (finalCoachIds !== undefined) {
      try {
        // Validate that course has an organization
        if (!course.organizationId) {
          throw new BadRequestException(
            'Course must belong to an organization to assign coaches',
          );
        }

        // Find the coach base role (system role with persona='coach')
        const coachBaseRole = await this.roleRepository.findOne({
          where: {
            persona: 'coach',
            organizationId: IsNull(),
            isSystemRole: true,
          },
        });

        if (!coachBaseRole) {
          throw new BadRequestException(
            'Coach base role not found in system',
          );
        }

        // Get current coach assignments for this course
        const currentAssignments =
          await this.courseCoachAssignmentRepository.find({
            where: { courseId },
          });

        const currentCoachIds = currentAssignments.map((a) => a.coachId);
        const newCoachIds = finalCoachIds || [];

        // Find coaches to remove (in current but not in new list)
        const coachesToRemove = currentCoachIds.filter(
          (id) => !newCoachIds.includes(id),
        );

        // Find coaches to add (in new but not in current list)
        const coachesToAdd = newCoachIds.filter(
          (id) => !currentCoachIds.includes(id),
        );

        // Validate and add new coaches
        if (coachesToAdd.length > 0) {
          // Fetch all coaches to validate
          const coachesToValidate = await this.userRepository.find({
            where: { userId: In(coachesToAdd) },
            relations: ['roles', 'userOrganizations'],
          });

          // Validate each coach
          for (const coach of coachesToValidate) {
            // Check if user has coach role
            const hasCoachRole = coach.roles?.some(
              (role) =>
                role.baseRoleId === coachBaseRole.id ||
                (role.baseRoleId === null && role.id === coachBaseRole.id),
            );

            if (!hasCoachRole) {
              throw new BadRequestException(
                `User ${coach.userId} does not have a coach role`,
              );
            }

            // Check if coach belongs to the same organization as the course
            const coachOrgIds =
              coach.userOrganizations?.map((uo) => uo.organizationId) || [];
            if (!coachOrgIds.includes(course.organizationId)) {
              throw new BadRequestException(
                `Coach ${coach.userId} must belong to the same organization as the course`,
              );
            }
          }

          // Create new assignments
          const newAssignments = coachesToAdd.map((coachId) =>
            this.courseCoachAssignmentRepository.create({
              courseId,
              coachId,
            }),
          );

          await this.courseCoachAssignmentRepository.save(newAssignments);
          this.logger.log(
            `Assigned ${coachesToAdd.length} coaches to course ${courseId}`,
          );
        }

        // Remove coaches who are no longer in the list
        if (coachesToRemove.length > 0) {
          await this.courseCoachAssignmentRepository.delete({
            courseId,
            coachId: In(coachesToRemove),
          });
          this.logger.log(
            `Removed ${coachesToRemove.length} coaches from course ${courseId}`,
          );
        }

        // If no coaches provided, remove all assignments
        if (newCoachIds.length === 0 && currentCoachIds.length > 0) {
          await this.courseCoachAssignmentRepository.delete({ courseId });
          this.logger.log(`Removed all coaches from course ${courseId}`);
        }
      } catch (error) {
        this.logger.error(
          `Failed to update coach assignments in course ${courseId}: ${error.message}`,
        );
        // Re-throw BadRequestException to provide clear error messages
        if (error instanceof BadRequestException) {
          throw error;
        }
        // For other errors, log but don't fail the entire update
      }
    }

    // Handle scheduled course creation if provided
    if (scheduledCourseData) {
      try {
        // Import ScheduledCourseService dynamically to avoid circular dependency
        const { ScheduledCourseService } = await import(
          './scheduled-course.service'
        );
        const scheduledCourseService = new ScheduledCourseService(
          this.scheduledCourseRepository,
          this.courseSessionRepository,
          this.userRepository,
          this.courseRepository,
        );

        // Create the scheduled course with the courseId
        const scheduledCourseDto = {
          ...scheduledCourseData,
          courseId: courseId,
        };

        await scheduledCourseService.createScheduledCourse(
          scheduledCourseDto,
          course.createdBy,
        );
        this.logger.log(`Created scheduled course for course ${courseId}`);
      } catch (error) {
        this.logger.error(
          `Failed to create scheduled course for course ${courseId}:`,
          error,
        );
        // Don't throw error here to avoid breaking the course update
      }
    }

    return updatedCourse;
  }

  async remove(courseId: string): Promise<void> {
    const course = await this.findOne(courseId);

    try {
      // Delete the DigitalOcean Spaces bucket if it exists
      if (course.bucketUrl) {
        const bucketName = this.spacesService.extractBucketNameFromUrl(
          course.bucketUrl,
        );
        if (bucketName) {
          await this.spacesService.deleteCourseBucket(bucketName);
        }
      }

      // Delete the course from database
      const deleted = await this.courseRepo.delete(courseId);
      if (!deleted) {
        throw new NotFoundException('Course not found');
      }
    } catch (error) {
      throw new Error(`Failed to delete course: ${error.message}`);
    }
  }

  /**
   * Upload a file to a course's DigitalOcean bucket and update manifest
   */
  async uploadFile(
    courseId: string,
    uploadFileDto: UploadFileDto,
  ): Promise<FileResponseDto> {
    const course = await this.findOne(courseId);

    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(
      course.bucketUrl,
    );
    if (!bucketName) {
      throw new NotFoundException('Invalid course bucket URL format');
    }

    // Generate the actual file path using fileTitle if provided
    let actualFilePath = uploadFileDto.path;
    if (uploadFileDto.fileTitle) {
      const pathParts = uploadFileDto.path.split('/');

      // Determine the correct extension
      let extension: string;
      if (uploadFileDto.fileType === 'video') {
        extension = '.json';
      } else {
        // For non-video files, preserve the original extension from the path
        const originalExtension = uploadFileDto.path
          .split('.')
          .pop()
          ?.toLowerCase();
        if (originalExtension && originalExtension !== 'html') {
          extension = `.${originalExtension}`;
        } else {
          extension = '.html'; // Default for HTML files
        }
      }

      const fileName =
        uploadFileDto.fileTitle
          .replace(/[^a-zA-Z0-9-]/g, '-') // Replace non-alphanumeric chars with dashes
          .replace(/-+/g, '-') // Replace multiple consecutive dashes with single dash
          .replace(/^-|-$/g, '') // Remove leading and trailing dashes
          .toLowerCase() + extension;
      pathParts[pathParts.length - 1] = fileName;
      actualFilePath = pathParts.join('/');
    }

    let fileUrl: string;
    let fileSize: number;
    let contentType: string;

    if (uploadFileDto.fileType === 'video') {
      // Check if content is JSON metadata (for updating existing videos) or a Spaces key (for new uploads)
      let isExistingVideo = false;
      let existingVideoMetadata: any = null;

      try {
        // Try to parse content as JSON to see if it's video metadata
        const parsedContent = JSON.parse(uploadFileDto.content);
        if (parsedContent.playbackId && parsedContent.assetId) {
          // This is existing video metadata, not a Spaces key
          isExistingVideo = true;
          existingVideoMetadata = parsedContent;
          this.logger.log(
            `Detected existing video update - playbackId: ${parsedContent.playbackId}`,
          );
        }
      } catch (e) {
        // Content is not JSON, treat it as a Spaces key (new video upload)
        isExistingVideo = false;
      }

      if (isExistingVideo && existingVideoMetadata) {
        // Handle updating existing video: just update the JSON metadata file with new path/name
        const fileName =
          actualFilePath.split('/').pop()?.replace('.json', '.mp4') ||
          existingVideoMetadata.fileName ||
          'video.mp4';

        // Extract old path from metadata if it exists
        const oldPath = existingVideoMetadata.path;
        
        // Delete old file if path has changed
        if (oldPath && oldPath !== actualFilePath) {
          try {
            this.logger.log(`Deleting old video metadata file at: ${oldPath}`);
            await this.spacesService.deleteFile(bucketName, oldPath);
            this.logger.log(`Successfully deleted old file: ${oldPath}`);
          } catch (deleteError) {
            // Log warning but don't fail the update if old file deletion fails
            this.logger.warn(
              `Failed to delete old file ${oldPath}: ${deleteError.message}. Continuing with update...`,
            );
          }
        }

        // Update video metadata with new fileName but keep existing Mux data
        const updatedVideoMetadata = {
          ...existingVideoMetadata,
          fileName: fileName,
          // Remove the old path from metadata since we're moving to a new path
          path: actualFilePath,
          // Keep existing uploadedAt or update if needed
        };

        // Upload updated metadata JSON to DigitalOcean
        const { url, size } = await this.spacesService.uploadFile(
          bucketName,
          actualFilePath,
          JSON.stringify(updatedVideoMetadata, null, 2),
          'application/json',
        );

        fileUrl = url;
        fileSize = size;
        contentType = 'application/json';
        this.logger.log(
          `Updated existing video metadata at path: ${actualFilePath}`,
        );
      } else {
        // Handle new video upload: content might be a Spaces key string or JSON with path
        let key: string;
        try {
          // Try to parse as JSON - if it has a path field, extract it
          const parsedContent = JSON.parse(uploadFileDto.content);
          if (parsedContent.path && typeof parsedContent.path === 'string') {
            // Content is JSON with a path field - extract the Spaces key
            key = parsedContent.path;
            this.logger.log(
              `Extracted Spaces key from JSON content: ${key}`,
            );
          } else {
            // JSON but no path field, use content as-is (shouldn't happen)
            key = uploadFileDto.content;
          }
        } catch (e) {
          // Content is not JSON, treat it as a Spaces key directly
          key = uploadFileDto.content;
        }

        const fileName =
          actualFilePath.split('/').pop()?.replace('.json', '.mp4') ||
          'video.mp4';

        // Validate that the file exists before generating signed URL
        const fileExists = await this.spacesService.fileExists(bucketName, key);
        if (!fileExists) {
          this.logger.error(`Video file not found at key: ${key}`);
          throw new Error(
            `Video file not found. Please ensure the file was uploaded successfully.`,
          );
        }

        // Generate presigned GET URL for MUX to pull from Spaces
        const signedUrl = await this.spacesService.getDownloadUrl(
          bucketName,
          key,
          3600,
        );

        // Validate signed URL is accessible before sending to Mux
        // Note: Signed URLs generated with GetObjectCommand may not support HEAD,
        // so we try HEAD first, then fall back to GET with Range header
        this.logger.log(`Validating signed URL accessibility for ${fileName}...`);
        try {
          let testResponse: Response;
          let contentType: string | null;
          let contentLength: string | null;

          // Try HEAD first (more efficient)
          testResponse = await fetch(signedUrl, { method: 'HEAD' });

          // If HEAD returns 403/405 (Method Not Allowed), fall back to GET with Range header
          if (
            !testResponse.ok &&
            (testResponse.status === 403 || testResponse.status === 405)
          ) {
            this.logger.log(
              `HEAD request not supported (${testResponse.status}), trying GET with Range header...`,
            );
            testResponse = await fetch(signedUrl, {
              method: 'GET',
              headers: { Range: 'bytes=0-1023' }, // Fetch first 1KB only
            });
            contentType = testResponse.headers.get('content-type');
            contentLength =
              testResponse.headers.get('content-length') ||
              testResponse.headers.get('content-range')?.split('/')[1] ||
              null;
          } else {
            // HEAD succeeded, use its headers
            contentType = testResponse.headers.get('content-type');
            contentLength = testResponse.headers.get('content-length');
          }

          if (!testResponse.ok && testResponse.status !== 206) {
            // 206 is Partial Content, which is OK for Range requests
            this.logger.error(
              `Signed URL validation failed: ${testResponse.status} ${testResponse.statusText}`,
            );
            throw new Error(
              `Signed URL is not accessible: ${testResponse.status} ${testResponse.statusText}`,
            );
          }

          this.logger.log(
            `Signed URL validated - Content-Type: ${contentType}, Content-Length: ${contentLength}`,
          );

          if (contentLength === '0') {
            throw new Error('Video file appears to be empty');
          }

          if (!contentType?.startsWith('video/')) {
            this.logger.warn(
              `Warning: Content-Type is not video: ${contentType}`,
            );
          }
        } catch (urlError) {
          this.logger.error(`Failed to validate signed URL: ${urlError.message}`);
          throw new Error(
            `Cannot access video file: ${urlError.message}. Please ensure the file was uploaded correctly.`,
          );
        }

        try {
          const muxData = await this.muxService.createAssetFromUrl(
            signedUrl,
            fileName,
          );

          // ✅ SUCCESS: Video is now on MUX - clean up Digital Ocean
          await this.spacesService.deleteFile(bucketName, key);
          this.logger.log(`Cleaned up temporary video file: ${key}`);

          // Create video metadata JSON
          const videoMetadata = {
            playbackId: muxData.playbackId,
            assetId: muxData.assetId,
            status: muxData.status,
            duration: muxData.duration,
            aspectRatio: muxData.aspectRatio,
            mp4Url: muxData.mp4Url,
            uploadedAt: new Date().toISOString(),
            fileName: fileName,
          };

          // Upload metadata JSON to DigitalOcean
          const { url, size } = await this.spacesService.uploadFile(
            bucketName,
            actualFilePath,
            JSON.stringify(videoMetadata, null, 2),
            'application/json',
          );

          fileUrl = url;
          fileSize = size;
          contentType = 'application/json';
        } catch (e: any) {
          this.logger.error('MUX upload failed:', {
          message: e?.message,
          status: e?.status || e?.statusCode,
          code: e?.code,
        });
        
          // Keep the file on Digital Ocean for debugging
          this.logger.log(`Keeping temporary video file for debugging: ${key}`);
          
        // Preserve original error message and details
        const originalMessage = e?.message || 'Unknown error';
        const errorWithDetails = new Error(`Failed to upload video: ${originalMessage}`);
        
        // Attach additional error properties for better debugging
        (errorWithDetails as any).originalError = {
          message: e?.message,
          name: e?.name,
          status: e?.status || e?.statusCode,
          code: e?.code,
          response: e?.response,
        };
        
        throw errorWithDetails;
        }
      }
    } else {
      // Handle regular file upload
      contentType =
        uploadFileDto.contentType ||
        this.getContentTypeFromPath(actualFilePath);

      const { url, size } = await this.spacesService.uploadFile(
        bucketName,
        actualFilePath,
        uploadFileDto.content, // Pass base64 content directly
        contentType,
        uploadFileDto.makePublic || false, // Pass the makePublic parameter
      );

      fileUrl = url;
      fileSize = size;
    }

    // Update manifest using the actual file path
    await this.updateFileInManifest(
      courseId,
      actualFilePath,
      fileUrl,
      fileSize,
      contentType,
      uploadFileDto,
    );

    return {
      path: actualFilePath,
      url: fileUrl,
      size: fileSize,
      contentType,
    };
  }

  /**
   * Get a file from a course's DigitalOcean bucket
   */
  async getFile(
    courseId: string,
    filePath: string,
  ): Promise<{ content: string; contentType: string; size: number }> {
    const course = await this.findOne(courseId);

    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(
      course.bucketUrl,
    );
    if (!bucketName) {
      throw new NotFoundException('Invalid course bucket URL format');
    }

    // Handle .html requests for video files by redirecting to .json
    if (filePath.endsWith('.html')) {
      const jsonPath = filePath.replace('.html', '.json');

      try {
        // First try to get the .json file
        this.logger.log(
          `Attempting to redirect .html request to .json: ${filePath} -> ${jsonPath}`,
        );
        return await this.spacesService.getFile(bucketName, jsonPath);
      } catch (error) {
        // If .json file doesn't exist, try the original .html path
        this.logger.log(
          `Video .json file not found at ${jsonPath}, trying original path ${filePath}`,
        );
        try {
          return await this.spacesService.getFile(bucketName, filePath);
        } catch (innerError) {
          // If both .json and .html files don't exist, throw NotFoundException
          if (innerError.name === 'FileNotFound') {
            throw new NotFoundException(`File not found: ${filePath}`);
          }
          throw innerError;
        }
      }
    }

    try {
      return await this.spacesService.getFile(bucketName, filePath);
    } catch (error) {
      // Handle specific error types
      if (error.name === 'FileNotFound') {
        throw new NotFoundException(`File not found: ${filePath}`);
      }
      if (error.name === 'BucketNotFound') {
        throw new NotFoundException(`Course bucket not found: ${bucketName}`);
      }
      // Re-throw other errors
      throw error;
    }
  }

  /**
   * Update file metadata in the course manifest using file path
   */
  private async updateFileInManifest(
    courseId: string,
    filePath: string,
    fileUrl: string,
    fileSize: number,
    contentType: string,
    uploadFileDto: UploadFileDto,
  ): Promise<void> {
    const course = await this.findOne(courseId);

    if (!course.manifest) {
      throw new Error('Course manifest not found');
    }

    const manifest = course.manifest;

    // Parse file path: "module-abc123def/lesson-xyz789ghi/file.html"
    const pathParts = filePath.split('/');
    if (pathParts.length < 3) {
      throw new Error(
        'Invalid file path format. Expected: module-X/lesson-Y/filename',
      );
    }

    const moduleSlug = pathParts[0]; // "module-abc123def"
    const lessonSlug = pathParts[1]; // "lesson-xyz789ghi"
    const fileName = pathParts[2]; // "file.html"

    // Find the module by slug (not by parsing order)
    const moduleIndex = manifest.modules.findIndex(
      (m) => m.slug === moduleSlug,
    );
    if (moduleIndex === -1) {
      throw new Error(`Module with slug ${moduleSlug} not found`);
    }

    // Find the lesson by slug (not by parsing order)
    const lessonIndex = manifest.modules[moduleIndex].lessons.findIndex(
      (l) => l.slug === lessonSlug,
    );
    if (lessonIndex === -1) {
      throw new Error(`Lesson with slug ${lessonSlug} not found`);
    }

    // Find existing file by path or create new one
    const fileIndex = manifest.modules[moduleIndex].lessons[
      lessonIndex
    ].files.findIndex((f) => f.path === filePath);

    const fileData = {
      order:
        fileIndex !== -1
          ? manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex]
              .order
          : manifest.modules[moduleIndex].lessons[lessonIndex].files.length + 1,
      title:
        uploadFileDto.fileTitle ||
        (fileIndex !== -1
          ? manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex]
              .title
          : `File ${fileName}`),
      type: uploadFileDto.fileType || 'lecture',
      path: filePath,
      url: fileUrl,
      size: fileSize,
      contentType: contentType,
      uploadedAt: new Date().toISOString(),
    };

    if (fileIndex !== -1) {
      // Update existing file
      manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex] = {
        ...manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex],
        ...fileData,
      };
    } else {
      // Add new file
      manifest.modules[moduleIndex].lessons[lessonIndex].files.push(fileData);
    }

    // Save updated manifest
    await this.courseRepository.update(courseId, { manifest });
  }

  /**
   * Determine content type from file path
   */
  private getContentTypeFromPath(path: string): string {
    const extension = path.split('.').pop()?.toLowerCase() || '';

    const contentTypes: { [key: string]: string } = {
      html: 'text/html',
      htm: 'text/html',
      css: 'text/css',
      js: 'application/javascript',
      json: 'application/json',
      txt: 'text/plain',
      md: 'text/markdown',
      xml: 'application/xml',
      svg: 'image/svg+xml',
      png: 'image/png',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      gif: 'image/gif',
      pdf: 'application/pdf',
      mp4: 'video/mp4',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      vtt: 'text/vtt',
      // Add Office document extensions
      doc: 'application/msword',
      docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      xls: 'application/vnd.ms-excel',
      xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ppt: 'application/vnd.ms-powerpoint',
      pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      // Add more common file types
      zip: 'application/zip',
      rar: 'application/x-rar-compressed',
      avi: 'video/avi',
      mov: 'video/mov',
      'text/csv': 'text/csv',
      'application/csv': 'application/csv',
    };

    const contentType = contentTypes[extension] || 'application/octet-stream';
    return contentType;
  }

  async deleteFile(courseId: string, filePath: string): Promise<void> {
    const course = await this.findOne(courseId);

    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(
      course.bucketUrl,
    );
    if (!bucketName) {
      throw new NotFoundException('Invalid course bucket URL format');
    }

    // Delete from DigitalOcean
    await this.spacesService.deleteFile(bucketName, filePath);

    // Remove from manifest
    await this.removeFileFromManifest(courseId, filePath);
  }

  private async removeFileFromManifest(
    courseId: string,
    filePath: string,
  ): Promise<void> {
    const course = await this.findOne(courseId);

    if (!course.manifest) {
      throw new Error('Course manifest not found');
    }

    const manifest = course.manifest;

    // Find and remove the file from manifest
    for (const module of manifest.modules) {
      for (const lesson of module.lessons) {
        const fileIndex = lesson.files.findIndex((f) => f.path === filePath);
        if (fileIndex !== -1) {
          lesson.files.splice(fileIndex, 1);
          await this.courseRepository.update(courseId, { manifest });
          return;
        }
      }
    }
  }

  /**
   * List files in a course bucket (for debugging)
   */
  async listBucketFiles(courseId: string, prefix?: string): Promise<string[]> {
    const course = await this.findOne(courseId);

    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(
      course.bucketUrl,
    );
    if (!bucketName) {
      throw new NotFoundException('Invalid course bucket URL format');
    }

    return await this.spacesService.listFiles(bucketName, prefix);
  }

  /**
   * Check if a content type represents a binary file
   */
  private isBinaryFile(contentType: string): boolean {
    const binaryTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/gif',
      'image/svg+xml',
      'video/mp4',
      'video/avi',
      'video/mov',
      'audio/mpeg',
      'audio/wav',
      'application/zip',
      'application/x-rar-compressed',
      'application/octet-stream',
    ];

    return binaryTypes.includes(contentType);
  }

  /**
   * Calculate lock status for modules, lessons, and files
   * Lock logic:
   * - If pre-assessment not completed, everything is locked
   * - If previous lesson not completed, current lesson is locked
   * - If previous module not completed, current module is locked
   */
  private async calculateLockStatus(
    courseId: string,
    userId: string,
    manifest: any,
  ): Promise<{
    moduleLocks: Map<string, boolean>;
    lessonLocks: Map<string, boolean>;
    fileLocks: Map<string, boolean>;
  }> {
    const moduleLocks = new Map<string, boolean>();
    const lessonLocks = new Map<string, boolean>();
    const fileLocks = new Map<string, boolean>();

    // Check pre-assessment completion
    const hasCompletedPreAssessment =
      await this.examsService.hasCompletedPreAssessment(userId, courseId);

    // If pre-assessment not completed, lock everything
    if (!hasCompletedPreAssessment) {
      manifest.modules?.forEach((module: any) => {
        moduleLocks.set(module.slug, true);
        module.lessons?.forEach((lesson: any) => {
          lessonLocks.set(lesson.slug, true);
          lesson.files?.forEach((file: any) => {
            fileLocks.set(
              file.path || `${module.slug}/${lesson.slug}/${file.title}`,
              true,
            );
          });
        });
      });
      return { moduleLocks, lessonLocks, fileLocks };
    }

    // Get user's progress
    const unifiedProgress = await this.unifiedProgressRepository.findOne({
      where: { courseId, userId },
    });

    // Process modules sequentially
    let previousModuleCompleted = true;
    for (const module of manifest.modules || []) {
      // Lock module if previous module not completed
      const isModuleLocked = !previousModuleCompleted;
      moduleLocks.set(module.slug, isModuleLocked);

      // Process lessons sequentially within module
      let previousLessonCompleted = previousModuleCompleted;
      for (const lesson of module.lessons || []) {
        const lessonKey = module.slug
          ? `${module.slug}:${lesson.slug}`
          : lesson.slug;
        const lessonProgress = unifiedProgress?.getLessonProgress(
          lesson.slug,
          module.slug,
        );

        // Check if lesson is completed
        const isLessonCompleted =
          lessonProgress?.completionStatus ===
          UnifiedCompletionStatus.COMPLETED;

        // Lock lesson if previous lesson not completed or module is locked
        const isLessonLocked = isModuleLocked || !previousLessonCompleted;
        lessonLocks.set(lesson.slug, isLessonLocked);

        // Lock all files in lesson if lesson is locked
        for (const file of lesson.files || []) {
          const fileKey =
            file.path || `${module.slug}/${lesson.slug}/${file.title}`;
          fileLocks.set(fileKey, isLessonLocked);
        }

        // Update previous lesson status
        previousLessonCompleted = isLessonCompleted;
      }

      // Check if all lessons in module are completed
      const allLessonsCompleted = (module.lessons || []).every(
        (lesson: any) => {
          const lessonKey = module.slug
            ? `${module.slug}:${lesson.slug}`
            : lesson.slug;
          const lessonProgress = unifiedProgress?.getLessonProgress(
            lesson.slug,
            module.slug,
          );
          return (
            lessonProgress?.completionStatus ===
            UnifiedCompletionStatus.COMPLETED
          );
        },
      );

      // Update previous module status
      previousModuleCompleted = allLessonsCompleted;
    }

    return { moduleLocks, lessonLocks, fileLocks };
  }

  /**
   * Add isLocked fields to manifest
   */
  private async addLockStatusToManifest(
    courseId: string,
    userId: string | undefined,
    manifest: any,
  ): Promise<any> {
    if (!userId || !manifest || !manifest.modules) {
      // If no user, don't add lock status (or lock everything if needed)
      return manifest;
    }

    const { moduleLocks, lessonLocks, fileLocks } =
      await this.calculateLockStatus(courseId, userId, manifest);

    // Add isLocked to modules, lessons, and files
    const manifestWithLocks = {
      ...manifest,
      modules: manifest.modules.map((module: any) => ({
        ...module,
        isLocked: moduleLocks.get(module.slug) || false,
        lessons:
          module.lessons?.map((lesson: any) => ({
            ...lesson,
            isLocked: lessonLocks.get(lesson.slug) || false,
            files:
              lesson.files?.map((file: any) => {
                const fileKey =
                  file.path || `${module.slug}/${lesson.slug}/${file.title}`;
                return {
                  ...file,
                  isLocked: fileLocks.get(fileKey) || false,
                };
              }) || [],
          })) || [],
      })),
    };

    return manifestWithLocks;
  }

  /**
   * Get course outline for AI processing
   * Creates an empty manifest if the course doesn't have one
   */
  async getCourseOutline(
    courseId: string,
    user?: User,
  ): Promise<CourseOutlineResponseDto> {
    const course = await this.findOne(courseId, user);

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // If course doesn't have a manifest, create an empty one
    if (!course.manifest) {
      this.logger.log(`Creating empty manifest for course: ${courseId}`);
      const emptyManifest = this.createEmptyManifest(course);
      await this.updateCourseManifest(courseId, emptyManifest);
      course.manifest = emptyManifest;
    }

    // Check pre-assessment completion status if user is provided
    let isContentLocked = false;
    if (user?.userId) {
      const hasCompletedPreAssessment =
        await this.examsService.hasCompletedPreAssessment(
          user.userId,
          courseId,
        );
      isContentLocked = !hasCompletedPreAssessment;
    }

    // Transform the manifest to match the expected structure
    const courseOutlineData: CourseOutlineDataDto = {
      courseId: course.courseId,
      title: course.title || 'Untitled Course',
      description: course.description || '',
      manifest: {
        title: course.manifest.title || course.title || 'Untitled Course',
        modules:
          course.manifest.modules?.map((module) => ({
            title: module.title || 'Untitled Module',
            description: module.description || '',
            isLocked: isContentLocked,
            lessons:
              module.lessons?.map((lesson) => ({
                title: lesson.title || 'Untitled Lesson',
                description: lesson.description || '',
                isLocked: isContentLocked,
                files:
                  lesson.files?.map((file) => ({
                    title: file.title || 'Untitled File',
                    type: file.type || 'lecture',
                    path: file.path || '',
                    isLocked: isContentLocked,
                  })) || [],
              })) || [],
          })) || [],
      },
    };

    return {
      success: true,
      data: courseOutlineData,
    };
  }

  /**
   * Create an empty manifest for a new course
   */
  private createEmptyManifest(course: Course): any {
    return {
      title: course.title || 'Untitled Course',
      modules: [],
    };
  }

  /**
   * Validate all assignments in the manifest
   */
  private async validateManifestAssignments(
    courseId: string,
    manifest: any,
  ): Promise<void> {
    if (!manifest || !manifest.modules) {
      return; // No modules to validate
    }

    const assignmentPaths: string[] = [];

    // Traverse manifest to find all assignment files
    for (const module of manifest.modules || []) {
      for (const lesson of module.lessons || []) {
        for (const file of lesson.files || []) {
          if (file.type === 'assignment' && file.path) {
            // Remove .json extension if present, as assignment paths in manifest may or may not have it
            let assignmentPath = file.path;
            if (assignmentPath.endsWith('.json')) {
              assignmentPath = assignmentPath.slice(0, -5);
            }
            assignmentPaths.push(assignmentPath);
          }
        }
      }
    }

    // Validate each assignment file
    for (const assignmentPath of assignmentPaths) {
      try {
        const filePath = `${assignmentPath}.json`;
        this.logger.log(
          `Validating assignment at path: ${filePath} for course: ${courseId}`,
        );

        // Fetch assignment file
        const fileContent = await this.getFile(courseId, filePath);
        const assignmentData = JSON.parse(fileContent.content);

        // Validate assignment structure
        if (
          assignmentData.content &&
          assignmentData.content.type === 'assignment'
        ) {
          AssignmentValidator.validateAssignmentStructure(
            assignmentData.content,
          );
          this.logger.log(
            `Successfully validated assignment at path: ${filePath}`,
          );
        } else {
          this.logger.warn(
            `Assignment file at ${filePath} does not have valid assignment content structure`,
          );
        }
      } catch (error) {
        // If file doesn't exist, log warning but don't fail (assignment might be created later)
        if (error instanceof NotFoundException) {
          this.logger.warn(
            `Assignment file not found at ${assignmentPath}.json - skipping validation (file may be created later)`,
          );
          continue;
        }

        // For validation errors, re-throw with context
        if (error instanceof BadRequestException) {
          throw new BadRequestException(
            `Assignment validation failed for ${assignmentPath}: ${error.message}`,
          );
        }

        // For other errors, log and re-throw
        this.logger.error(
          `Failed to validate assignment at ${assignmentPath}: ${error.message}`,
        );
        throw error;
      }
    }
  }

  /**
   * Update course manifest in the database
   */
  async updateCourseManifest(courseId: string, manifest: any): Promise<void> {
    try {
      await this.courseRepository.update(courseId, { manifest });
      this.logger.log(`Updated manifest for course: ${courseId}`);
    } catch (error) {
      this.logger.error(
        `Failed to update manifest for course ${courseId}: ${error.message}`,
      );
      throw new Error(`Failed to update course manifest: ${error.message}`);
    }
  }

  /**
   * Get course by ID for internal use (without access validation)
   */
  async getCourseById(courseId: string): Promise<Course | null> {
    try {
      const course = await this.courseRepository.findOne({
        where: { courseId },
        relations: ['instructor', 'creator'],
      });
      return course;
    } catch (error) {
      this.logger.error(
        `Failed to get course by ID ${courseId}: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Get course progress tracking information for a user
   */
  async getCourseProgress(
    courseId: string,
    userId: string,
  ): Promise<CourseProgressSummaryDto> {
    try {
      // Get course details
      const course = await this.findOne(courseId);
      if (!course) {
        throw new NotFoundException('Course not found');
      }

      // Check if user is enrolled in the course
      const enrollment = await this.courseEnrollmentRepository.findOne({
        where: { courseId, userId },
      });

      this.logger.log(
        `Checking enrollment for user ${userId} in course ${courseId}. Enrollment found: ${!!enrollment}`,
      );

      if (!enrollment) {
        this.logger.warn(
          `User ${userId} is not enrolled in course ${courseId}. Attempting to auto-enroll...`,
        );
        // Auto-enroll the user if they're trying to access the course
        try {
          const newEnrollment = await this.enrollmentService.enrollStudent(
            courseId,
            userId,
          );
          this.logger.log(
            `Auto-enrolled user ${userId} in course ${courseId}. Enrollment ID: ${newEnrollment.enrollmentId}`,
          );
        } catch (enrollError) {
          // If enrollment fails (e.g., already enrolled in another status), log and continue
          this.logger.error(
            `Failed to auto-enroll user ${userId} in course ${courseId}: ${enrollError.message}`,
          );
          throw new NotFoundException('User is not enrolled in this course');
        }
      }

      // Get unified progress data
      let unifiedProgress = await this.unifiedProgressRepository.findOne({
        where: { courseId, userId },
      });

      // If no progress exists, create the unified progress record
      if (!unifiedProgress) {
        // Calculate total lessons from manifest
        const manifest = course.manifest;
        const totalLessons =
          manifest?.modules?.reduce(
            (total, module) => total + (module.lessons?.length || 0),
            0,
          ) || 0;

        // Create new unified progress record
        unifiedProgress = this.unifiedProgressRepository.create({
          userId,
          courseId,
          overallProgressPercentage: 0,
          overallCompletionStatus: UnifiedCompletionStatus.NOT_STARTED,
          overallSuccessStatus: UnifiedSuccessStatus.UNKNOWN,
          totalLessons,
          completedLessons: 0,
          inProgressLessons: 0,
          notStartedLessons: totalLessons,
          totalTimeSpent: 0,
          calculationMethod: ProgressCalculationMethod.EQUAL_WEIGHTING,
          lessonProgress: {},
          contentProgress: {},
          scormSessions: {},
          metadata: {},
        });

        unifiedProgress =
          await this.unifiedProgressRepository.save(unifiedProgress);
        this.logger.log(
          `Created unified course progress for user ${userId}, course ${courseId}`,
        );
      }

      // Build progress summary from existing data
      const progressSummary = await this.buildProgressSummary(
        course,
        unifiedProgress,
      );

      return progressSummary;
    } catch (error) {
      this.logger.error(
        `Failed to get course progress for user ${userId}, course ${courseId}: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Create initial progress summary for a user who hasn't started the course
   */
  private async createInitialProgressSummary(
    course: Course,
    userId: string,
  ): Promise<CourseProgressSummaryDto> {
    const manifest = course.manifest;
    if (!manifest || !manifest.modules) {
      throw new Error('Course manifest is missing or invalid');
    }

    // Check pre-assessment status
    const preAssessment = await this.examsService.getPreAssessmentForCourse(
      course.courseId,
    );
    const hasPreAssessment = !!preAssessment;
    const preAssessmentCompleted = hasPreAssessment
      ? await this.examsService.hasCompletedPreAssessment(
          userId,
          course.courseId,
        )
      : true; // No pre-assessment means "completed"

    // Check post-assessment status
    const postAssessment = await this.examsService.getPostAssessmentForCourse(
      course.courseId,
    );
    const hasPostAssessment = !!postAssessment;
    const postAssessmentCompleted = hasPostAssessment
      ? await this.examsService.hasCompletedPostAssessment(
          userId,
          course.courseId,
        )
      : true; // No post-assessment means "completed"

    const modules: ModuleProgressDto[] = [];
    let totalLessons = 0;

    // Process each module
    for (const module of manifest.modules) {
      const lessons: LessonProgressDto[] = [];

      // Process each lesson in the module
      if (module.lessons) {
        for (const lesson of module.lessons) {
          // Build initial file progress data
          const files: any[] = [];
          if (lesson.files && lesson.files.length > 0) {
            for (const file of lesson.files) {
              files.push({
                filePath: file.path,
                fileTitle: file.title || 'Untitled File',
                fileType: file.type || 'lecture',
                completionStatus: CompletionStatus.NOT_STARTED,
                progressPercentage: 0,
                timeSpent: 0,
                lastAccessed: null,
                completed: false,
                score: undefined,
                passed: undefined,
              });
            }
          }

          lessons.push({
            lessonSlug: lesson.slug,
            lessonTitle: lesson.title || 'Untitled Lesson',
            moduleSlug: module.slug,
            completionStatus: CompletionStatus.NOT_STARTED,
            progressPercentage: 0,
            timeSpent: 0,
            files,
          });
          totalLessons++;
        }
      }

      modules.push({
        moduleSlug: module.slug,
        moduleTitle: module.title || 'Untitled Module',
        completionStatus: CompletionStatus.NOT_STARTED,
        progressPercentage: 0,
        totalLessons: lessons.length,
        completedLessons: 0,
        inProgressLessons: 0,
        notStartedLessons: lessons.length,
        timeSpent: 0,
        lessons,
      });
    }

    return {
      courseId: course.courseId,
      userId,
      courseTitle: course.title || 'Untitled Course',
      overallCompletionStatus: CompletionStatus.NOT_STARTED,
      overallProgressPercentage: 0,
      totalModules: modules.length,
      totalLessons,
      completedModules: 0,
      completedLessons: 0,
      inProgressLessons: 0,
      notStartedLessons: totalLessons,
      totalTimeSpent: 0,
      currentLessonSlug: null,
      currentModuleSlug: null,
      currentFilePath: null,
      preAssessmentRequired: hasPreAssessment,
      preAssessmentCompleted: preAssessmentCompleted,
      preAssessmentExamId: preAssessment?.examId,
      postAssessmentRequired: hasPostAssessment,
      postAssessmentCompleted: postAssessmentCompleted,
      postAssessmentExamId: postAssessment?.examId,
      modules,
    };
  }

  /**
   * Build progress summary from existing unified progress data
   */
  private async buildProgressSummary(
    course: Course,
    unifiedProgress: UnifiedCourseProgress,
  ): Promise<CourseProgressSummaryDto> {
    const manifest = course.manifest;
    if (!manifest || !manifest.modules) {
      throw new Error('Course manifest is missing or invalid');
    }

    // Check pre-assessment status
    const preAssessment = await this.examsService.getPreAssessmentForCourse(
      course.courseId,
    );
    const hasPreAssessment = !!preAssessment;
    const preAssessmentCompleted = hasPreAssessment
      ? await this.examsService.hasCompletedPreAssessment(
          unifiedProgress.userId,
          course.courseId,
        )
      : true; // No pre-assessment means "completed"

    // Check post-assessment status
    const postAssessment = await this.examsService.getPostAssessmentForCourse(
      course.courseId,
    );
    const hasPostAssessment = !!postAssessment;
    const postAssessmentCompleted = hasPostAssessment
      ? await this.examsService.hasCompletedPostAssessment(
          unifiedProgress.userId,
          course.courseId,
        )
      : true; // No post-assessment means "completed"

    const modules: ModuleProgressDto[] = [];
    let totalLessons = 0;
    let completedModules = 0;

    // Process each module
    for (const module of manifest.modules) {
      const lessons: LessonProgressDto[] = [];
      let moduleTimeSpent = 0;
      let moduleCompletedLessons = 0;
      let moduleInProgressLessons = 0;
      let moduleNotStartedLessons = 0;

      // Process each lesson in the module
      if (module.lessons) {
        for (const lesson of module.lessons) {
          const lessonProgress = unifiedProgress.getLessonProgress(
            lesson.slug,
            module.slug,
          );

          let completionStatus = CompletionStatus.NOT_STARTED;
          let progressPercentage = 0;
          let timeSpent = 0;
          let firstAccessed: Date | undefined;
          let lastAccessed: Date | undefined;
          let completedAt: Date | undefined;
          let score: number | undefined;
          let passed: boolean | undefined;

          if (lessonProgress) {
            // Map unified completion status to our DTO status
            switch (lessonProgress.completionStatus) {
              case 'not_started':
                completionStatus = CompletionStatus.NOT_STARTED;
                moduleNotStartedLessons++;
                break;
              case 'in_progress':
                completionStatus = CompletionStatus.IN_PROGRESS;
                moduleInProgressLessons++;
                break;
              case 'completed':
                completionStatus = CompletionStatus.COMPLETED;
                moduleCompletedLessons++;
                break;
              case 'failed':
                completionStatus = CompletionStatus.FAILED;
                break;
              default:
                completionStatus = CompletionStatus.NOT_STARTED;
                moduleNotStartedLessons++;
            }

            progressPercentage = lessonProgress.progressPercentage || 0;
            timeSpent = lessonProgress.timeSpent || 0;
            moduleTimeSpent += timeSpent;
            firstAccessed = lessonProgress.firstAccessed;
            lastAccessed = lessonProgress.lastAccessed;
            completedAt = lessonProgress.completedAt;
            score = lessonProgress.score;
            passed = lessonProgress.passed;
          } else {
            moduleNotStartedLessons++;
          }

          // Build file progress data
          const files: any[] = [];

          // First, try to get files from the lesson manifest
          if (lesson.files && lesson.files.length > 0) {
            for (const file of lesson.files) {
              // The fileKey should match the format used in content progress
              const fileKey = file.path; // Use the full path as stored in content progress
              const fileProgress = lessonProgress?.contentProgress?.[fileKey];

              let fileCompletionStatus = CompletionStatus.NOT_STARTED;
              let fileProgressPercentage = 0;
              let fileTimeSpent = 0;
              let fileLastAccessed: Date | undefined;
              let fileCompleted: boolean | undefined;
              let fileScore: number | undefined;
              let filePassed: boolean | undefined;

              if (fileProgress) {
                // Map file progress to completion status
                if (fileProgress.completed === true) {
                  fileCompletionStatus = CompletionStatus.COMPLETED;
                } else if (fileProgress.progressPercentage > 0) {
                  fileCompletionStatus = CompletionStatus.IN_PROGRESS;
                }

                fileProgressPercentage = fileProgress.progressPercentage || 0;
                fileTimeSpent = fileProgress.timeSpent || 0;
                fileLastAccessed = fileProgress.lastAccessed
                  ? new Date(fileProgress.lastAccessed)
                  : undefined;
                fileCompleted = fileProgress.completed;
                fileScore = (fileProgress as any).score;
                filePassed = (fileProgress as any).passed;
              }

              files.push({
                filePath: file.path,
                fileTitle: file.title || 'Untitled File',
                fileType: file.type || 'lecture',
                completionStatus: fileCompletionStatus,
                progressPercentage: fileProgressPercentage,
                timeSpent: fileTimeSpent,
                lastAccessed: fileLastAccessed,
                completed: fileCompleted,
                score: fileScore,
                passed: filePassed,
              });
            }
          } else if (lessonProgress?.contentProgress) {
            // If no files in manifest but we have content progress, create files from progress data
            for (const [fileKey, fileProgress] of Object.entries(
              lessonProgress.contentProgress,
            )) {
              // Extract file path from the key (format: module-slug/lesson-slug/file-path)
              const keyParts = fileKey.split('/');
              if (keyParts.length >= 3) {
                const filePath = keyParts.slice(2).join('/'); // Get everything after module/lesson

                let fileCompletionStatus = CompletionStatus.NOT_STARTED;
                let fileProgressPercentage = 0;
                let fileTimeSpent = 0;
                let fileLastAccessed: Date | undefined;
                let fileCompleted: boolean | undefined;
                let fileScore: number | undefined;
                let filePassed: boolean | undefined;

                if (fileProgress) {
                  // Map file progress to completion status
                  if (fileProgress.completed === true) {
                    fileCompletionStatus = CompletionStatus.COMPLETED;
                  } else if (fileProgress.progressPercentage > 0) {
                    fileCompletionStatus = CompletionStatus.IN_PROGRESS;
                  }

                  fileProgressPercentage = fileProgress.progressPercentage || 0;
                  fileTimeSpent = fileProgress.timeSpent || 0;
                  fileLastAccessed = fileProgress.lastAccessed
                    ? new Date(fileProgress.lastAccessed)
                    : undefined;
                  fileCompleted = fileProgress.completed;
                  fileScore = (fileProgress as any).score;
                  filePassed = (fileProgress as any).passed;
                }

                files.push({
                  filePath: filePath,
                  fileTitle: filePath.split('/').pop() || 'Untitled File', // Use filename as title
                  fileType: fileProgress?.type || 'lecture',
                  completionStatus: fileCompletionStatus,
                  progressPercentage: fileProgressPercentage,
                  timeSpent: fileTimeSpent,
                  lastAccessed: fileLastAccessed,
                  completed: fileCompleted,
                  score: fileScore,
                  passed: filePassed,
                });
              }
            }
          }

          lessons.push({
            lessonSlug: lesson.slug,
            lessonTitle: lesson.title || 'Untitled Lesson',
            moduleSlug: module.slug,
            completionStatus,
            progressPercentage,
            timeSpent,
            firstAccessed,
            lastAccessed,
            completedAt,
            score,
            passed,
            files,
          });
          totalLessons++;
        }
      }

      // Determine module completion status
      let moduleCompletionStatus = CompletionStatus.NOT_STARTED;
      let moduleProgressPercentage = 0;

      if (moduleCompletedLessons === lessons.length && lessons.length > 0) {
        moduleCompletionStatus = CompletionStatus.COMPLETED;
        moduleProgressPercentage = 100;
        completedModules++;
      } else if (moduleInProgressLessons > 0 || moduleCompletedLessons > 0) {
        moduleCompletionStatus = CompletionStatus.IN_PROGRESS;
        moduleProgressPercentage =
          lessons.length > 0
            ? Math.round((moduleCompletedLessons / lessons.length) * 100)
            : 0;
      }

      modules.push({
        moduleSlug: module.slug,
        moduleTitle: module.title || 'Untitled Module',
        completionStatus: moduleCompletionStatus,
        progressPercentage: moduleProgressPercentage,
        totalLessons: lessons.length,
        completedLessons: moduleCompletedLessons,
        inProgressLessons: moduleInProgressLessons,
        notStartedLessons: moduleNotStartedLessons,
        timeSpent: moduleTimeSpent,
        lessons,
      });
    }

    // Map overall completion status
    let overallCompletionStatus = CompletionStatus.NOT_STARTED;
    switch (unifiedProgress.overallCompletionStatus) {
      case 'not_started':
        overallCompletionStatus = CompletionStatus.NOT_STARTED;
        break;
      case 'in_progress':
        overallCompletionStatus = CompletionStatus.IN_PROGRESS;
        break;
      case 'completed':
        overallCompletionStatus = CompletionStatus.COMPLETED;
        break;
      case 'failed':
        overallCompletionStatus = CompletionStatus.FAILED;
        break;
    }

    // Calculate actual lesson counts from the modules data
    let actualCompletedLessons = 0;
    let actualInProgressLessons = 0;
    let actualNotStartedLessons = 0;
    let actualTotalLessons = 0;

    modules.forEach((module) => {
      actualCompletedLessons += module.completedLessons;
      actualInProgressLessons += module.inProgressLessons;
      actualNotStartedLessons += module.notStartedLessons;
      actualTotalLessons += module.totalLessons;
    });

    // Use the actual total lessons count from modules instead of manifest
    const finalTotalLessons =
      actualTotalLessons > 0 ? actualTotalLessons : totalLessons;

    // Calculate correct overall progress percentage
    const correctOverallProgressPercentage =
      finalTotalLessons > 0
        ? Math.round((actualCompletedLessons / finalTotalLessons) * 100)
        : 0;

    // Calculate correct overall completion status based on actual lesson counts
    let correctOverallCompletionStatus = CompletionStatus.NOT_STARTED;
    if (actualCompletedLessons === finalTotalLessons && finalTotalLessons > 0) {
      correctOverallCompletionStatus = CompletionStatus.COMPLETED;
    } else if (actualInProgressLessons > 0 || actualCompletedLessons > 0) {
      correctOverallCompletionStatus = CompletionStatus.IN_PROGRESS;
    }

    // Determine the last accessed file from the current lesson's content progress
    let currentFilePath: string | null = null;
    if (unifiedProgress.currentLessonSlug) {
      const currentLessonProgress = unifiedProgress.getLessonProgress(
        unifiedProgress.currentLessonSlug,
        unifiedProgress.currentModuleSlug,
      );
      if (currentLessonProgress?.contentProgress) {
        // Find the file with the most recent lastAccessed timestamp
        let mostRecentFile: { path: string; lastAccessed: Date } | null = null;
        for (const [filePath, fileProgress] of Object.entries(
          currentLessonProgress.contentProgress,
        )) {
          const fileLastAccessed = fileProgress?.lastAccessed
            ? new Date(fileProgress.lastAccessed)
            : null;
          if (
            fileLastAccessed &&
            (!mostRecentFile || fileLastAccessed > mostRecentFile.lastAccessed)
          ) {
            mostRecentFile = {
              path: filePath,
              lastAccessed: fileLastAccessed,
            };
          }
        }
        if (mostRecentFile) {
          currentFilePath = mostRecentFile.path;
        }
      }
    }

    return {
      courseId: course.courseId,
      userId: unifiedProgress.userId,
      courseTitle: course.title || 'Untitled Course',
      overallCompletionStatus: correctOverallCompletionStatus,
      overallProgressPercentage: correctOverallProgressPercentage,
      totalModules: modules.length,
      totalLessons: finalTotalLessons,
      completedModules,
      completedLessons: actualCompletedLessons,
      inProgressLessons: actualInProgressLessons,
      notStartedLessons: actualNotStartedLessons,
      totalTimeSpent: unifiedProgress.totalTimeSpent || 0,
      estimatedTotalTime: unifiedProgress.estimatedTotalTime,
      firstAccessed: unifiedProgress.firstAccessed,
      lastAccessed: unifiedProgress.lastAccessed,
      completedAt: unifiedProgress.completedAt,
      currentLessonSlug: unifiedProgress.currentLessonSlug || null,
      currentModuleSlug: unifiedProgress.currentModuleSlug || null,
      currentFilePath: currentFilePath,
      preAssessmentRequired: hasPreAssessment,
      preAssessmentCompleted: preAssessmentCompleted,
      preAssessmentExamId: preAssessment?.examId,
      postAssessmentRequired: hasPostAssessment,
      postAssessmentCompleted: postAssessmentCompleted,
      postAssessmentExamId: postAssessment?.examId,
      modules,
    };
  }
}
