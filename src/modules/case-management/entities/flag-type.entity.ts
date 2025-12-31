import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('flag_type')
@Index(['name'], { unique: true })
export class FlagType {
  @PrimaryGeneratedColumn('uuid', { name: 'flag_type_id' })
  flagTypeId: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  name: string; // e.g., 'attendance_issue'

  @Column({ type: 'varchar', length: 255 })
  label: string; // e.g., 'Attendance Issue'

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

