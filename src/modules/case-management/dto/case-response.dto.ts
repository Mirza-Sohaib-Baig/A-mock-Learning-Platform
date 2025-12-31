import { ApiProperty } from '@nestjs/swagger';
import { Case, CaseStatus } from '../entities/case.entity';

export class CaseResponseDto {
  @ApiProperty({ description: 'Case ID' })
  caseId: string;

  @ApiProperty({ description: 'Learner ID' })
  learnerId: string;

  @ApiProperty({ description: 'Learner information', required: false })
  learner?: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course information', required: false })
  course?: {
    courseId: string;
    title: string | null;
  };

  @ApiProperty({ description: 'Flag type information', required: false })
  flagType?: {
    flagTypeId: string;
    name: string;
    label: string;
    description: string | null;
  };

  @ApiProperty({ description: 'Assigned coach ID' })
  assignedTo: string;

  @ApiProperty({ description: 'Assigned coach information', required: false })
  assignedCoach?: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({ description: 'Case description' })
  description: string;

  @ApiProperty({ enum: CaseStatus, description: 'Case status' })
  status: CaseStatus;

  @ApiProperty({ description: 'Organization ID' })
  organizationId: string;

  @ApiProperty({ description: 'Creator ID' })
  createdBy: string;

  @ApiProperty({ description: 'Creator information', required: false })
  creator?: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Updated at timestamp' })
  updatedAt: Date;

  static fromEntity(caseEntity: Case): CaseResponseDto {
    const dto = new CaseResponseDto();
    dto.caseId = caseEntity.caseId;
    dto.learnerId = caseEntity.learnerId;
    dto.courseId = caseEntity.courseId;
    dto.assignedTo = caseEntity.assignedTo;
    dto.description = caseEntity.description;
    dto.status = caseEntity.status;
    dto.organizationId = caseEntity.organizationId;
    dto.createdBy = caseEntity.createdBy;
    dto.createdAt = caseEntity.createdAt;
    dto.updatedAt = caseEntity.updatedAt;

    if (caseEntity.learner) {
      dto.learner = {
        userId: caseEntity.learner.userId,
        firstName: caseEntity.learner.firstName,
        lastName: caseEntity.learner.lastName,
        email: caseEntity.learner.email,
      };
    }

    if (caseEntity.course) {
      dto.course = {
        courseId: caseEntity.course.courseId,
        title: caseEntity.course.title || null,
      };
    }

    if (caseEntity.assignedCoach) {
      dto.assignedCoach = {
        userId: caseEntity.assignedCoach.userId,
        firstName: caseEntity.assignedCoach.firstName,
        lastName: caseEntity.assignedCoach.lastName,
        email: caseEntity.assignedCoach.email,
      };
    }

    if (caseEntity.creator) {
      dto.creator = {
        userId: caseEntity.creator.userId,
        firstName: caseEntity.creator.firstName,
        lastName: caseEntity.creator.lastName,
        email: caseEntity.creator.email,
      };
    }

    if (caseEntity.flagType) {
      dto.flagType = {
        flagTypeId: caseEntity.flagType.flagTypeId,
        name: caseEntity.flagType.name,
        label: caseEntity.flagType.label,
        description: caseEntity.flagType.description,
      };
    }

    return dto;
  }
}

