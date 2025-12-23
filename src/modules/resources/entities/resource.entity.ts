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
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Category } from '../../categories/entities/category.entity';
import { Organization } from '../../organizations/entities/organization.entity';

export enum ResourceFormat {
  ARTICLE = 'article',
  VIDEO = 'video',
  PDF = 'pdf',
  DOCUMENT = 'document',
  IMAGE = 'image',
  AUDIO = 'audio',
  LINK = 'link',
  OTHER = 'other',
}

@Entity('resources')
@Index(['title'])
@Index(['format'])
@Index(['courseId'])
@Index(['uploadedById'])
@Index(['categoryId'])
@Index(['organizationId'])
export class Resource {
  @PrimaryGeneratedColumn('uuid', { name: 'resource_id' })
  resourceId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'uuid', name: 'category_id' })
  categoryId: string;

  @Column({
    type: 'enum',
    enum: ResourceFormat,
    default: ResourceFormat.OTHER,
  })
  format: ResourceFormat;

  @Column({ type: 'uuid', nullable: true, name: 'course_id' })
  courseId: string | null;

  @Column({ type: 'uuid', name: 'uploaded_by_id' })
  uploadedById: string;

  @Column({ type: 'text', nullable: true })
  content: string; // Rich text editor content (markdown/HTML)

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'int', default: 0, name: 'download_count' })
  downloadCount: number;

  @Column({ type: 'int', default: 0, name: 'view_count' })
  viewCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ type: 'varchar', length: 1000, nullable: true, name: 'bucket_url' })
  bucketUrl?: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'file_key' })
  fileKey?: string | null;

  @Column({ type: 'uuid', nullable: true, name: 'organization_id' })
  organizationId: string | null;

  // Relations
  @ManyToOne(() => Course, { nullable: true })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => Organization, { nullable: true })
  @JoinColumn({ name: 'organization_id' })
  organization: Organization;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'uploaded_by_id' })
  uploadedBy: User;

  @ManyToOne(() => Category)
  @JoinColumn({ name: 'category_id' })
  category: Category;
}
