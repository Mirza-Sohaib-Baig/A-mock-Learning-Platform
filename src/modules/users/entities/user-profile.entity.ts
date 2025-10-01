import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryColumn,
  PrimaryGeneratedColumn,
  OneToMany,
} from 'typeorm';
import { User } from './user.entity';

@Entity('user_profile')
export class UserProfile {
  @PrimaryColumn({
    type: 'uuid',
    name: 'id',
    default: () => 'gen_random_uuid()',
  })
  id: string;

  @OneToOne(() => User, (user) => user.profile)
  @JoinColumn({ name: 'user_id' })
  user: User;

  // Basic Profile Information
  @Column({ type: 'text', nullable: true, name: 'bio' })
  bio: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'linkedin_url' })
  linkedinUrl: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'website_url' })
  websiteUrl: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'portfolio_url' })
  portfolioUrl: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'phone' })
  phone: string | null;

  @Column({ type: 'varchar', nullable: true, name: 'resume_path' })
  resumePath: string | null;

  // Skills & Interests (combined as one field since UI shows them together)
  @Column({ type: 'jsonb', nullable: true, name: 'skills_and_interests' })
  skillsAndInterests: string[];

  // Career Stage (for the progress tracker)
  @Column({
    type: 'enum',
    enum: ['Learner', 'Interns', 'Junior Developer', 'DevOps Engineer'],
    default: 'Learner',
    name: 'career_stage',
  })
  careerStage: string;

  // Timestamps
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

  @Column({
    type: 'enum',
    enum: ['dark', 'light'],
    default: 'light',
    name: 'theme',
    nullable: true,
  })
  theme: 'dark' | 'light';

  // Profile Visibility Settings
  @Column({
    type: 'boolean',
    default: true,
    name: 'profile_information_visible',
  })
  profileInformationVisible: boolean;

  @Column({ type: 'boolean', default: true, name: 'bio_visible' })
  bioVisible: boolean;

  @Column({ type: 'boolean', default: true, name: 'skills_interests_visible' })
  skillsInterestsVisible: boolean;

  @Column({ type: 'boolean', default: true, name: 'learning_goals_visible' })
  learningGoalsVisible: boolean;

  @Column({
    type: 'boolean',
    default: false,
    name: 'employment_history_visible',
  })
  employmentHistoryVisible: boolean;

  // User Timezone
  @Column({
    type: 'varchar',
    nullable: true,
    name: 'timezone',
    default: 'UTC',
  })
  timezone: string | null;
}
