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
  @PrimaryGeneratedColumn('uuid', { name: 'section_id' })
  sectionId: string;

  @Column({ type: 'uuid', name: 'assessment_id' })
  assessmentId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', default: 1 })
  order: number;

  @Column({ type: 'boolean', default: false, name: 'is_required' })
  isRequired: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(
    () => RQResilienceAssessment,
    (assessment) => assessment.sections,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'assessment_id' })
  assessment: RQResilienceAssessment;

  @OneToMany(() => RQAssessmentQuestion, (question) => question.section, {
    cascade: true,
  })
  questions: RQAssessmentQuestion[];
}
