import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Assignment } from "./Assignment";
import { LmsUser } from "./LmsUser";

@Index("assignment_instance_pkey", ["instanceId"], { unique: true })
@Entity("assignment_instance", { schema: "public" })
export class AssignmentInstance {
  @Column("uuid", {
    primary: true,
    name: "instance_id",
    default: () => "gen_random_uuid()",
  })
  instanceId: string;

  @Column("text", { name: "upload_url", nullable: true })
  uploadUrl: string | null;

  @Column("timestamp without time zone", { name: "timestamp", nullable: true })
  timestamp: Date | null;

  @Column("integer", { name: "score", nullable: true })
  score: number | null;

  @ManyToOne(() => Assignment, (assignment) => assignment.assignmentInstances)
  @JoinColumn([{ name: "assignment_id", referencedColumnName: "assignmentId" }])
  assignment: Assignment;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.assignmentInstances, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;
}
