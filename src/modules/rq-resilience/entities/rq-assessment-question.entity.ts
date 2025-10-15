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
import { RQQuestionType } from '../enums/question-type.enum';

@Entity('rq_assessment_question')
@Index(['sectionId'])
@Index(['order'])
@Index(['questionType'])
export class RQAssessmentQuestion {
  @PrimaryGeneratedColumn('uuid')
  questionId: string;

  @Column({ type: 'uuid' })
  sectionId: string;

  @Column({ type: 'text' })
  questionText: string;

  @Column({
    type: 'varchar',
    length: 50,
  })
  questionType: string;

  @Column({ type: 'int', default: 1 })
  order: number;

  @Column({ type: 'boolean', default: true })
  isRequired: boolean;

  @Column({ type: 'jsonb', nullable: true })
  options: any; // For choice-based questions (choices, scale, etc.)

  @Column({ type: 'jsonb', nullable: true })
  settings: any; // Additional settings (min/max for rating, etc.)

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => RQAssessmentSection, (section) => section.questions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'sectionId' })
  section: RQAssessmentSection;

  @OneToMany(() => RQAssessmentAnswer, (answer) => answer.question)
  answers: RQAssessmentAnswer[];
}

