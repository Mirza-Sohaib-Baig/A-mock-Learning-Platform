import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';

export enum EmploymentType {
  FULL_TIME = 'Full Time',
  PART_TIME = 'Part Time',
  CONTRACT = 'Contract',
  FREELANCE = 'Freelance',
  INTERNSHIP = 'Internship',
}

export enum WorkMode {
  ON_SITE = 'On Site',
  ON_SITE_ALT = 'On-site',
  REMOTE = 'Remote',
  HYBRID = 'Hybrid',
}

@Entity('employment_history')
export class EmploymentHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.employmentHistory)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ type: 'varchar', name: 'job_title' })
  jobTitle: string;

  @Column({ type: 'varchar', name: 'company_name' })
  companyName: string;

  @Column({ type: 'enum', enum: EmploymentType, name: 'employment_type' })
  employmentType: EmploymentType;

  @Column({ type: 'enum', enum: WorkMode, name: 'work_mode' })
  workMode: WorkMode;

  @Column({ type: 'date', name: 'start_date' })
  startDate: Date;

  @Column({ type: 'date', nullable: true, name: 'end_date' })
  endDate: Date | null;

  @Column({ type: 'boolean', default: false, name: 'is_current' })
  isCurrent: boolean;

  @Column({ type: 'varchar', nullable: true, name: 'location' })
  location: string | null;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
    name: 'salary',
  })
  salary: number | null;

  @Column({
    type: 'varchar',
    nullable: true,
    name: 'salary_currency',
    default: 'USD',
  })
  salaryCurrency: string | null;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description: string | null;

  @Column({ type: 'text', nullable: true, name: 'responsibilities' })
  responsibilities: string | null;

  @Column({ type: 'int', default: 1, name: 'sort_order' })
  sortOrder: number;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    name: 'created_at',
  })
  createdAt: Date;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
    name: 'updated_at',
  })
  updatedAt: Date;
}
