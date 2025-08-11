import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Exam } from './exam.entity';

@Entity('exam_rubrics')
@Index(['examId'])
export class ExamRubric {
  @PrimaryGeneratedColumn('uuid')
  rubricId: string;

  @Column({ type: 'uuid' })
  examId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb' })
  criteria: any; // Structured rubric criteria

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Exam, (exam) => exam.rubrics, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'examId' })
  exam: Exam;
} 