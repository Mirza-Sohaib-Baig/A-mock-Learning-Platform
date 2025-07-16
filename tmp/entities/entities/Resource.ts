import {
  Column,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { AccessLevel } from "./AccessLevel";
import { Course } from "./Course";
import { Organization } from "./Organization";
import { Quiz } from "./Quiz";
import { ResourceAccess } from "./ResourceAccess";
import { ResourceDownloads } from "./ResourceDownloads";
import { Topic } from "./Topic";

@Index("idx_resource_keywords", ["keywords"], {})
@Index("resource_title_organization_id_key", ["organizationId", "title"], {
  unique: true,
})
@Index("resource_pkey", ["resourceId"], { unique: true })
@Index("idx_resource_resource_type", ["resourceType"], {})
@Index("idx_resource_tags", ["tags"], {})
@Entity("resource", { schema: "public" })
export class Resource {
  @Column("uuid", {
    primary: true,
    name: "resource_id",
    default: () => "gen_random_uuid()",
  })
  resourceId: string;

  @Column("character varying", { name: "title", unique: true, length: 255 })
  title: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("character varying", {
    name: "resource_type",
    nullable: true,
    length: 50,
  })
  resourceType: string | null;

  @Column("text", { name: "resource_url", nullable: true })
  resourceUrl: string | null;

  @Column("text", { name: "featured_image_url", nullable: true })
  featuredImageUrl: string | null;

  @Column("time without time zone", { name: "length_of_video", nullable: true })
  lengthOfVideo: string | null;

  @Column("uuid", { name: "organization_id", nullable: true, unique: true })
  organizationId: string | null;

  @Column("text", { name: "tags", nullable: true, array: true })
  tags: string[] | null;

  @Column("character varying", { name: "author", nullable: true, length: 100 })
  author: string | null;

  @Column("character varying", {
    name: "publisher",
    nullable: true,
    length: 100,
  })
  publisher: string | null;

  @Column("text", { name: "keywords", nullable: true, array: true })
  keywords: string[] | null;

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

  @ManyToOne(() => AccessLevel, (accessLevel) => accessLevel.resources)
  @JoinColumn([
    { name: "access_level_id", referencedColumnName: "accessLevelId" },
  ])
  accessLevel: AccessLevel;

  @ManyToOne(() => Course, (course) => course.resources)
  @JoinColumn([
    { name: "course_reference_id", referencedColumnName: "courseId" },
  ])
  courseReference: Course;

  @ManyToOne(() => Organization, (organization) => organization.resources)
  @JoinColumn([
    { name: "organization_id", referencedColumnName: "organizationId" },
  ])
  organization: Organization;

  @ManyToOne(() => Quiz, (quiz) => quiz.resources)
  @JoinColumn([{ name: "quiz_id", referencedColumnName: "quizId" }])
  quiz: Quiz;

  @OneToMany(() => ResourceAccess, (resourceAccess) => resourceAccess.resource)
  resourceAccesses: ResourceAccess[];

  @OneToMany(
    () => ResourceDownloads,
    (resourceDownloads) => resourceDownloads.resource
  )
  resourceDownloads: ResourceDownloads[];

  @ManyToMany(() => Topic, (topic) => topic.resources)
  @JoinTable({
    name: "resource_topic",
    joinColumns: [{ name: "resource_id", referencedColumnName: "resourceId" }],
    inverseJoinColumns: [{ name: "topic_id", referencedColumnName: "topicId" }],
    schema: "public",
  })
  topics: Topic[];
}
