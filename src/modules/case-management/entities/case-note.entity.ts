import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Case, CaseStatus } from './case.entity';

export enum CaseNoteType {
  NOTE = 'note',
  STATUS_CHANGE = 'status_change',
  FLAG_RAISED = 'flag_raised',
}

@Entity('case_note')
@Index(['caseId'])
@Index(['userId'])
@Index(['createdAt'])
@Index(['noteType'])
export class CaseNote {
  @PrimaryGeneratedColumn('uuid', { name: 'note_id' })
  noteId: string;

  @Column({ type: 'uuid', name: 'case_id' })
  caseId: string;

  @ManyToOne(() => Case, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'caseId' })
  case: Case;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'user_id', referencedColumnName: 'userId' })
  user: User;

  @Column({
    type: 'enum',
    enum: CaseNoteType,
    enumName: 'case_note_note_type_enum',
    name: 'note_type',
    default: CaseNoteType.NOTE,
  })
  noteType: CaseNoteType;

  @Column({ type: 'text', name: 'content' })
  content: string;

  @Column({
    type: 'enum',
    enum: CaseStatus,
    enumName: 'case_status_enum',
    nullable: true,
    name: 'previous_status',
  })
  previousStatus: CaseStatus | null;

  @Column({
    type: 'enum',
    enum: CaseStatus,
    enumName: 'case_status_enum',
    nullable: true,
    name: 'new_status',
  })
  newStatus: CaseStatus | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;
}

