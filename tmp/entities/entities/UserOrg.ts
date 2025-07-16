import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Organization } from "./Organization";
import { LmsUser } from "./LmsUser";

@Index("user_org_user_id_organization_id_key", ["organizationId", "userId"], {
  unique: true,
})
@Index("user_org_pkey", ["userOrgId"], { unique: true })
@Entity("user_org", { schema: "public" })
export class UserOrg {
  @Column("uuid", {
    primary: true,
    name: "user_org_id",
    default: () => "gen_random_uuid()",
  })
  userOrgId: string;

  @Column("uuid", { name: "user_id", nullable: true, unique: true })
  userId: string | null;

  @Column("uuid", { name: "organization_id", nullable: true, unique: true })
  organizationId: string | null;

  @Column("boolean", {
    name: "is_admin",
    nullable: true,
    default: () => "false",
  })
  isAdmin: boolean | null;

  @Column("character varying", { name: "role", nullable: true, length: 50 })
  role: string | null;

  @Column("timestamp without time zone", {
    name: "updated_at",
    nullable: true,
    default: () => "now()",
  })
  updatedAt: Date | null;

  @ManyToOne(() => Organization, (organization) => organization.userOrgs, {
    onDelete: "CASCADE",
  })
  @JoinColumn([
    { name: "organization_id", referencedColumnName: "organizationId" },
  ])
  organization: Organization;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.userOrgs, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;
}
