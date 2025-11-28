import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  CreateDateColumn,
} from 'typeorm';
import { RQResilienceAssessment } from './rq-resilience-assessment.entity';
import { Organization } from '../../organizations/entities/organization.entity';

@Entity('rq_assessment_organization')
@Index(['assessmentId', 'organizationId'], { unique: true })
@Index(['assessmentId'])
@Index(['organizationId'])
export class RQAssessmentOrganization {
  @PrimaryGeneratedColumn('uuid', { name: 'id' })
  id: string;

  @Column({ type: 'uuid', name: 'assessment_id' })
  assessmentId: string;

  @Column({ type: 'uuid', name: 'organization_id' })
  organizationId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(
    () => RQResilienceAssessment,
    (assessment) => assessment.assessmentOrganizations,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn({ name: 'assessment_id' })
  assessment: RQResilienceAssessment;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;
}
