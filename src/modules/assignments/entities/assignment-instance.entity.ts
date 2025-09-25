import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('assignment_instance')
export class AssignmentInstance {
  @PrimaryGeneratedColumn('uuid', { name: 'instance_id' })
  instanceId: string;

  @Column({ name: 'assignment_id', type: 'uuid', nullable: true })
  assignmentId: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'course_id', type: 'uuid' })
  courseId: string;

  @Column({ name: 'assignment_path', type: 'text' })
  assignmentPath: string;

  @Column({ name: 'upload_url', type: 'text', nullable: true })
  uploadUrl: string | null;

  @Column({ name: 'timestamp', type: 'timestamp', nullable: true })
  timestamp: Date | null;

  @Column({ name: 'score', type: 'integer', nullable: true })
  score: number | null;

  @Column({ 
    name: 'requirement_submissions', 
    type: 'jsonb', 
    nullable: true 
  })
  requirementSubmissions: any;

  @Column({ 
    name: 'submission_status', 
    type: 'varchar', 
    default: 'draft' 
  })
  submissionStatus: 'draft' | 'submitted' | 'graded' | 'returned';

  @Column({ 
    name: 'submission_metadata', 
    type: 'jsonb', 
    nullable: true 
  })
  submissionMetadata: any;

  @Column({ 
    name: 'grading_info', 
    type: 'jsonb', 
    nullable: true 
  })
  gradingInfo: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // User relationship can be added later if needed
  // @ManyToOne(() => User, { onDelete: 'CASCADE' })
  // @JoinColumn({ name: 'user_id' })
  // user: User;
}
