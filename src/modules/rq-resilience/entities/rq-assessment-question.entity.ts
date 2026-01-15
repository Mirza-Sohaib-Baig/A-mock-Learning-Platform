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
import { RQAssessmentSection } from './rq-assessment-section.entity';
import { RQAssessmentAnswer } from './rq-assessment-answer.entity';
import { RQExternalAssessmentAnswer } from './rq-external-assessment-answer.entity';
import { RQQuestionType } from '../enums/question-type.enum';

@Entity('rq_assessment_question')
@Index(['sectionId'])
@Index(['order'])
@Index(['questionType'])
export class RQAssessmentQuestion {
  @PrimaryGeneratedColumn('uuid', { name: 'question_id' })
  questionId: string;

  @Column({ type: 'uuid', name: 'section_id' })
  sectionId: string;

  @Column({ type: 'text', name: 'question_text' })
  questionText: string;

  @Column({
    type: 'varchar',
    length: 50,
    name: 'question_type',
  })
  questionType: string;

  @Column({ type: 'int', default: 1 })
  order: number;

  @Column({ type: 'boolean', default: true, name: 'is_required' })
  isRequired: boolean;

  @Column({ type: 'jsonb', nullable: true })
  options: any; // For choice-based questions (choices, scale, etc.)

  @Column({ type: 'jsonb', nullable: true })
  settings: any; // Additional settings (min/max for rating, etc.)

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => RQAssessmentSection, (section) => section.questions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'section_id' })
  section: RQAssessmentSection;

  @OneToMany(() => RQAssessmentAnswer, (answer) => answer.question)
  answers: RQAssessmentAnswer[];

  @OneToMany(() => RQExternalAssessmentAnswer, (answer) => answer.question)
  externalAnswers: RQExternalAssessmentAnswer[];
}
