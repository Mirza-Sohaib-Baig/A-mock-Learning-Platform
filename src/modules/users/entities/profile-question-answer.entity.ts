import {
  Column,
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { User } from './user.entity';
import { ProfileQuestion } from './profile-question.entity';

@Entity('profile_question_answers')
export class ProfileQuestionAnswer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ManyToOne(() => User, (user) => user.profileQuestionAnswers)
  @JoinColumn({ name: 'user_id' })
  user: User;

  @ManyToOne(() => ProfileQuestion, (question) => question.answers)
  @JoinColumn({ name: 'question_id' })
  question: ProfileQuestion;

  @Column({ type: 'text', name: 'answer_value' })
  answerValue: string; // Store the selected option or text answer

  @Column({ type: 'jsonb', nullable: true, name: 'answer_metadata' })
  answerMetadata: Record<string, any>; // For additional answer data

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
}
