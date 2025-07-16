import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Quiz } from "./Quiz";
import { LmsUser } from "./LmsUser";

@Index("quiz_instance_pkey", ["instanceId"], { unique: true })
@Entity("quiz_instance", { schema: "public" })
export class QuizInstance {
  @Column("uuid", {
    primary: true,
    name: "instance_id",
    default: () => "gen_random_uuid()",
  })
  instanceId: string;

  @Column("jsonb", { name: "questions", nullable: true })
  questions: object | null;

  @Column("jsonb", { name: "responses", nullable: true })
  responses: object | null;

  @Column("timestamp without time zone", { name: "timestamp", nullable: true })
  timestamp: Date | null;

  @Column("integer", { name: "score", nullable: true })
  score: number | null;

  @ManyToOne(() => Quiz, (quiz) => quiz.quizInstances)
  @JoinColumn([{ name: "quiz_id", referencedColumnName: "quizId" }])
  quiz: Quiz;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.quizInstances, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;
}
