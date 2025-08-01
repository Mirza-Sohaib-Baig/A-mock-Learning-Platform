import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum CategoryType {
  RESOURCE = 'resource',
  EXAM = 'exam',
  COURSE = 'course',
  GENERAL = 'general',
}

@Entity('categories')
@Index(['name'])
@Index(['type'])
@Index(['isActive'])
export class Category {
  @PrimaryGeneratedColumn('uuid', { name: 'category_id' })
  categoryId: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: CategoryType,
    default: CategoryType.GENERAL,
  })
  type: CategoryType;

  @Column({ type: 'varchar', length: 50, nullable: true })
  color: string; // For UI display (hex color)

  @Column({ type: 'varchar', length: 100, nullable: true })
  icon: string; // Icon name for UI display

  @Column({ type: 'int', default: 0, name: 'sort_order' })
  sortOrder: number; // For ordering in dropdowns

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
} 