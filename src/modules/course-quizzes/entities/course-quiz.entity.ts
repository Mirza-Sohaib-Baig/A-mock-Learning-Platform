import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CourseQuizAttempt } from './course-quiz-attempt.entity';

export enum CourseQuizType {
  QUIZ = 'quiz',
  ASSIGNMENT = 'assignment',
  PRACTICE = 'practice',
}

export enum CourseQuizStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  ARCHIVED = 'archived',
}

@Entity('course_quizzes')
@Index(['courseId'])
@Index(['lessonSlug'])
@Index(['status'])
@Index(['quizType'])
export class CourseQuiz {
  @PrimaryGeneratedColumn('uuid')
  quizId: string;

  @Column({ type: 'uuid' })
  courseId: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    type: 'enum',
    enum: CourseQuizType,
    default: CourseQuizType.QUIZ,
  })
  quizType: CourseQuizType;

  @Column({
    type: 'enum',
    enum: CourseQuizStatus,
    default: CourseQuizStatus.DRAFT,
  })
  status: CourseQuizStatus;

  @Column({ type: 'varchar', length: 255 })
  lessonSlug: string; // Links to lesson in course manifest

  @Column({ type: 'varchar', length: 255 })
  moduleSlug: string; // Links to module in course manifest

  @Column({ type: 'int', default: 1 })
  order: number; // Order within the lesson

  @Column({ type: 'int', default: 30 })
  timeLimit: number; // Time limit in minutes

  @Column({ type: 'int', default: 1 })
  maxAttempts: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 70.0 })
  passingScore: number;

  @Column({ type: 'int', default: 0 })
  totalPoints: number;

  @Column({ type: 'jsonb', nullable: true })
  scormData: any; // SCORM-specific data (sco_id, completion_threshold, etc.)

  @Column({ type: 'jsonb', nullable: true })
  settings: any; // Additional quiz settings

  @Column({ type: 'uuid' })
  createdBy: string; // Instructor who created the quiz

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'courseId' })
  course: Course;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'createdBy' })
  creator: User;

  @OneToMany(() => CourseQuizAttempt, (attempt) => attempt.quiz)
  attempts: CourseQuizAttempt[];
} 