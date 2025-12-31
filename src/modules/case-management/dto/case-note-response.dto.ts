import { ApiProperty } from '@nestjs/swagger';
import { CaseNote, CaseNoteType } from '../entities/case-note.entity';
import { CaseStatus } from '../entities/case.entity';

export class CaseNoteResponseDto {
  @ApiProperty({ description: 'Note ID' })
  noteId: string;

  @ApiProperty({ description: 'Case ID' })
  caseId: string;

  @ApiProperty({ description: 'User ID who created the note' })
  userId: string;

  @ApiProperty({ description: 'User information', required: false })
  user?: {
    userId: string;
    firstName: string;
    lastName: string;
    email: string;
  };

  @ApiProperty({ enum: CaseNoteType, description: 'Type of note' })
  noteType: CaseNoteType;

  @ApiProperty({ description: 'Note content' })
  content: string;

  @ApiProperty({ enum: CaseStatus, nullable: true, description: 'Previous status (for status changes)' })
  previousStatus: CaseStatus | null;

  @ApiProperty({ enum: CaseStatus, nullable: true, description: 'New status (for status changes)' })
  newStatus: CaseStatus | null;

  @ApiProperty({ description: 'Created at timestamp' })
  createdAt: Date;

  static fromEntity(note: CaseNote): CaseNoteResponseDto {
    const dto = new CaseNoteResponseDto();
    dto.noteId = note.noteId;
    dto.caseId = note.caseId;
    dto.userId = note.userId;
    dto.noteType = note.noteType;
    dto.content = note.content;
    dto.previousStatus = note.previousStatus;
    dto.newStatus = note.newStatus;
    dto.createdAt = note.createdAt;

    if (note.user) {
      dto.user = {
        userId: note.user.userId,
        firstName: note.user.firstName,
        lastName: note.user.lastName,
        email: note.user.email,
      };
    }

    return dto;
  }
}

