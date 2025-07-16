import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Folder } from "./Folder";

@Index("unique_folder_entity", ["entityId", "entityType", "folderId"], {
  unique: true,
})
@Index("folder_content_pkey", ["folderContentId"], { unique: true })
@Entity("folder_content", { schema: "public" })
export class FolderContent {
  @Column("uuid", {
    primary: true,
    name: "folder_content_id",
    default: () => "gen_random_uuid()",
  })
  folderContentId: string;

  @Column("uuid", { name: "folder_id", nullable: true, unique: true })
  folderId: string | null;

  @Column("character varying", {
    name: "entity_type",
    unique: true,
    length: 50,
  })
  entityType: string;

  @Column("uuid", { name: "entity_id", unique: true })
  entityId: string;

  @Column("timestamp without time zone", {
    name: "added_at",
    nullable: true,
    default: () => "now()",
  })
  addedAt: Date | null;

  @ManyToOne(() => Folder, (folder) => folder.folderContents)
  @JoinColumn([{ name: "folder_id", referencedColumnName: "folderId" }])
  folder: Folder;
}
