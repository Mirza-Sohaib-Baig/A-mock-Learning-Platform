import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ExamQuestion } from './exam-question.entity';
import { ExamRubric } from './exam-rubric.entity';
import { ExamTimeslot } from './exam-timeslot.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';

export enum ExamType {
  PRACTICUM = 'practicum',
  PROCTORED = 'proctored',
  PRACTICE_ASSIGNMENT = 'practice_assignment',
  ASSESSMENT = 'assessment',
}

export enum ExamCategory {
  FINAL = 'final',
  MIDTERM = 'midterm',
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  PRACTICAL = 'practical',
  PROJECT = 'project',
  HOMEWORK = 'homework',
  PRE_ASSESSMENT = 'pre_assessment',
  POST_ASSESSMENT = 'post_assessment',
}

export enum ExamStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  SCHEDULED = 'scheduled',
  ARCHIVED = 'archived',
}

@Entity('exams')
@Index(['courseId'])
@Index(['status'])
@Index(['examType'])
@Index(['instructorId'])
export class Exam {
  @PrimaryGeneratedColumn('uuid')
  examId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: ExamType,
    default: ExamType.PRACTICUM,
  })
  examType: ExamType;

  @Column({
    type: 'enum',
    enum: ExamCategory,
    default: ExamCategory.QUIZ,
  })
  examCategory: ExamCategory;

  @Column({ type: 'int', default: 1 })
  maxAttempts: number;

  @Column({ type: 'uuid' })
  courseId: string;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 70.0 })
  passingScore: number;

  @Column({ type: 'int', comment: 'Duration in minutes' })
  duration: number;

  @Column({ type: 'timestamp' })
  examDate: Date;

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column({
    type: 'enum',
    enum: ExamStatus,
    default: ExamStatus.DRAFT,
  })
  status: ExamStatus;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  scheduledFor: Date;

  @Column({ type: 'boolean', default: false })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string;

  @Column({ type: 'uuid' })
  instructorId: string;

  // Practicum-specific fields
  @Column({ type: 'jsonb', nullable: true, name: 'problem' })
  problem: any; // For practicum exams - stores problem definition

  @Column({ type: 'jsonb', nullable: true, name: 'rubric' })
  rubric: any; // For practicum exams - stores grading rubric

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
    default: 100,
  })
  examScore: number; // For practicum exams - total exam score

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'userId' })
  creator: User;

  @OneToMany(() => ExamQuestion, (question) => question.exam, {
    cascade: true,
  })
  questions: ExamQuestion[];

  @OneToMany(() => ExamRubric, (rubric) => rubric.exam, {
    cascade: true,
  })
  rubrics: ExamRubric[];

  @OneToMany(() => ExamTimeslot, (timeslot) => timeslot.exam, {
    cascade: true,
  })
  timeslots: ExamTimeslot[];
}
