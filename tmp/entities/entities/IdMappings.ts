import { Column, Entity, Index, PrimaryGeneratedColumn } from "typeorm";

@Index("idx_id_mappings_email", ["email"], {})
@Index("unique_external_id", ["externalId"], { unique: true })
@Index("idx_id_mappings_external_id", ["externalId"], {})
@Index("id_mappings_pkey", ["id"], { unique: true })
@Index("idx_id_mappings_internal_id", ["internalId"], {})
@Entity("id_mappings", { schema: "public" })
export class IdMappings {
  @PrimaryGeneratedColumn({ type: "integer", name: "id" })
  id: number;

  @Column("character varying", {
    name: "external_id",
    unique: true,
    length: 255,
  })
  externalId: string;

  @Column("uuid", { name: "internal_id" })
  internalId: string;

  @Column("character varying", { name: "email", length: 255 })
  email: string;

  @Column("timestamp without time zone", {
    name: "created_at",
    default: () => "now()",
  })
  createdAt: Date;

  @Column("timestamp without time zone", {
    name: "last_used",
    default: () => "now()",
  })
  lastUsed: Date;
}
