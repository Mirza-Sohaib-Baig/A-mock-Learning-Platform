import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    ManyToOne,
    JoinColumn,
    Index,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

export enum ReportType {
    TABLE = 'table',
    CHART = 'chart',
    SUMMARY = 'summary',
}

export enum OutputFormat {
    PDF = 'pdf',
    EXCEL = 'excel',
    CSV = 'csv',
}

@Entity('reports')
@Index(['createdBy'])
@Index(['generatedAt'])
export class Report {
    @PrimaryGeneratedColumn('uuid')
    reportId: string;

    @Column({ type: 'varchar', length: 255 })
    title: string;

    @Column({ type: 'uuid' })
    createdBy: string;

    @CreateDateColumn()
    generatedAt: Date;

    @Column({ type: 'jsonb' })
    filterConfig: Record<string, any>;

    @Column({
        type: 'enum',
        enum: ReportType,
        default: ReportType.TABLE,
    })
    reportType: ReportType;

    @Column({
        type: 'enum',
        enum: OutputFormat,
        default: OutputFormat.CSV,
    })
    outputFormat: OutputFormat;

    // Relations
    @ManyToOne(() => User, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'createdBy', referencedColumnName: 'userId' })
    creator: User;
}

