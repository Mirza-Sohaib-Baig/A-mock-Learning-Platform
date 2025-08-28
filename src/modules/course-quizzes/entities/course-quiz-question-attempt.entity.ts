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
import { CourseQuizAttempt } from './course-quiz-attempt.entity';
import { QuestionLibrary } from '../../question-library/entities/question-library.entity';

@Entity('course_quiz_question_attempts')
@Index(['attemptId'])
@Index(['questionLibraryId'])
@Index(['isCorrect'])
export class CourseQuizQuestionAttempt {
  @PrimaryGeneratedColumn('uuid')
  questionAttemptId: string;

  @Column({ type: 'uuid' })
  attemptId: string;

  @Column({ type: 'uuid' })
  questionLibraryId: string;

  @Column({ type: 'int', default: 1 })
  order: number;

  @Column({ type: 'jsonb' })
  userAnswer: any; // User's response to the question

  @Column({ type: 'boolean', nullable: true })
  isCorrect: boolean;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 0 })
  pointsEarned: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, default: 1 })
  pointsPossible: number;

  @Column({ type: 'text', nullable: true })
  feedback: string;

  @Column({ type: 'int', nullable: true, comment: 'Time spent on this question in seconds' })
  timeSpent: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: any; // Additional question attempt metadata

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @ManyToOne(() => CourseQuizAttempt, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'attemptId' })
  attempt: CourseQuizAttempt;

  @ManyToOne(() => QuestionLibrary, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'questionLibraryId' })
  question: QuestionLibrary;
} 