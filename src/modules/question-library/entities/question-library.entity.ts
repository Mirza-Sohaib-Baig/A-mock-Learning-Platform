import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
  OneToMany,
} from 'typeorm';
import { ExamQuestion } from '../../exams/entities/exam-question.entity';

export enum QuestionType {
  MULTIPLE_CHOICE = 'multiple_choice',
  TRUE_FALSE = 'true_false',
  ESSAY = 'essay',
  SHORT_ANSWER = 'short_answer',
  MATCHING = 'matching',
  FILL_IN_THE_BLANK = 'fill_in_the_blank',
  NUMERICAL = 'numerical',
}

export enum DifficultyLevel {
  EASY = 'easy',
  MEDIUM = 'medium',
  HARD = 'hard',
}

export enum QuestionCategory {
  GENERAL = 'general',
  SCIENCE = 'science',
  MATHEMATICS = 'mathematics',
  PROGRAMMING = 'programming',
  LITERATURE = 'literature',
  HISTORY = 'history',
  GEOGRAPHY = 'geography',
  PHYSICS = 'physics',
  CHEMISTRY = 'chemistry',
  BIOLOGY = 'biology',
  COMPUTER_SCIENCE = 'computer_science',
  BUSINESS = 'business',
  ECONOMICS = 'economics',
  PSYCHOLOGY = 'psychology',
  SOCIOLOGY = 'sociology',
  OTHER = 'other',
}

@Entity('question_library')
@Index(['questionType'])
@Index(['difficultyLevel'])
@Index(['category'])
export class QuestionLibrary {
  @PrimaryGeneratedColumn('uuid')
  questionId: string;

  @Column({ type: 'text' })
  questionText: string;

  @Column({
    type: 'enum',
    enum: QuestionType,
  })
  questionType: QuestionType;

  @Column({
    type: 'enum',
    enum: DifficultyLevel,
    default: DifficultyLevel.MEDIUM,
  })
  difficultyLevel: DifficultyLevel;

  @Column({
    type: 'enum',
    enum: QuestionCategory,
    default: QuestionCategory.GENERAL,
  })
  category: QuestionCategory;

  @Column({ type: 'int', default: 1 })
  points: number;

  @Column({ type: 'jsonb', nullable: true })
  options: any; // For multiple choice, true/false, matching questions

  @Column({ type: 'jsonb', nullable: true })
  correctAnswer: any; // Structured answer data

  @Column({ type: 'text', nullable: true })
  explanation: string;

  @Column({ type: 'boolean', default: false })
  isRequired: boolean;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'uuid', nullable: true })
  createdBy: string; // User ID who created the question

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  // Relations
  @OneToMany(() => ExamQuestion, (examQuestion) => examQuestion.questionLibrary)
  examQuestions: ExamQuestion[];
}
