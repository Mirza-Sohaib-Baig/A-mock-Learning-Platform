import { Column, Entity, PrimaryGeneratedColumn, OneToMany } from 'typeorm';
import { ProfileQuestionAnswer } from './profile-question-answer.entity';

export enum QuestionType {
  SINGLE_CHOICE = 'single_choice',
  MULTIPLE_CHOICE = 'multiple_choice',
  TEXT = 'text',
  NUMBER = 'number',
}

@Entity('profile_questions')
export class ProfileQuestion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', name: 'question_text' })
  questionText: string;

  @Column({ type: 'varchar', nullable: true, name: 'label' })
  label: string;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description: string;

  @Column({
    type: 'enum',
    enum: QuestionType,
    default: QuestionType.SINGLE_CHOICE,
    name: 'question_type',
  })
  questionType: QuestionType;

  @Column({ type: 'jsonb', nullable: true, name: 'options' })
  options: string[];

  @Column({ type: 'boolean', default: true, name: 'is_active' })
  isActive: boolean;

  @Column({ type: 'boolean', default: false, name: 'is_required' })
  isRequired: boolean;

  @Column({ type: 'int', default: 1, name: 'sort_order' })
  sortOrder: number;

  @Column({ type: 'int', default: 1, name: 'weight' })
  weight: number; // For calculating completion percentage

  @Column({ type: 'varchar', nullable: true, name: 'category' })
  category: string; // e.g., 'experience', 'education', 'preferences'

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    name: 'created_at',
  })
  createdAt: Date;

  @Column({
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
    onUpdate: 'CURRENT_TIMESTAMP',
    name: 'updated_at',
  })
  updatedAt: Date;

  // Relations
  @OneToMany(() => ProfileQuestionAnswer, (answer) => answer.question)
  answers: ProfileQuestionAnswer[];
}
