import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateScormImportTables1758000000001 implements MigrationInterface {
    name = 'CreateScormImportTables1758000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add enum types first
        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE scorm_import_status AS ENUM (
                    'pending',
                    'validating',
                    'extracting',
                    'processing',
                    'completed',
                    'failed',
                    'cancelled'
                );
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE scorm_log_level AS ENUM (
                    'debug',
                    'info',
                    'warn',
                    'error'
                );
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Create scorm_imports table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "scorm_imports" (
                "import_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid,
                "original_filename" character varying(255) NOT NULL,
                "file_size" bigint NOT NULL,
                "scorm_version" character varying(20),
                "import_status" scorm_import_status NOT NULL DEFAULT 'pending',
                "import_settings" jsonb,
                "validation_errors" jsonb,
                "import_preview" jsonb,
                "imported_by" uuid NOT NULL,
                "imported_at" timestamp without time zone DEFAULT now(),
                "completed_at" timestamp without time zone,
                "error_message" text,
                "bucket_url" text,
                "attachment_id" uuid,
                CONSTRAINT "PK_scorm_imports_id" PRIMARY KEY ("import_id")
            )
        `);

        // Create scorm_import_logs table for detailed logging
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "scorm_import_logs" (
                "log_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "import_id" uuid NOT NULL,
                "log_level" scorm_log_level NOT NULL,
                "log_message" text NOT NULL,
                "log_data" jsonb,
                "created_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_scorm_import_logs_id" PRIMARY KEY ("log_id")
            )
        `);

        // Create indexes for scorm_imports table
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_scorm_imports_course_id" ON "scorm_imports" ("course_id")
        `);
        
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_scorm_imports_imported_by" ON "scorm_imports" ("imported_by")
        `);
        
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_scorm_imports_status" ON "scorm_imports" ("import_status")
        `);
        
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_scorm_imports_imported_at" ON "scorm_imports" ("imported_at")
        `);

        // Create indexes for scorm_import_logs table
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_scorm_import_logs_import_id" ON "scorm_import_logs" ("import_id")
        `);
        
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "idx_scorm_import_logs_level" ON "scorm_import_logs" ("log_level")
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            ADD CONSTRAINT "FK_scorm_imports_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE SET NULL
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            ADD CONSTRAINT "FK_scorm_imports_imported_by" 
            FOREIGN KEY ("imported_by") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            ADD CONSTRAINT "FK_scorm_imports_attachment_id" 
            FOREIGN KEY ("attachment_id") REFERENCES "attachments"("attachment_id") ON DELETE SET NULL
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_import_logs" 
            ADD CONSTRAINT "FK_scorm_import_logs_import_id" 
            FOREIGN KEY ("import_id") REFERENCES "scorm_imports"("import_id") ON DELETE CASCADE
        `);

        // Tables are already created with enum types, no need to alter columns
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "scorm_import_logs" 
            DROP CONSTRAINT IF EXISTS "FK_scorm_import_logs_import_id"
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            DROP CONSTRAINT IF EXISTS "FK_scorm_imports_attachment_id"
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            DROP CONSTRAINT IF EXISTS "FK_scorm_imports_imported_by"
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            DROP CONSTRAINT IF EXISTS "FK_scorm_imports_course_id"
        `);

        // Drop indexes
        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_scorm_import_logs_level"
        `);

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_scorm_import_logs_import_id"
        `);

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_scorm_imports_imported_at"
        `);

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_scorm_imports_status"
        `);

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_scorm_imports_imported_by"
        `);

        await queryRunner.query(`
            DROP INDEX IF EXISTS "idx_scorm_imports_course_id"
        `);

        // Drop tables
        await queryRunner.query(`
            DROP TABLE IF EXISTS "scorm_import_logs"
        `);

        await queryRunner.query(`
            DROP TABLE IF EXISTS "scorm_imports"
        `);

        // Drop enum types
        await queryRunner.query(`
            DROP TYPE IF EXISTS scorm_log_level
        `);

        await queryRunner.query(`
            DROP TYPE IF EXISTS scorm_import_status
        `);
    }
}
