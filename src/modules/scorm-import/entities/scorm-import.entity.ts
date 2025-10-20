import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { Course } from '../../courses/entities/course.entity';
import { Attachment } from '../../attachments/entities/attachment.entity';
import { ScormImportLog } from './scorm-import-log.entity';

export enum ScormImportStatus {
  PENDING = 'pending',
  VALIDATING = 'validating',
  EXTRACTING = 'extracting',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum ScormVersion {
  SCORM_1_2 = '1.2',
  SCORM_2004 = '2004',
}

@Entity('scorm_imports')
@Index(['courseId'])
@Index(['importedBy'])
@Index(['importStatus'])
@Index(['importedAt'])
export class ScormImport {
  @PrimaryGeneratedColumn('uuid', { name: 'import_id' })
  importId: string;

  @Column({ type: 'uuid', nullable: true, name: 'course_id' })
  courseId: string | null;

  @Column({ type: 'varchar', length: 255, name: 'original_filename' })
  originalFilename: string;

  @Column({ type: 'bigint', name: 'file_size' })
  fileSize: number;

  @Column({
    type: 'varchar',
    length: 20,
    nullable: true,
    name: 'scorm_version',
  })
  scormVersion: ScormVersion;

  @Column({
    type: 'enum',
    enum: ScormImportStatus,
    default: ScormImportStatus.PENDING,
    name: 'import_status',
  })
  importStatus: ScormImportStatus;

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'import_settings',
  })
  importSettings: {
    courseType?: 'self-paced' | 'instructor-led';
    saveAsDraft?: boolean;
    publishImmediately?: boolean;
  };

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'validation_errors',
  })
  validationErrors: string[];

  @Column({
    type: 'jsonb',
    nullable: true,
    name: 'import_preview',
  })
  importPreview: {
    title?: string;
    description?: string;
    totalModules?: number;
    totalLessons?: number;
    estimatedDuration?: number;
    scormMetadata?: any;
  };

  @Column({ type: 'integer', default: 0, name: 'progress_percentage' })
  progressPercentage: number;

  @Column({ type: 'integer', nullable: true, name: 'total_files' })
  totalFiles: number | null;

  @Column({ type: 'integer', nullable: true, name: 'current_file_number' })
  currentFileNumber: number | null;

  @Column({
    type: 'varchar',
    length: 500,
    nullable: true,
    name: 'current_file_name',
  })
  currentFileName: string | null;

  @Column({ type: 'uuid', name: 'imported_by' })
  importedBy: string;

  @CreateDateColumn({ name: 'imported_at' })
  importedAt: Date;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'completed_at',
  })
  completedAt: Date;

  @Column({
    type: 'text',
    nullable: true,
    name: 'error_message',
  })
  errorMessage: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'bucket_url',
  })
  bucketUrl: string;

  @Column({
    type: 'uuid',
    nullable: true,
    name: 'attachment_id',
  })
  attachmentId: string;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'imported_by' })
  importer: User;

  @ManyToOne(() => Attachment, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'attachment_id' })
  attachment: Attachment;

  @OneToMany(() => ScormImportLog, (log) => log.scormImport)
  logs: ScormImportLog[];
}
