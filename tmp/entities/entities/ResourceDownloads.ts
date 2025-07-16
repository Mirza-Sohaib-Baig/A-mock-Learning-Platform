import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { Resource } from "./Resource";

@Index("resource_downloads_pkey", ["downloadId"], { unique: true })
@Entity("resource_downloads", { schema: "public" })
export class ResourceDownloads {
  @Column("uuid", {
    primary: true,
    name: "download_id",
    default: () => "gen_random_uuid()",
  })
  downloadId: string;

  @Column("text", { name: "download_uri" })
  downloadUri: string;

  @ManyToOne(() => Resource, (resource) => resource.resourceDownloads, {
    onDelete: "CASCADE",
  })
  @JoinColumn([{ name: "resource_id", referencedColumnName: "resourceId" }])
  resource: Resource;
}
