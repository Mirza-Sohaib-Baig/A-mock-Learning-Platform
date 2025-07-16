import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from "typeorm";
import { LmsUser } from "./LmsUser";
import { FolderContent } from "./FolderContent";
import { UserFolder } from "./UserFolder";

@Index("folder_pkey", ["folderId"], { unique: true })
@Entity("folder", { schema: "public" })
export class Folder {
  @Column("uuid", {
    primary: true,
    name: "folder_id",
    default: () => "gen_random_uuid()",
  })
  folderId: string;

  @Column("character varying", { name: "name", length: 255 })
  name: string;

  @Column("text", { name: "description", nullable: true })
  description: string | null;

  @Column("boolean", {
    name: "is_favorites",
    nullable: true,
    default: () => "false",
  })
  isFavorites: boolean | null;

  @Column("boolean", {
    name: "is_admin_created",
    nullable: true,
    default: () => "false",
  })
  isAdminCreated: boolean | null;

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

  @ManyToOne(() => LmsUser, (lmsUser) => lmsUser.folders)
  @JoinColumn([{ name: "created_by", referencedColumnName: "userId" }])
  createdBy: LmsUser;

  @OneToMany(() => FolderContent, (folderContent) => folderContent.folder)
  folderContents: FolderContent[];

  @OneToMany(() => UserFolder, (userFolder) => userFolder.folder)
  userFolders: UserFolder[];
}
