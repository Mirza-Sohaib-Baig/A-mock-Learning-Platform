import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToMany,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { Resource } from "./Resource";
import { Organization } from "./Organization";

@Index("topic_pkey", ["topicId"], { unique: true })
@Entity("topic", { schema: "public" })
export class Topic {
  @Column("uuid", {
    primary: true,
    name: "topic_id",
    default: () => "gen_random_uuid()",
  })
  topicId: string;

  @Column("character varying", { name: "name", length: 255 })
  name: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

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

  @ManyToMany(() => Resource, (resource) => resource.topics)
  resources: Resource[];

  @ManyToOne(() => Organization, (organization) => organization.topics, {
    onDelete: "CASCADE",
  })
  @JoinColumn([
    { name: "organization_id", referencedColumnName: "organizationId" },
  ])
  organization: Organization;

  @ManyToOne(() => Topic, (topic) => topic.topics, { onDelete: "CASCADE" })
  @JoinColumn([{ name: "parent_topic_id", referencedColumnName: "topicId" }])
  parentTopic: Topic;

  @OneToMany(() => Topic, (topic) => topic.parentTopic)
  topics: Topic[];
}
