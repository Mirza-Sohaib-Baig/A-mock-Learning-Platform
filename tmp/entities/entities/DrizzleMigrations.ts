import { Column, Entity, Index } from "typeorm";

@Index("drizzle_migrations_pkey", ["id"], { unique: true })
@Entity("drizzle_migrations", { schema: "public" })
export class DrizzleMigrations {
  @Column("uuid", {
    primary: true,
    name: "id",
    default: () => "gen_random_uuid()",
  })
  id: string;

  @Column("text", { name: "hash" })
  hash: string;

  @Column("timestamp without time zone", {
    name: "applied_at",
    nullable: true,
    default: () => "now()",
  })
  appliedAt: Date | null;
}
