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
  Index,
  Unique,
} from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Organization } from './organization.entity';

export enum LogoType {
  LOGO = 'logo',
  LOGO_WITH_NAME = 'logoWithName',
}

@Entity('organization_logo')
@Unique(['organizationId', 'logoType'])
@Index(['organizationId'])
export class OrganizationLogo {
  @PrimaryColumn({
    type: 'uuid',
    name: 'logo_id',
    default: () => 'gen_random_uuid()',
  })
  logoId: string;

  @Column({ type: 'uuid', name: 'organization_id' })
  organizationId: string;

  @Column({
    type: 'varchar',
    length: 50,
    name: 'logo_type',
  })
  logoType: LogoType;

  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName: string;

  @Column({ type: 'varchar', length: 500, name: 'file_key' })
  fileKey: string;

  @Column({ type: 'text', nullable: true, name: 'file_url' })
  fileUrl: string | null;

  @Column({ type: 'bigint', name: 'file_size' })
  fileSize: number;

  @Column({ type: 'varchar', length: 100, name: 'mime_type' })
  mimeType: string;

  @Column({ type: 'integer' })
  width: number;

  @Column({ type: 'integer' })
  height: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'timestamp', nullable: true, name: 'uploaded_at' })
  uploadedAt: Date | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => Organization, (organization) => organization.logos, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @BeforeInsert()
  generateId() {
    if (!this.logoId) {
      this.logoId = uuidv4();
    }
    if (!this.uploadedAt) {
      this.uploadedAt = new Date();
    }
  }

  @BeforeUpdate()
  updateTimestamp() {
    this.updatedAt = new Date();
  }
}
