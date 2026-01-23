import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  BeforeInsert,
  BeforeUpdate,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { UserOrganization } from './user-organization.entity';
import { Course } from '../../courses/entities/course.entity';
import { OrganizationLogo } from './organization-logo.entity';

@Entity('organization')
export class Organization {
  @PrimaryColumn({
    type: 'uuid',
    name: 'organization_id',
    default: () => 'gen_random_uuid()',
  })
  organizationId: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  address: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  email: string | null;

  @Column({ type: 'text', nullable: true, name: 'logo_url' })
  logoUrl: string | null;

  @Column({ type: 'jsonb', nullable: true })
  config: Record<string, any> | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  status: string | null; // 'active', 'inactive', 'suspended'

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true, name: 'phone_number' })
  phoneNumber: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  website: string | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @OneToMany(() => UserOrganization, (userOrg) => userOrg.organization)
  userOrganizations: UserOrganization[];

  @OneToMany(() => Course, (course) => course.organization)
  courses: Course[];

  @OneToMany(() => OrganizationLogo, (logo) => logo.organization)
  logos: OrganizationLogo[];

  @BeforeInsert()
  generateId() {
    if (!this.organizationId) {
      this.organizationId = uuidv4();
    }
  }

  @BeforeUpdate()
  updateTimestamp() {
    this.updatedAt = new Date();
  }
}
