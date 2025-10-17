import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ScormImport } from './scorm-import.entity';

export enum ScormLogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

@Entity('scorm_import_logs')
@Index(['importId'])
@Index(['logLevel'])
export class ScormImportLog {
  @PrimaryGeneratedColumn('uuid', { name: 'log_id' })
  logId: string;

  @Column({ type: 'uuid', name: 'import_id' })
  importId: string;

  @Column({ 
    type: 'enum', 
    enum: ScormLogLevel, 
    name: 'log_level' 
  })
  logLevel: ScormLogLevel;

  @Column({ type: 'text', name: 'log_message' })
  logMessage: string;

  @Column({ 
    type: 'jsonb', 
    nullable: true, 
    name: 'log_data' 
  })
  logData: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  // Relations
  @ManyToOne(() => ScormImport, (scormImport) => scormImport.logs, { 
    onDelete: 'CASCADE' 
  })
  @JoinColumn({ name: 'import_id' })
  scormImport: ScormImport;
}



