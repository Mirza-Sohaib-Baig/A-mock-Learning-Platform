import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Course } from "./Course";
import { LmsUser } from "./LmsUser";

@Index("course_progress_user_id_course_id_key", ["courseId", "userId"], {
  unique: true,
})
@Index("course_progress_pkey", ["progressId"], { unique: true })
@Entity("course_progress", { schema: "public" })
export class CourseProgress {
  @Column("uuid", {
    primary: true,
    name: "progress_id",
    default: () => "gen_random_uuid()",
  })
  progressId: string;

  @Column("uuid", { name: "user_id", nullable: true, unique: true })
  userId: string | null;

  @Column("uuid", { name: "course_id", nullable: true, unique: true })
  courseId: string | null;

  @Column("jsonb", { name: "progress_details", nullable: true })
  progressDetails: object | null;

  @Column("timestamp without time zone", {
    name: "last_accessed",
    nullable: true,
  })
  lastAccessed: Date | null;

  @ManyToOne(() => Course, (course) => course.courseProgresses)
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.courseProgresses, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;

  @ManyToOne(() => Course, (course) => course.courseProgresses2)
  @JoinColumn([
    { name: "public_course_id", referencedColumnName: "publicCourseId" },
  ])
  publicCourse: Course;
}
