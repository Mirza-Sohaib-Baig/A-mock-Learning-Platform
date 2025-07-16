import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Subscription } from "./Subscription";

@Index("idx_pending_subscription_email", ["email"], {})
@Index("idx_pending_subscription_expires_at", ["expiresAt"], {})
@Index("pending_subscription_pkey", ["id"], { unique: true })
@Entity("pending_subscription", { schema: "public" })
export class PendingSubscription {
  @Column("uuid", { primary: true, name: "id" })
  id: string;

  @Column("character varying", { name: "email", length: 100 })
  email: string;

  @Column("character varying", { name: "stripe_sub_id", length: 255 })
  stripeSubId: string;

  @Column("timestamp without time zone", {
    name: "stripe_sub_expiration_date",
    nullable: true,
  })
  stripeSubExpirationDate: Date | null;

  @Column("timestamp without time zone", { name: "created_at" })
  createdAt: Date;

  @Column("timestamp without time zone", { name: "expires_at" })
  expiresAt: Date;

  @Column("boolean", {
    name: "claimed",
    nullable: true,
    default: () => "false",
  })
  claimed: boolean | null;

  @ManyToOne(
    () => Subscription,
    (subscription) => subscription.pendingSubscriptions
  )
  @JoinColumn([
    { name: "subscription_id", referencedColumnName: "subscriptionId" },
  ])
  subscription: Subscription;
}
