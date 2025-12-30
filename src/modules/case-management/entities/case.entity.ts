import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { CaseNote } from './case-note.entity';

export enum CaseFlagType {
  CONTENT_UNDERSTANDING_ISSUE = 'content_understanding_issue',
  ASSESSMENT_DIFFICULTY_CONFUSION = 'assessment_difficulty_confusion',
  ASSIGNMENT_SUBMISSION_ISSUE = 'assignment_submission_issue',
  TECHNICAL_PLATFORM_ISSUE = 'technical_platform_issue',
  PACING_WORKLOAD_CONCERN = 'pacing_workload_concern',
  ATTENDANCE_ISSUE = 'attendance_issue',
  FEEDBACK_REQUEST = 'feedback_request',
  PERSONAL_WELLBEING_CONCERN = 'personal_wellbeing_concern',
}

export enum CaseStatus {
  OPEN = 'open',
  IN_PROGRESS = 'in_progress',
  RESOLVED = 'resolved',
  CLOSED = 'closed',
}

@Entity('case')
@Index(['organizationId'])
@Index(['learnerId'])
@Index(['assignedTo'])
@Index(['status'])
@Index(['createdAt'])
export class Case {
  @PrimaryGeneratedColumn('uuid', { name: 'case_id' })
  caseId: string;

  @Column({ type: 'uuid', name: 'learner_id' })
  learnerId: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'learner_id', referencedColumnName: 'userId' })
  learner: User;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  @ManyToOne(() => Course, { nullable: false })
  @JoinColumn({ name: 'course_id', referencedColumnName: 'courseId' })
  course: Course;

  @Column({
    type: 'enum',
    enum: CaseFlagType,
    name: 'flag_type',
  })
  flagType: CaseFlagType;

  @Column({ type: 'uuid', name: 'assigned_to' })
  assignedTo: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'assigned_to', referencedColumnName: 'userId' })
  assignedCoach: User;

  @Column({ type: 'text' })
  description: string;

  @Column({
    type: 'enum',
    enum: CaseStatus,
    default: CaseStatus.OPEN,
  })
  status: CaseStatus;

  @Column({ type: 'uuid', name: 'organization_id' })
  organizationId: string;

  @Column({ type: 'uuid', name: 'created_by' })
  createdBy: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'created_by', referencedColumnName: 'userId' })
  creator: User;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @OneToMany(() => CaseNote, (note) => note.case, { cascade: true })
  notes: CaseNote[];
}

