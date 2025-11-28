import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Exam } from './exam.entity';
import { QuestionLibrary } from '../../question-library/entities/question-library.entity';

@Entity('exam_questions')
@Index(['examId'])
@Index(['questionLibraryId'])
export class ExamQuestion {
  @PrimaryGeneratedColumn('uuid')
  questionId: string;

  @Column({ type: 'uuid' })
  examId: string;

  @Column({ type: 'uuid' })
  questionLibraryId: string;

  @Column({ type: 'int', default: 1 })
  order: number;

  @Column({ type: 'int', default: 1 })
  points: number;

  // Relations
  @ManyToOne(() => Exam, (exam) => exam.questions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'examId' })
  exam: Exam;

  @ManyToOne(
    () => QuestionLibrary,
    (questionLibrary) => questionLibrary.examQuestions,
    { onDelete: 'CASCADE' },
  )
  @JoinColumn({ name: 'questionLibraryId' })
  questionLibrary: QuestionLibrary;
}
