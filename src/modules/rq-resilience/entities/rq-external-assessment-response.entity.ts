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
import { EmailAccessCode } from '../../rri-landing-page/entities/email-access-code.entity';
import { RQExternalAssessmentAnswer } from './rq-external-assessment-answer.entity';
import { RQResponseStatus } from '../enums/response-status.enum';

@Entity('rq_external_assessment_response')
@Index(['assessmentId'])
@Index(['externalUserId'])
@Index(['status'])
export class RQExternalAssessmentResponse {
  @PrimaryGeneratedColumn('uuid', { name: 'response_id' })
  responseId: string;

  @Column({ type: 'uuid', name: 'assessment_id' })
  assessmentId: string;

  @Column({ type: 'uuid', name: 'external_user_id' })
  externalUserId: string;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    name: 'started_at',
  })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true, name: 'submitted_at' })
  submittedAt: Date;

  @Column({
    type: 'varchar',
    length: 50,
    default: RQResponseStatus.IN_PROGRESS,
  })
  status: string;

  @Column({ type: 'varchar', length: 50, nullable: true, name: 'career_stage' })
  careerStage: string | null;

  @Column({ type: 'jsonb', nullable: true, name: 'domain_scores' })
  domainScores: Record<
    string,
    {
      rawScore: number;
      percentage: number;
      classification: 'Low' | 'Developing' | 'Strong';
      definition: string;
      your_result?: string;
      how_others_may_see_you?: string;
      quick_tip?: string;
    }
  > | null;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'overall_resilience_index',
  })
  overallResilienceIndex: number | null;

  @Column({ type: 'int', default: 0, name: 'current_question_index' })
  currentQuestionIndex: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(
    () => RQResilienceAssessment,
    (assessment) => assessment.externalResponses,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'assessment_id' })
  assessment: RQResilienceAssessment;

  @ManyToOne(() => EmailAccessCode)
  @JoinColumn({ name: 'external_user_id', referencedColumnName: 'id' })
  externalUser: EmailAccessCode;

  @OneToMany(() => RQExternalAssessmentAnswer, (answer) => answer.response, {
    cascade: true,
  })
  answers: RQExternalAssessmentAnswer[];
}

