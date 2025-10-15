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
import { RQAssessmentResponse } from './rq-assessment-response.entity';
import { RQAssessmentQuestion } from './rq-assessment-question.entity';

@Entity('rq_assessment_answer')
@Index(['responseId'])
@Index(['questionId'])
export class RQAssessmentAnswer {
  @PrimaryGeneratedColumn('uuid')
  answerId: string;

  @Column({ type: 'uuid' })
  responseId: string;

  @Column({ type: 'uuid' })
  questionId: string;

  @Column({ type: 'jsonb' })
  answerValue: any; // Flexible to store any answer type

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => RQAssessmentResponse, (response) => response.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'responseId' })
  response: RQAssessmentResponse;

  @ManyToOne(() => RQAssessmentQuestion, (question) => question.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'questionId' })
  question: RQAssessmentQuestion;
}

