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
  @PrimaryGeneratedColumn('uuid', { name: 'answer_id' })
  answerId: string;

  @Column({ type: 'uuid', name: 'response_id' })
  responseId: string;

  @Column({ type: 'uuid', name: 'question_id' })
  questionId: string;

  @Column({ type: 'jsonb', name: 'answer_value' })
  answerValue: any; // Flexible to store any answer type

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => RQAssessmentResponse, (response) => response.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'response_id' })
  response: RQAssessmentResponse;

  @ManyToOne(() => RQAssessmentQuestion, (question) => question.answers, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'question_id' })
  question: RQAssessmentQuestion;
}

