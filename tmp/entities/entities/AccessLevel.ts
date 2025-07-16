import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { Organization } from "./Organization";
import { Course } from "./Course";
import { Resource } from "./Resource";
import { ResourceAccess } from "./ResourceAccess";
import { Subscription } from "./Subscription";

@Index("access_level_pkey", ["accessLevelId"], { unique: true })
@Index("access_level_name_organization_id_key", ["name", "organizationId"], {
  unique: true,
})
@Index("access_level_organization_id_rank_key", ["organizationId", "rank"], {
  unique: true,
})
@Entity("access_level", { schema: "public" })
export class AccessLevel {
  @Column("uuid", {
    primary: true,
    name: "access_level_id",
    default: () => "gen_random_uuid()",
  })
  accessLevelId: string;

  @Column("character varying", { name: "name", unique: true, length: 100 })
  name: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("integer", { name: "rank", unique: true })
  rank: number;

  @Column("uuid", { name: "organization_id", nullable: true })
  organizationId: string | null;

  @Column("numeric", {
    name: "monthly_price",
    nullable: true,
    precision: 10,
    scale: 2,
  })
  monthlyPrice: string | null;

  @Column("numeric", {
    name: "yearly_price",
    nullable: true,
    precision: 10,
    scale: 2,
  })
  yearlyPrice: string | null;

  @Column("text", { name: "monthly_stripe_link", nullable: true })
  monthlyStripeLink: string | null;

  @Column("text", { name: "yearly_stripe_link", nullable: true })
  yearlyStripeLink: string | null;

  @Column("text", { name: "test_monthly_stripe_link", nullable: true })
  testMonthlyStripeLink: string | null;

  @Column("text", { name: "test_yearly_stripe_link", nullable: true })
  testYearlyStripeLink: string | null;

  @Column("text", { name: "monthly_price_id", nullable: true })
  monthlyPriceId: string | null;

  @Column("text", { name: "yearly_price_id", nullable: true })
  yearlyPriceId: string | null;

  @Column("text", { name: "test_monthly_price_id", nullable: true })
  testMonthlyPriceId: string | null;

  @Column("text", { name: "test_yearly_price_id", nullable: true })
  testYearlyPriceId: string | null;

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

  @ManyToOne(() => Organization, (organization) => organization.accessLevels, {
    onDelete: "CASCADE",
  })
  @JoinColumn([
    { name: "organization_id", referencedColumnName: "organizationId" },
  ])
  organization: Organization;

  @ManyToOne(() => Organization, (organization) => organization.accessLevels2)
  @JoinColumn([
    { name: "organization_id", referencedColumnName: "organizationId" },
  ])
  organization_2: Organization;

  @OneToMany(() => Course, (course) => course.accessLevel)
  courses: Course[];

  @OneToMany(() => Resource, (resource) => resource.accessLevel)
  resources: Resource[];

  @OneToMany(
    () => ResourceAccess,
    (resourceAccess) => resourceAccess.accessLevel
  )
  resourceAccesses: ResourceAccess[];

  @OneToMany(() => Subscription, (subscription) => subscription.accessLevel)
  subscriptions: Subscription[];
}
