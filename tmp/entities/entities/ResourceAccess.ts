import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { AccessLevel } from "./AccessLevel";
import { Resource } from "./Resource";

@Index("idx_resource_access_access_level_id", ["accessLevelId"], {})
@Index("resource_access_pkey", ["resourceAccessId"], { unique: true })
@Index("idx_resource_access_resource_id", ["resourceId"], {})
@Entity("resource_access", { schema: "public" })
export class ResourceAccess {
  @Column("uuid", {
    primary: true,
    name: "resource_access_id",
    default: () => "gen_random_uuid()",
  })
  resourceAccessId: string;

  @Column("uuid", { name: "resource_id" })
  resourceId: string;

  @Column("uuid", { name: "access_level_id" })
  accessLevelId: string;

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

  @ManyToOne(() => AccessLevel, (accessLevel) => accessLevel.resourceAccesses, {
    onDelete: "CASCADE",
  })
  @JoinColumn([
    { name: "access_level_id", referencedColumnName: "accessLevelId" },
  ])
  accessLevel: AccessLevel;

  @ManyToOne(() => Resource, (resource) => resource.resourceAccesses, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "resource_id", referencedColumnName: "resourceId" }])
  resource: Resource;
}
