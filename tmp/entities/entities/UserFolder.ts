import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Folder } from "./Folder";
import { LmsUser } from "./LmsUser";

@Index("user_folder_user_id_folder_id_key", ["folderId", "userId"], {
  unique: true,
})
@Index("user_folder_pkey", ["userFolderId"], { unique: true })
@Entity("user_folder", { schema: "public" })
export class UserFolder {
  @Column("uuid", {
    primary: true,
    name: "user_folder_id",
    default: () => "gen_random_uuid()",
  })
  userFolderId: string;

  @Column("uuid", { name: "user_id", nullable: true, unique: true })
  userId: string | null;

  @Column("uuid", { name: "folder_id", nullable: true, unique: true })
  folderId: string | null;

  @Column("timestamp without time zone", {
    name: "assigned_at",
    nullable: true,
    default: () => "now()",
  })
  assignedAt: Date | null;

  @ManyToOne(() => Folder, (folder) => folder.userFolders, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "folder_id", referencedColumnName: "folderId" }])
  folder: Folder;

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.userFolders, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "user_id", referencedColumnName: "userId" }])
  user: LmsUser;
}
