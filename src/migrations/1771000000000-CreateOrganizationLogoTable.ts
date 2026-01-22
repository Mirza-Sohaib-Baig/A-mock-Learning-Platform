import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOrganizationLogoTable1771000000000
  implements MigrationInterface
{
  name = 'CreateOrganizationLogoTable1771000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create organization_logo table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "organization_logo" (
        "logo_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "organization_id" uuid NOT NULL,
        "logo_type" character varying(50) NOT NULL,
        "file_name" character varying(255) NOT NULL,
        "file_key" character varying(500) NOT NULL,
        "file_url" text,
        "file_size" bigint NOT NULL,
        "mime_type" character varying(100) NOT NULL,
        "width" integer NOT NULL,
        "height" integer NOT NULL,
        "is_active" boolean DEFAULT true,
        "uploaded_at" timestamp without time zone,
        "created_at" timestamp without time zone DEFAULT now(),
        "updated_at" timestamp without time zone DEFAULT now(),
        CONSTRAINT "organization_logo_pkey" PRIMARY KEY ("logo_id"),
        CONSTRAINT "organization_logo_organization_id_logo_type_key" UNIQUE ("organization_id", "logo_type"),
        CONSTRAINT "organization_logo_organization_id_fkey" FOREIGN KEY ("organization_id") 
          REFERENCES "organization"("organization_id") ON DELETE CASCADE
      )
    `);

    // Add check constraint for logo_type
    await queryRunner.query(`
      ALTER TABLE "organization_logo" 
      ADD CONSTRAINT "organization_logo_logo_type_check" 
      CHECK ("logo_type" IN ('logo', 'logoWithName'))
    `);

    // Create index on organization_id for efficient queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "organization_logo_organization_id_idx" 
      ON "organization_logo" ("organization_id")
    `);

    // Create index on logo_type for filtering
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "organization_logo_logo_type_idx" 
      ON "organization_logo" ("logo_type")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS "organization_logo_logo_type_idx"
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "organization_logo_organization_id_idx"
    `);

    // Drop table
    await queryRunner.query(`
      DROP TABLE IF EXISTS "organization_logo"
    `);
  }
}
