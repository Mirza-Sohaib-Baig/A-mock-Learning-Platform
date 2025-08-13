import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateResourcesAndCategoriesTables1754301749661 implements MigrationInterface {
    name = 'CreateResourcesAndCategoriesTables1754301749661'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create categories table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "categories" (
                "category_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "description" character varying,
                "type" character varying NOT NULL DEFAULT 'general',
                "color" character varying,
                "icon" character varying,
                "sort_order" integer NOT NULL DEFAULT 0,
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                "updated_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT "PK_categories_id" PRIMARY KEY ("category_id")
            )
        `);

        // Create resources table (the new one)
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "resources" (
                "resource_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying NOT NULL,
                "category_id" uuid NOT NULL,
                "format" character varying NOT NULL DEFAULT 'other',
                "course_id" uuid,
                "uploaded_by_id" uuid NOT NULL,
                "content" text,
                "is_active" boolean NOT NULL DEFAULT true,
                "download_count" integer NOT NULL DEFAULT 0,
                "view_count" integer NOT NULL DEFAULT 0,
                "created_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                "updated_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT "PK_resources_id" PRIMARY KEY ("resource_id")
            )
        `);

        // Create attachments table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "attachments" (
                "attachment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "original_name" character varying NOT NULL,
                "file_name" character varying NOT NULL,
                "file_path" character varying NOT NULL,
                "mime_type" character varying NOT NULL,
                "file_size" bigint NOT NULL,
                "type" character varying NOT NULL DEFAULT 'other',
                "attachable_type" character varying NOT NULL,
                "attachable_id" uuid NOT NULL,
                "field" character varying,
                "uploaded_by_id" uuid NOT NULL,
                "download_count" integer NOT NULL DEFAULT 0,
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                "updated_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT "PK_attachments_id" PRIMARY KEY ("attachment_id")
            )
        `);

        // Create user_resource_interactions table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_resource_interactions" (
                "interaction_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "resource_id" uuid NOT NULL,
                "interaction_type" character varying NOT NULL,
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_user_resource_interactions_id" PRIMARY KEY ("interaction_id")
            )
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_categories_type" ON "categories" ("type")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_categories_active" ON "categories" ("is_active")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_categories_sort" ON "categories" ("sort_order")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resources_category" ON "resources" ("category_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resources_course" ON "resources" ("course_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resources_uploaded_by" ON "resources" ("uploaded_by_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resources_format" ON "resources" ("format")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resources_active" ON "resources" ("is_active")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_attachments_attachable" ON "attachments" ("attachable_type", "attachable_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_attachments_uploaded_by" ON "attachments" ("uploaded_by_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_attachments_type" ON "attachments" ("type")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_attachments_active" ON "attachments" ("is_active")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_resource_interactions_user" ON "user_resource_interactions" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_resource_interactions_resource" ON "user_resource_interactions" ("resource_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_resource_interactions_type" ON "user_resource_interactions" ("interaction_type")`);

        // Foreign key constraints will be added in a separate migration after all tables are created
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Foreign key constraints will be dropped in a separate migration

        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_resource_interactions_type"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_resource_interactions_resource"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_resource_interactions_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_attachments_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_attachments_type"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_attachments_uploaded_by"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_attachments_attachable"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resources_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resources_format"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resources_uploaded_by"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resources_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resources_category"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_categories_sort"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_categories_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_categories_type"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE IF EXISTS "user_resource_interactions"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "attachments"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "resources"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "categories"`);
    }
}
