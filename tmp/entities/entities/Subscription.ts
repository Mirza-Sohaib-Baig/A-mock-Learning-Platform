import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { PendingSubscription } from "./PendingSubscription";
import { AccessLevel } from "./AccessLevel";
import { Organization } from "./Organization";

@Index("subscription_organization_id_name_key", ["name", "organizationId"], {
  unique: true,
})
@Index("subscription_pkey", ["subscriptionId"], { unique: true })
@Entity("subscription", { schema: "public" })
export class Subscription {
  @Column("uuid", {
    primary: true,
    name: "subscription_id",
    default: () => "gen_random_uuid()",
  })
  subscriptionId: string;

  @Column("uuid", { name: "organization_id", unique: true })
  organizationId: string;

  @Column("character varying", { name: "name", unique: true, length: 100 })
  name: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("integer", { name: "rank" })
  rank: number;

  @Column("numeric", { name: "price", nullable: true, precision: 10, scale: 2 })
  price: string | null;

  @Column("character", {
    name: "currency",
    nullable: true,
    length: 3,
    default: () => "'USD'",
  })
  currency: string | null;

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

  @OneToMany(
    () => PendingSubscription,
    (pendingSubscription) => pendingSubscription.subscription
  )
  pendingSubscriptions: PendingSubscription[];

  @ManyToOne(() => AccessLevel, (accessLevel) => accessLevel.subscriptions, {
    onDelete: "CASCADE",
  })
  @JoinColumn([
    { name: "access_level_id", referencedColumnName: "accessLevelId" },
  ])
  accessLevel: AccessLevel;

  @ManyToOne(() => Organization, (organization) => organization.subscriptions, {
    onDelete: "CASCADE",
  })
  @JoinColumn([
    { name: "organization_id", referencedColumnName: "organizationId" },
  ])
  organization: Organization;
}
