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
import { RQAssessmentStatus } from '../enums/assessment-status.enum';

@Entity('rq_resilience_assessment')
@Index(['courseId'])
@Index(['organizationId'])
@Index(['status'])
export class RQResilienceAssessment {
  @PrimaryGeneratedColumn('uuid')
  assessmentId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'text', nullable: true })
  instructions: string;

  @Column({ type: 'uuid', nullable: true })
  courseId: string;

  @Column({ type: 'uuid', nullable: true })
  organizationId: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'created_by' })
  createdBy: string | null;

  @Column({
    type: 'varchar',
    length: 50,
    default: RQAssessmentStatus.DRAFT,
  })
  status: string;

  @Column({ type: 'timestamp', nullable: true })
  publishedAt: Date;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @ManyToOne(() => Organization, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'organizationId' })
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
}

