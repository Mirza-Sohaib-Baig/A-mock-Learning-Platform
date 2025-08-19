import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCoreTables1754301749655 implements MigrationInterface {
    name = 'CreateCoreTables1754301749655'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create access_level table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "access_level" (
                "access_level_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "description" text,
                "rank" integer NOT NULL,
                "organization_id" uuid,
                "monthly_price" numeric,
                "yearly_price" numeric,
                "monthly_stripe_link" text,
                "yearly_stripe_link" text,
                "test_monthly_stripe_link" text,
                "test_yearly_stripe_link" text,
                "monthly_price_id" text,
                "yearly_price_id" text,
                "test_monthly_price_id" text,
                "test_yearly_price_id" text,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_access_level_id" PRIMARY KEY ("access_level_id")
            )
        `);

        // Create assignment table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "assignment" (
                "assignment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying,
                "description" text,
                "due_date" timestamp without time zone,
                "course_id" uuid NOT NULL,
                "assignment_location" character varying,
                CONSTRAINT "PK_assignment_id" PRIMARY KEY ("assignment_id")
            )
        `);

        // Create assignment_instance table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "assignment_instance" (
                "instance_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "assignment_id" uuid,
                "user_id" uuid,
                "upload_url" text,
                "timestamp" timestamp without time zone,
                "score" integer,
                CONSTRAINT "PK_assignment_instance_id" PRIMARY KEY ("instance_id")
            )
        `);

        // Create certification table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "certification" (
                "certification_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying NOT NULL,
                "description" text,
                "image_url" text,
                "template_pdf_url" text,
                "type" character varying,
                "course_id" uuid,
                "public_course_id" character varying,
                CONSTRAINT "PK_certification_id" PRIMARY KEY ("certification_id")
            )
        `);

        // Create certification_instance table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "certification_instance" (
                "instance_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "certification_id" uuid,
                "user_id" uuid,
                "timestamp" timestamp without time zone,
                "questions" jsonb,
                "responses" jsonb,
                "score" integer,
                CONSTRAINT "PK_certification_instance_id" PRIMARY KEY ("instance_id")
            )
        `);

        // Create course table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "course" (
                "course_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "public_course_id" character varying NOT NULL,
                "instructor_id" uuid,
                "title" character varying,
                "description" text,
                "bucket_url" text,
                "delivery_mode" character varying,
                "github_repo_url" text,
                "organization_id" uuid,
                "access_level_id" uuid,
                "date_created" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                "image_url" text,
                "duration" integer DEFAULT 0,
                "level" character varying,
                "language" character varying,
                "manifest" jsonb,
                CONSTRAINT "PK_course_id" PRIMARY KEY ("course_id")
            )
        `);

        // Create course_comments table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "course_comments" (
                "comment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "comment_text" text NOT NULL,
                "is_approved" boolean,
                "approved_by" uuid,
                "approved_at" timestamp without time zone,
                "rejected_reason" text,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_course_comments_id" PRIMARY KEY ("comment_id")
            )
        `);

        // Create course_progress table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "course_progress" (
                "progress_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid,
                "course_id" uuid,
                "public_course_id" character varying,
                "progress_details" jsonb,
                "last_accessed" timestamp without time zone,
                CONSTRAINT "PK_course_progress_id" PRIMARY KEY ("progress_id")
            )
        `);

        // Create folder table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "folder" (
                "folder_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "description" text,
                "created_by" uuid,
                "is_favorites" boolean DEFAULT false,
                "is_admin_created" boolean DEFAULT false,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_folder_id" PRIMARY KEY ("folder_id")
            )
        `);

        // Create folder_content table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "folder_content" (
                "folder_content_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "folder_id" uuid,
                "entity_type" character varying NOT NULL,
                "entity_id" uuid NOT NULL,
                "added_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_folder_content_id" PRIMARY KEY ("folder_content_id")
            )
        `);

        // Create id_mappings table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "id_mappings" (
                "id" SERIAL NOT NULL,
                "external_id" character varying NOT NULL,
                "internal_id" uuid NOT NULL,
                "email" character varying NOT NULL,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "last_used" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_id_mappings_id" PRIMARY KEY ("id")
            )
        `);

        // Create organization table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "organization" (
                "organization_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "address" character varying,
                "email" character varying,
                "logo_url" text,
                "config" jsonb,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_organization_id" PRIMARY KEY ("organization_id")
            )
        `);

        // Create pending_subscription table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "pending_subscription" (
                "id" uuid NOT NULL,
                "email" character varying NOT NULL,
                "subscription_id" uuid NOT NULL,
                "stripe_sub_id" character varying NOT NULL,
                "stripe_sub_expiration_date" timestamp without time zone,
                "created_at" timestamp without time zone NOT NULL,
                "expires_at" timestamp without time zone NOT NULL,
                "claimed" boolean DEFAULT false,
                CONSTRAINT "PK_pending_subscription_id" PRIMARY KEY ("id")
            )
        `);

        // Create processed_stripe_events table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "processed_stripe_events" (
                "id" SERIAL NOT NULL,
                "stripe_event_id" text NOT NULL,
                "event_type" text NOT NULL,
                "status" text NOT NULL DEFAULT 'pending',
                "error_message" text,
                "processed_at" timestamp with time zone,
                "created_at" timestamp with time zone DEFAULT now(),
                CONSTRAINT "PK_processed_stripe_events_id" PRIMARY KEY ("id")
            )
        `);

        // Create quiz table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "quiz" (
                "quiz_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying NOT NULL,
                "description" text,
                "quiz_location" text,
                CONSTRAINT "PK_quiz_id" PRIMARY KEY ("quiz_id")
            )
        `);

        // Create quiz_instance table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "quiz_instance" (
                "instance_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "quiz_id" uuid,
                "user_id" uuid,
                "questions" jsonb,
                "responses" jsonb,
                "timestamp" timestamp without time zone,
                "score" integer,
                CONSTRAINT "PK_quiz_instance_id" PRIMARY KEY ("instance_id")
            )
        `);

        // Create resource table (the original one)
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "resource" (
                "resource_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying NOT NULL,
                "description" text,
                "resource_type" character varying,
                "resource_url" text,
                "course_reference_id" uuid,
                "featured_image_url" text,
                "length_of_video" time without time zone,
                "quiz_id" uuid,
                "access_level_id" uuid,
                "organization_id" uuid,
                "tags" text[],
                "author" character varying,
                "publisher" character varying,
                "keywords" text[],
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_resource_id" PRIMARY KEY ("resource_id")
            )
        `);

        // Create resource_access table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "resource_access" (
                "resource_access_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "resource_id" uuid NOT NULL,
                "access_level_id" uuid NOT NULL,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_resource_access_id" PRIMARY KEY ("resource_access_id")
            )
        `);

        // Create resource_downloads table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "resource_downloads" (
                "download_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "resource_id" uuid NOT NULL,
                "download_uri" text NOT NULL,
                CONSTRAINT "PK_resource_downloads_id" PRIMARY KEY ("download_id")
            )
        `);

        // Create resource_topic table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "resource_topic" (
                "resource_id" uuid NOT NULL,
                "topic_id" uuid NOT NULL,
                CONSTRAINT "PK_resource_topic" PRIMARY KEY ("resource_id", "topic_id")
            )
        `);

        // Create subscription table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "subscription" (
                "subscription_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "organization_id" uuid NOT NULL,
                "access_level_id" uuid NOT NULL,
                "name" character varying NOT NULL,
                "description" text,
                "rank" integer NOT NULL,
                "price" numeric,
                "currency" character varying DEFAULT 'USD',
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_subscription_id" PRIMARY KEY ("subscription_id")
            )
        `);

        // Create topic table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "topic" (
                "topic_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "name" character varying NOT NULL,
                "parent_topic_id" uuid,
                "description" text,
                "organization_id" uuid,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_topic_id" PRIMARY KEY ("topic_id")
            )
        `);

        // Create user_certification table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_certification" (
                "user_certification_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid,
                "course_id" uuid,
                "certification_instance_id" uuid,
                "pdf_url" text,
                CONSTRAINT "PK_user_certification_id" PRIMARY KEY ("user_certification_id")
            )
        `);

        // Create user_folder table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_folder" (
                "user_folder_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid,
                "folder_id" uuid,
                "assigned_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_user_folder_id" PRIMARY KEY ("user_folder_id")
            )
        `);

        // Create user_org table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_org" (
                "user_org_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid,
                "organization_id" uuid,
                "is_admin" boolean DEFAULT false,
                "role" character varying,
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_user_org_id" PRIMARY KEY ("user_org_id")
            )
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_access_level_organization" ON "access_level" ("organization_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_assignment_course" ON "assignment" ("course_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_assignment_instance_assignment" ON "assignment_instance" ("assignment_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_assignment_instance_user" ON "assignment_instance" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_certification_course" ON "certification" ("course_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_certification_instance_certification" ON "certification_instance" ("certification_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_certification_instance_user" ON "certification_instance" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_instructor" ON "course" ("instructor_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_organization" ON "course" ("organization_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_access_level" ON "course" ("access_level_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_comments_course" ON "course_comments" ("course_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_comments_user" ON "course_comments" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_progress_user" ON "course_progress" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_course_progress_course" ON "course_progress" ("course_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_folder_created_by" ON "folder" ("created_by")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_folder_content_folder" ON "folder_content" ("folder_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_id_mappings_external" ON "id_mappings" ("external_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_id_mappings_email" ON "id_mappings" ("email")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_quiz_instance_quiz" ON "quiz_instance" ("quiz_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_quiz_instance_user" ON "quiz_instance" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resource_course" ON "resource" ("course_reference_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resource_access_resource" ON "resource_access" ("resource_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resource_access_level" ON "resource_access" ("access_level_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resource_downloads_resource" ON "resource_downloads" ("resource_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resource_topic_resource" ON "resource_topic" ("resource_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_resource_topic_topic" ON "resource_topic" ("topic_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_subscription_organization" ON "subscription" ("organization_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_subscription_access_level" ON "subscription" ("access_level_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_topic_parent" ON "topic" ("parent_topic_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_topic_organization" ON "topic" ("organization_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_certification_user" ON "user_certification" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_certification_course" ON "user_certification" ("course_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_folder_user" ON "user_folder" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_folder_folder" ON "user_folder" ("folder_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_org_user" ON "user_org" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_org_organization" ON "user_org" ("organization_id")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_org_organization"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_org_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_folder_folder"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_folder_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_certification_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_certification_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_topic_organization"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_topic_parent"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_subscription_access_level"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_subscription_organization"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resource_topic_topic"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resource_topic_resource"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resource_downloads_resource"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resource_access_level"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resource_access_resource"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_resource_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_quiz_instance_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_quiz_instance_quiz"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_id_mappings_email"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_id_mappings_external"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_folder_content_folder"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_folder_created_by"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_comments_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_comments_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_access_level"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_organization"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_instructor"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_certification_instance_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_certification_instance_certification"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_certification_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_assignment_instance_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_assignment_instance_assignment"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_assignment_course"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_access_level_organization"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE IF EXISTS "user_org"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "user_folder"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "user_certification"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "topic"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "subscription"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "resource_topic"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "resource_downloads"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "resource_access"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "resource"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "quiz_instance"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "quiz"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "processed_stripe_events"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "pending_subscription"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "organization"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "id_mappings"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "folder_content"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "folder"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "course_progress"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "course_comments"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "course"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "certification_instance"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "certification"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "assignment_instance"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "assignment"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "access_level"`);
    }
}
