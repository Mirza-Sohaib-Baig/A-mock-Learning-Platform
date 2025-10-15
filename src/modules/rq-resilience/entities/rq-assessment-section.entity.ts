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
import { RQResilienceAssessment } from './rq-resilience-assessment.entity';
import { RQAssessmentQuestion } from './rq-assessment-question.entity';

@Entity('rq_assessment_section')
@Index(['assessmentId'])
@Index(['order'])
export class RQAssessmentSection {
  @PrimaryGeneratedColumn('uuid')
  sectionId: string;

  @Column({ type: 'uuid' })
  assessmentId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', default: 1 })
  order: number;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => RQResilienceAssessment, (assessment) => assessment.sections, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'assessmentId' })
  assessment: RQResilienceAssessment;

  @OneToMany(() => RQAssessmentQuestion, (question) => question.section, {
    cascade: true,
  })
  questions: RQAssessmentQuestion[];
}

