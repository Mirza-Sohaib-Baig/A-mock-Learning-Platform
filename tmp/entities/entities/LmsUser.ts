import { Column, Entity, Index, OneToMany } from "typeorm";
import { AssignmentInstance } from "./AssignmentInstance";
import { CertificationInstance } from "./CertificationInstance";
import { Course } from "./Course";
import { CourseComments } from "./CourseComments";
import { CourseProgress } from "./CourseProgress";
import { Folder } from "./Folder";
import { QuizInstance } from "./QuizInstance";
import { UserCertification } from "./UserCertification";
import { UserFolder } from "./UserFolder";
import { UserOrg } from "./UserOrg";

@Index("lms_user_auth0_user_id_key", ["auth0UserId"], { unique: true })
@Index("lms_user_email_key", ["email"], { unique: true })
@Index("lms_user_pkey", ["userId"], { unique: true })
@Index("lms_user_username_key", ["username"], { unique: true })
@Entity("lms_user", { schema: "public" })
export class LmsUser {
  @Column("uuid", {
    primary: true,
    name: "user_id",
    default: () => "gen_random_uuid()",
  })
  userId: string;

  @Column("character varying", {
    name: "first_name",
    nullable: true,
    length: 100,
  })
  firstName: string | null;

  @Column("character varying", {
    name: "last_name",
    nullable: true,
    length: 100,
  })
  lastName: string | null;

  @Column("text", { name: "image_url", nullable: true })
  imageUrl: string | null;

  @Column("character varying", { name: "username", unique: true, length: 50 })
  username: string;

  @Column("character varying", {
    name: "password",
    nullable: true,
    length: 100,
  })
  password: string | null;

  @Column("character varying", { name: "email", unique: true, length: 100 })
  email: string;

  @Column("jsonb", { name: "custom_fields", default: {} })
  customFields: object;

  @Column("jsonb", { name: "config", default: {} })
  config: object;

  @Column("character varying", {
    name: "auth0_user_id",
    nullable: true,
    unique: true,
    length: 255,
  })
  auth0UserId: string | null;

  @Column("text", {
    name: "subscription_ids",
    nullable: true,
    array: true,
    default: () => "'{}'[]",
  })
  subscriptionIds: string[] | null;

  @Column("text", { name: "stripe_sub_id", nullable: true })
  stripeSubId: string | null;

  @Column("timestamp without time zone", {
    name: "stripe_sub_expiration_date",
    nullable: true,
  })
  stripeSubExpirationDate: Date | null;

  @Column("text", { name: "stripe_customer_id", nullable: true })
  stripeCustomerId: string | null;

  @Column("text", {
    name: "subscription_product_names",
    array: true,
    default: () => "'{}'[]",
  })
  subscriptionProductNames: string[];

  @Column("bigint", {
    name: "subscription_last_webhook_timestamp",
    nullable: true,
  })
  subscriptionLastWebhookTimestamp: string | null;

  @Column("timestamp without time zone", {
    name: "date_created",
    default: () => "now()",
  })
  dateCreated: Date;

  @Column("timestamp without time zone", {
    name: "last_active",
    nullable: true,
  })
  lastActive: Date | null;

  @OneToMany(
    () => AssignmentInstance,
    (assignmentInstance) => assignmentInstance.user
  )
  assignmentInstances: AssignmentInstance[];

  @OneToMany(
    () => CertificationInstance,
    (certificationInstance) => certificationInstance.user
  )
  certificationInstances: CertificationInstance[];

  @OneToMany(() => Course, (course) => course.instructor)
  courses: Course[];

  @OneToMany(
    () => CourseComments,
    (courseComments) => courseComments.approvedBy
  )
  courseComments: CourseComments[];

  @OneToMany(() => CourseComments, (courseComments) => courseComments.user)
  courseComments2: CourseComments[];

  @OneToMany(() => CourseProgress, (courseProgress) => courseProgress.user)
  courseProgresses: CourseProgress[];

  @OneToMany(() => Folder, (folder) => folder.createdBy)
  folders: Folder[];

  @OneToMany(() => QuizInstance, (quizInstance) => quizInstance.user)
  quizInstances: QuizInstance[];

  @OneToMany(
    () => UserCertification,
    (userCertification) => userCertification.user
  )
  userCertifications: UserCertification[];

  @OneToMany(() => UserFolder, (userFolder) => userFolder.user)
  userFolders: UserFolder[];

  @OneToMany(() => UserOrg, (userOrg) => userOrg.user)
  userOrgs: UserOrg[];
}
