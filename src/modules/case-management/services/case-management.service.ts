import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Case, CaseStatus } from '../entities/case.entity';
import { CaseNote, CaseNoteType } from '../entities/case-note.entity';
import { CreateCaseDto } from '../dto/create-case.dto';
import { UpdateCaseDto } from '../dto/update-case.dto';
import { CaseResponseDto } from '../dto/case-response.dto';
import { FindCasesDto } from '../dto/find-cases.dto';
import { CreateCaseNoteDto } from '../dto/create-case-note.dto';
import { CaseNoteResponseDto } from '../dto/case-note-response.dto';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';

@Injectable()
export class CaseManagementService {
  private readonly logger = new Logger(CaseManagementService.name);

  constructor(
    @InjectRepository(Case)
    private readonly caseRepository: Repository<Case>,
    @InjectRepository(CaseNote)
    private readonly caseNoteRepository: Repository<CaseNote>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
  ) {}

  async create(
    createCaseDto: CreateCaseDto,
    currentUser: any,
  ): Promise<CaseResponseDto> {
    // Get user's organization IDs
    const userOrgIds = TenantFilterUtils.getUserOrganizationIds(currentUser);
    if (userOrgIds.length === 0) {
      throw new ForbiddenException(
        'User must belong to an organization to create cases',
      );
    }

    // Validate learner exists and belongs to same organization
    const learner = await this.userRepository.findOne({
      where: { userId: createCaseDto.learnerId },
      relations: ['userOrganizations'],
    });

    if (!learner) {
      throw new NotFoundException('Learner not found');
    }

    const learnerOrgIds =
      learner.userOrganizations?.map((uo) => uo.organizationId) || [];
    const hasLearnerAccess = userOrgIds.some((orgId) =>
      learnerOrgIds.includes(orgId),
    );

    if (!hasLearnerAccess) {
      throw new ForbiddenException(
        'Learner must belong to the same organization as the creator',
      );
    }

    // Validate course exists and belongs to same organization
    const course = await this.courseRepository.findOne({
      where: { courseId: createCaseDto.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (!course.organizationId) {
      throw new BadRequestException('Course must belong to an organization');
    }

    if (!userOrgIds.includes(course.organizationId)) {
      throw new ForbiddenException(
        'Course must belong to the same organization as the creator',
      );
    }

    // Validate assigned coach exists, is a coach, and belongs to same organization
    const assignedCoach = await this.userRepository.findOne({
      where: { userId: createCaseDto.assignedTo },
      relations: ['roles', 'userOrganizations'],
    });

    if (!assignedCoach) {
      throw new NotFoundException('Assigned coach not found');
    }

    // Check if user has coach role (persona='coach')
    const hasCoachRole = assignedCoach.roles?.some(
      (role) => role.persona === 'coach',
    );

    if (!hasCoachRole) {
      throw new BadRequestException(
        'Assigned user must have a coach role',
      );
    }

    const coachOrgIds =
      assignedCoach.userOrganizations?.map((uo) => uo.organizationId) || [];
    const hasCoachAccess = userOrgIds.some((orgId) =>
      coachOrgIds.includes(orgId),
    );

    if (!hasCoachAccess) {
      throw new ForbiddenException(
        'Assigned coach must belong to the same organization as the creator',
      );
    }

    // Use the course's organization ID for the case
    const organizationId = course.organizationId;

    // Create the case
    const newCase = this.caseRepository.create({
      ...createCaseDto,
      organizationId,
      createdBy: currentUser.userId,
      status: CaseStatus.OPEN,
    });

    const savedCase = await this.caseRepository.save(newCase);

    // Create initial "Flag Raised" note
    const flagRaisedNote = this.caseNoteRepository.create({
      caseId: savedCase.caseId,
      userId: currentUser.userId,
      noteType: CaseNoteType.FLAG_RAISED,
      content: createCaseDto.description,
      previousStatus: null,
      newStatus: CaseStatus.OPEN,
    });
    await this.caseNoteRepository.save(flagRaisedNote);

    // Load relations for response
    const caseWithRelations = await this.caseRepository.findOne({
      where: { caseId: savedCase.caseId },
      relations: ['learner', 'course', 'assignedCoach', 'creator'],
    });

    return CaseResponseDto.fromEntity(caseWithRelations!);
  }

  async findAll(
    findCasesDto: FindCasesDto,
    currentUser: any,
  ): Promise<{ items: CaseResponseDto[]; total: number; page: number; limit: number; totalPages: number }> {
    const { page = 1, limit = 10, learnerId, courseId, status, flagType, assignedTo } = findCasesDto;

    const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);
    const userOrgIds = TenantFilterUtils.getUserOrganizationIds(currentUser);

    const queryBuilder = this.caseRepository
      .createQueryBuilder('case')
      .leftJoinAndSelect('case.learner', 'learner')
      .leftJoinAndSelect('case.course', 'course')
      .leftJoinAndSelect('case.assignedCoach', 'assignedCoach')
      .leftJoinAndSelect('case.creator', 'creator');

    // Apply organization filtering
    if (!isSuperadmin) {
      if (userOrgIds.length === 0) {
        // No access for users without org - return empty result set
        return {
          items: [],
          total: 0,
          page,
          limit,
          totalPages: 0,
        };
      }
      queryBuilder.andWhere('case.organizationId IN (:...organizationIds)', {
        organizationIds: userOrgIds,
      });
    }

    // Apply filters
    if (learnerId) {
      queryBuilder.andWhere('case.learnerId = :learnerId', { learnerId });
    }

    if (courseId) {
      queryBuilder.andWhere('case.courseId = :courseId', { courseId });
    }

    if (status) {
      queryBuilder.andWhere('case.status = :status', { status });
    }

    if (flagType) {
      queryBuilder.andWhere('case.flagType = :flagType', { flagType });
    }

    if (assignedTo) {
      queryBuilder.andWhere('case.assignedTo = :assignedTo', { assignedTo });
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    // Order by creation date (newest first)
    queryBuilder.orderBy('case.createdAt', 'DESC');

    const cases = await queryBuilder.getMany();

    return {
      items: cases.map((c) => CaseResponseDto.fromEntity(c)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(caseId: string, currentUser: any): Promise<CaseResponseDto> {
    const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);
    const userOrgIds = TenantFilterUtils.getUserOrganizationIds(currentUser);

    const queryBuilder = this.caseRepository
      .createQueryBuilder('case')
      .leftJoinAndSelect('case.learner', 'learner')
      .leftJoinAndSelect('case.course', 'course')
      .leftJoinAndSelect('case.assignedCoach', 'assignedCoach')
      .leftJoinAndSelect('case.creator', 'creator')
      .where('case.caseId = :caseId', { caseId });

    // Apply organization filtering
    if (!isSuperadmin) {
      if (userOrgIds.length === 0) {
        throw new ForbiddenException('User must belong to an organization');
      }
      queryBuilder.andWhere('case.organizationId IN (:...organizationIds)', {
        organizationIds: userOrgIds,
      });
    }

    const caseEntity = await queryBuilder.getOne();

    if (!caseEntity) {
      throw new NotFoundException('Case not found');
    }

    return CaseResponseDto.fromEntity(caseEntity);
  }

  async update(
    caseId: string,
    updateCaseDto: UpdateCaseDto,
    currentUser: any,
  ): Promise<CaseResponseDto> {
    // First, verify the case exists and user has access
    const existingCase = await this.findOne(caseId, currentUser);

    // If updating learner, course, or assignedTo, validate them
    if (updateCaseDto.learnerId || updateCaseDto.courseId || updateCaseDto.assignedTo) {
      const userOrgIds = TenantFilterUtils.getUserOrganizationIds(currentUser);

      if (updateCaseDto.learnerId) {
        const learner = await this.userRepository.findOne({
          where: { userId: updateCaseDto.learnerId },
          relations: ['userOrganizations'],
        });

        if (!learner) {
          throw new NotFoundException('Learner not found');
        }

        const learnerOrgIds =
          learner.userOrganizations?.map((uo) => uo.organizationId) || [];
        const hasLearnerAccess = userOrgIds.some((orgId) =>
          learnerOrgIds.includes(orgId),
        );

        if (!hasLearnerAccess) {
          throw new ForbiddenException(
            'Learner must belong to the same organization',
          );
        }
      }

      if (updateCaseDto.courseId) {
        const course = await this.courseRepository.findOne({
          where: { courseId: updateCaseDto.courseId },
        });

        if (!course) {
          throw new NotFoundException('Course not found');
        }

        if (!course.organizationId || !userOrgIds.includes(course.organizationId)) {
          throw new ForbiddenException(
            'Course must belong to the same organization',
          );
        }
      }

      if (updateCaseDto.assignedTo) {
        const assignedCoach = await this.userRepository.findOne({
          where: { userId: updateCaseDto.assignedTo },
          relations: ['roles', 'userOrganizations'],
        });

        if (!assignedCoach) {
          throw new NotFoundException('Assigned coach not found');
        }

        const hasCoachRole = assignedCoach.roles?.some(
          (role) => role.persona === 'coach',
        );

        if (!hasCoachRole) {
          throw new BadRequestException(
            'Assigned user must have a coach role',
          );
        }

        const coachOrgIds =
          assignedCoach.userOrganizations?.map((uo) => uo.organizationId) || [];
        const hasCoachAccess = userOrgIds.some((orgId) =>
          coachOrgIds.includes(orgId),
        );

        if (!hasCoachAccess) {
          throw new ForbiddenException(
            'Assigned coach must belong to the same organization',
          );
        }
      }
    }

    // Get the current case to check for status changes
    const currentCase = await this.caseRepository.findOne({
      where: { caseId },
    });

    if (!currentCase) {
      throw new NotFoundException('Case not found');
    }

    const previousStatus = currentCase.status;
    const statusChanged = updateCaseDto.status && updateCaseDto.status !== previousStatus;

    // Extract note from updateCaseDto if provided
    const { note, ...updateData } = updateCaseDto;

    // Update the case (excluding note field)
    await this.caseRepository.update(caseId, updateData);

    // If status changed, create a status change entry
    if (statusChanged) {
      const statusChangeNote = this.caseNoteRepository.create({
        caseId,
        userId: currentUser.userId,
        noteType: CaseNoteType.STATUS_CHANGE,
        content: note || `Status changed from ${previousStatus} to ${updateCaseDto.status}`,
        previousStatus,
        newStatus: updateCaseDto.status,
      });
      await this.caseNoteRepository.save(statusChangeNote);
    } else if (note) {
      // If only a note was provided (no status change), create a regular note
      const regularNote = this.caseNoteRepository.create({
        caseId,
        userId: currentUser.userId,
        noteType: CaseNoteType.NOTE,
        content: note,
        previousStatus: null,
        newStatus: null,
      });
      await this.caseNoteRepository.save(regularNote);
    }

    // Return updated case
    return this.findOne(caseId, currentUser);
  }

  async remove(caseId: string, currentUser: any): Promise<void> {
    // Verify the case exists and user has access
    await this.findOne(caseId, currentUser);

    await this.caseRepository.delete(caseId);
  }

  /**
   * Create a note for a case
   */
  async createNote(
    caseId: string,
    createNoteDto: CreateCaseNoteDto,
    currentUser: any,
  ): Promise<CaseNoteResponseDto> {
    // Verify the case exists and user has access
    await this.findOne(caseId, currentUser);

    const note = this.caseNoteRepository.create({
      caseId,
      userId: currentUser.userId,
      noteType: CaseNoteType.NOTE,
      content: createNoteDto.content,
      previousStatus: null,
      newStatus: null,
    });

    const savedNote = await this.caseNoteRepository.save(note);

    // Load user relation
    const noteWithUser = await this.caseNoteRepository.findOne({
      where: { noteId: savedNote.noteId },
      relations: ['user'],
    });

    return CaseNoteResponseDto.fromEntity(noteWithUser!);
  }

  /**
   * Get complete case history (all notes and status changes in chronological order)
   */
  async getCaseHistory(
    caseId: string,
    currentUser: any,
  ): Promise<CaseNoteResponseDto[]> {
    // Verify the case exists and user has access
    await this.findOne(caseId, currentUser);

    // Get all activities (notes and status changes) in chronological order
    const activities = await this.caseNoteRepository.find({
      where: { caseId },
      relations: ['user'],
      order: { createdAt: 'ASC' }, // Oldest first for timeline
    });

    return activities.map((activity) => CaseNoteResponseDto.fromEntity(activity));
  }

  /**
   * Get only notes for a case (excludes status changes and flag_raised entries)
   */
  async getCaseNotes(
    caseId: string,
    currentUser: any,
  ): Promise<CaseNoteResponseDto[]> {
    // Verify the case exists and user has access
    await this.findOne(caseId, currentUser);

    // Get only regular notes (exclude status changes and flag_raised)
    const notes = await this.caseNoteRepository.find({
      where: {
        caseId,
        noteType: CaseNoteType.NOTE,
      },
      relations: ['user'],
      order: { createdAt: 'ASC' },
    });

    return notes.map((note) => CaseNoteResponseDto.fromEntity(note));
  }
}

