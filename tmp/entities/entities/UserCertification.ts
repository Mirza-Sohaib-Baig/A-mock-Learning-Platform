import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { CertificationInstance } from "./CertificationInstance";
import { Course } from "./Course";
import { LmsUser } from "./LmsUser";

@Index("user_certification_pkey", ["userCertificationId"], { unique: true })
@Entity("user_certification", { schema: "public" })
export class UserCertification {
  @Column("uuid", {
    primary: true,
    name: "user_certification_id",
    default: () => "gen_random_uuid()",
  })
  userCertificationId: string;

  @Column("text", { name: "pdf_url", nullable: true })
  pdfUrl: string | null;

  @ManyToOne(
    () => CertificationInstance,
    (certificationInstance) => certificationInstance.userCertifications
  )
  @JoinColumn([
    { name: "certification_instance_id", referencedColumnName: "instanceId" },
  ])
  certificationInstance: CertificationInstance;

  @ManyToOne(() => Course, (course) => course.userCertifications)
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.userCertifications, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;
}
