import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Organization } from './organization.entity';
import { User } from '../../users/entities/user.entity';

@Entity('user_org')
export class UserOrganization {
  @PrimaryColumn({
    type: 'uuid',
    name: 'user_org_id',
    default: () => 'gen_random_uuid()',
  })
  userOrgId: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'uuid', name: 'organization_id' })
  organizationId: string;

  @Column({ type: 'boolean', name: 'is_admin', default: false })
  isAdmin: boolean;

  @Column({ type: 'varchar', length: 50, nullable: true })
  role: string | null; // 'admin', 'editor', 'viewer', 'learner'

  @Column({ type: 'varchar', length: 50, nullable: true })
  status: string | null; // 'active', 'inactive', 'suspended'

  @Column({ type: 'timestamp', nullable: true, name: 'joined_at' })
  joinedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => User, (user) => user.userOrganizations, {
    onDelete: 'CASCADE',
  })
  @JoinColumn([{ name: 'user_id', referencedColumnName: 'userId' }])
  user: User;

  @ManyToOne(
    () => Organization,
    (organization) => organization.userOrganizations,
    {
      onDelete: 'CASCADE',
    },
  )
  @JoinColumn([
    { name: 'organization_id', referencedColumnName: 'organizationId' },
  ])
  organization: Organization;

  @BeforeInsert()
  generateId() {
    if (!this.userOrgId) {
      this.userOrgId = uuidv4();
    }
    if (!this.joinedAt) {
      this.joinedAt = new Date();
    }
  }

  @BeforeUpdate()
  updateTimestamp() {
    this.updatedAt = new Date();
  }
}
