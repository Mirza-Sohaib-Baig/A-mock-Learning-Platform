import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { Course } from "./Course";
import { AssignmentInstance } from "./AssignmentInstance";

@Index("assignment_pkey", ["assignmentId"], { unique: true })
@Entity("assignment", { schema: "public" })
export class Assignment {
  @Column("uuid", {
    primary: true,
    name: "assignment_id",
    default: () => "gen_random_uuid()",
  })
  assignmentId: string;

  @Column("character varying", { name: "title", nullable: true, length: 255 })
  title: string | null;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("timestamp without time zone", { name: "due_date", nullable: true })
  dueDate: Date | null;

  @Column("character varying", {
    name: "assignment_location",
    nullable: true,
    length: 255,
  })
  assignmentLocation: string | null;

  @ManyToOne(() => Course, (course) => course.assignments)
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;

  @OneToMany(
    () => AssignmentInstance,
    (assignmentInstance) => assignmentInstance.assignment
  )
  assignmentInstances: AssignmentInstance[];
}
