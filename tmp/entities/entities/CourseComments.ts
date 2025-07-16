import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { LmsUser } from "./LmsUser";
import { Course } from "./Course";

@Index("course_comments_pkey", ["commentId"], { unique: true })
@Index("idx_course_comments_course_id", ["courseId"], {})
@Index("idx_course_comments_user_id", ["userId"], {})
@Entity("course_comments", { schema: "public" })
export class CourseComments {
  @Column("uuid", {
    primary: true,
    name: "comment_id",
    default: () => "gen_random_uuid()",
  })
  commentId: string;

  @Column("uuid", { name: "course_id" })
  courseId: string;

  @Column("uuid", { name: "user_id" })
  userId: string;

  @Column("text", { name: "comment_text" })
  commentText: string;

  @Column("boolean", { name: "is_approved", nullable: true })
  isApproved: boolean | null;

  @Column("timestamp without time zone", {
    name: "approved_at",
    nullable: true,
  })
  approvedAt: Date | null;

  @Column("text", { name: "rejected_reason", nullable: true })
  rejectedReason: string | null;

  @Column("timestamp without time zone", {
    name: "created_at",
    nullable: true,
    default: () => "now()",
  })
  createdAt: Date | null;

  @Column("timestamp without time zone", {
    name: "updated_at",
    nullable: true,
    default: () => "now()",
  })
  updatedAt: Date | null;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.courseComments, {
    onDelete: "SET NULL",
  })
  @JoinColumn([{ name: "approved_by", referencedColumnName: "userId" }])
  approvedBy: LmsUser;

  @ManyToOne(() => Course, (course) => course.courseComments, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.courseComments2, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;
}
