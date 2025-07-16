import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("processed_stripe_events_pkey", ["id"], { unique: true })
@Index("processed_stripe_events_stripe_event_id_unique", ["stripeEventId"], {
  unique: true,
})
@Entity("processed_stripe_events", { schema: "public" })
export class ProcessedStripeEvents {
  @PrimaryGeneratedColumn({ type: "integer", name: "id" })
  id: number;

  @Column("text", { name: "stripe_event_id", unique: true })
  stripeEventId: string;

  @Column("text", { name: "event_type" })
  eventType: string;

  @Column("text", { name: "status", default: () => "'pending'" })
  status: string;

  @Column("text", { name: "error_message", nullable: true })
  errorMessage: string | null;

  @Column("timestamp with time zone", { name: "processed_at", nullable: true })
  processedAt: Date | null;

  @Column("timestamp with time zone", {
    name: "created_at",
    nullable: true,
    default: () => "now()",
  })
  createdAt: Date | null;
}
