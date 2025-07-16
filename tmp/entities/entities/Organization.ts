import { Column, Entity, Index, OneToMany } from "typeorm";
import { AccessLevel } from "./AccessLevel";
import { Course } from "./Course";
import { Resource } from "./Resource";
import { Subscription } from "./Subscription";
import { Topic } from "./Topic";
import { UserOrg } from "./UserOrg";

@Index("organization_name_key", ["name"], { unique: true })
@Index("organization_pkey", ["organizationId"], { unique: true })
@Entity("organization", { schema: "public" })
export class Organization {
  @Column("uuid", {
    primary: true,
    name: "organization_id",
    default: () => "gen_random_uuid()",
  })
  organizationId: string;

  @Column("character varying", { name: "name", unique: true, length: 255 })
  name: string;

  @Column("character varying", { name: "address", nullable: true, length: 255 })
  address: string | null;

  @Column("character varying", { name: "email", nullable: true, length: 255 })
  email: string | null;

  @Column("text", { name: "logo_url", nullable: true })
  logoUrl: string | null;

  @Column("jsonb", { name: "config", nullable: true })
  config: object | null;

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

  @OneToMany(() => AccessLevel, (accessLevel) => accessLevel.organization)
  accessLevels: AccessLevel[];

  @OneToMany(() => AccessLevel, (accessLevel) => accessLevel.organization_2)
  accessLevels2: AccessLevel[];

  @OneToMany(() => Course, (course) => course.organization)
  courses: Course[];

  @OneToMany(() => Resource, (resource) => resource.organization)
  resources: Resource[];

  @OneToMany(() => Subscription, (subscription) => subscription.organization)
  subscriptions: Subscription[];

  @OneToMany(() => Topic, (topic) => topic.organization)
  topics: Topic[];

  @OneToMany(() => UserOrg, (userOrg) => userOrg.organization)
  userOrgs: UserOrg[];
}
