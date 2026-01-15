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
import { Course } from '../../courses/entities/course.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { User } from '../../users/entities/user.entity';
import { RQAssessmentSection } from './rq-assessment-section.entity';
import { RQAssessmentResponse } from './rq-assessment-response.entity';
import { RQExternalAssessmentResponse } from './rq-external-assessment-response.entity';
import { RQAssessmentOrganization } from './rq-assessment-organization.entity';
import { RQAssessmentStatus } from '../enums/assessment-status.enum';

@Entity('rq_resilience_assessment')
@Index(['courseId'])
@Index(['organizationId'])
@Index(['status'])
export class RQResilienceAssessment {
  @PrimaryGeneratedColumn('uuid', { name: 'assessment_id' })
  assessmentId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column({ type: 'text', nullable: true })
  overview: string;

  @Column({ type: 'uuid', nullable: true, name: 'course_id' })
  courseId: string;

  @Column({ type: 'uuid', nullable: true, name: 'organization_id' })
  organizationId: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string | null;

  @Column({
    type: 'varchar',
    length: 50,
    default: RQAssessmentStatus.DRAFT,
  })
  status: string;

  @Column({ type: 'timestamp', nullable: true, name: 'published_at' })
  publishedAt: Date;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'smallint', default: 1, name: 'active_on_website' })
  activeOnWebsite: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'userId' })
  creator: User;

  @OneToMany(() => RQAssessmentSection, (section) => section.assessment, {
    cascade: true,
  })
  sections: RQAssessmentSection[];

  @OneToMany(() => RQAssessmentResponse, (response) => response.assessment)
  responses: RQAssessmentResponse[];

  @OneToMany(() => RQExternalAssessmentResponse, (response) => response.assessment)
  externalResponses: RQExternalAssessmentResponse[];

  @OneToMany(() => RQAssessmentOrganization, (ao) => ao.assessment, {
    cascade: true,
  })
  assessmentOrganizations: RQAssessmentOrganization[];
}
