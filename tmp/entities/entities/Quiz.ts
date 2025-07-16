import { Column, Entity, Index, OneToMany } from "typeorm";
import { QuizInstance } from "./QuizInstance";
import { Resource } from "./Resource";

@Index("quiz_pkey", ["quizId"], { unique: true })
@Index("quiz_title_key", ["title"], { unique: true })
@Entity("quiz", { schema: "public" })
export class Quiz {
  @Column("uuid", {
    primary: true,
    name: "quiz_id",
    default: () => "gen_random_uuid()",
  })
  quizId: string;

  @Column("character varying", { name: "title", unique: true, length: 255 })
  title: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("text", { name: "quiz_location", nullable: true })
  quizLocation: string | null;

  @OneToMany(() => QuizInstance, (quizInstance) => quizInstance.quiz)
  quizInstances: QuizInstance[];

  @OneToMany(() => Resource, (resource) => resource.quiz)
  resources: Resource[];
}
