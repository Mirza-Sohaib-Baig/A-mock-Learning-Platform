import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';

@Entity('course')
export class Course {
  @PrimaryColumn({
    type: 'uuid',
    name: 'course_id',
    default: () => 'gen_random_uuid()',
  })
  courseId: string;

  @Column({
    type: 'varchar',
    length: 50,
    unique: true,
    name: 'public_course_id',
  })
  publicCourseId: string;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'title',
  })
  title: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'description',
  })
  description: string;

  @Column({
    type: 'uuid',
    nullable: true,
    name: 'instructor_id',
  })
  instructorId: string;

  @Column({
    type: 'uuid',
    nullable: true,
    name: 'organization_id',
  })
  organizationId: string;

  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    nullable: true,
    name: 'price',
  })
  price: number;

  @Column({
    type: 'integer',
    nullable: true,
    name: 'duration',
  })
  duration: number;

  @Column({
    type: 'varchar',
    length: 50,
    nullable: true,
    name: 'difficulty',
  })
  difficulty: string;

  @Column({
    type: 'text',
    array: true,
    nullable: true,
    default: [],
    name: 'tags',
  })
  tags: string[];

  @CreateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    name: 'date_created',
  })
  dateCreated: Date;

  @UpdateDateColumn({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    name: 'updated_at',
  })
  updatedAt: Date;

  // Relationships
  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'instructor_id', referencedColumnName: 'userId' })
  instructor: User;
}