import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum AttachmentType {
  IMAGE = 'image',
  DOCUMENT = 'document',
  VIDEO = 'video',
  AUDIO = 'audio',
  PDF = 'pdf',
  ASSIGNMENT_SUBMISSION = 'assignment_submission',
  ASSIGNMENT_ZIP_SUBMISSION = 'assignment_zip_submission',
  OTHER = 'other',
}

@Entity('attachments')
@Index(['attachableType', 'attachableId'])
@Index(['uploadedById'])
@Index(['type'])
@Index(['isActive'])
export class Attachment {
  @PrimaryGeneratedColumn('uuid', { name: 'attachment_id' })
  attachmentId: string;

  @Column({ type: 'varchar', length: 255, name: 'original_name' })
  originalName: string; // Original filename

  @Column({ type: 'varchar', length: 255, name: 'file_name' })
  fileName: string; // Stored filename (UUID)

  @Column({ type: 'varchar', length: 500, name: 'file_path' })
  filePath: string; // Relative path to file

  @Column({ type: 'varchar', length: 100, name: 'mime_type' })
  mimeType: string; // File MIME type

  @Column({ type: 'bigint', name: 'file_size' })
  fileSize: number; // File size in bytes

  @Column({ type: 'enum', enum: AttachmentType, default: AttachmentType.OTHER })
  type: AttachmentType;

  @Column({ type: 'varchar', length: 100, name: 'attachable_type' })
  attachableType: string; // Model name (e.g., 'Resource', 'Course', 'User')

  @Column({ type: 'uuid', name: 'attachable_id' })
  attachableId: string; // ID of the related model

  @Column({ type: 'varchar', length: 100, nullable: true })
  field: string; // Field name (e.g., 'image', 'document', 'avatar')

  @Column({ type: 'uuid', name: 'uploaded_by_id' })
  uploadedById: string; // User who uploaded the file

  @Column({ type: 'int', default: 0, name: 'download_count' })
  downloadCount: number;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
} 