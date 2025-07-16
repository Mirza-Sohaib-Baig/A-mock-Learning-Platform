import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { Course } from "./Course";
import { CertificationInstance } from "./CertificationInstance";

@Index("certification_pkey", ["certificationId"], { unique: true })
@Entity("certification", { schema: "public" })
export class Certification {
  @Column("uuid", {
    primary: true,
    name: "certification_id",
    default: () => "gen_random_uuid()",
  })
  certificationId: string;

  @Column("character varying", { name: "title", length: 255 })
  title: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("text", { name: "image_url", nullable: true })
  imageUrl: string | null;

  @Column("text", { name: "template_pdf_url", nullable: true })
  templatePdfUrl: string | null;

  @Column("character varying", { name: "type", nullable: true, length: 50 })
  type: string | null;

  @ManyToOne(() => Course, (course) => course.certifications)
  @JoinColumn([{ name: "course_id", referencedColumnName: "courseId" }])
  course: Course;

  @ManyToOne(() => Course, (course) => course.certifications2)
  @JoinColumn([
    { name: "public_course_id", referencedColumnName: "publicCourseId" },
  ])
  publicCourse: Course;

  @OneToMany(
    () => CertificationInstance,
    (certificationInstance) => certificationInstance.certification
  )
  certificationInstances: CertificationInstance[];
}
