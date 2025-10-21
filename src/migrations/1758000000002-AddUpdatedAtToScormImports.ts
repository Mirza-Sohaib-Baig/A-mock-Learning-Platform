import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUpdatedAtToScormImports1758000000002 implements MigrationInterface {
    name = 'AddUpdatedAtToScormImports1758000000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add updated_at column to scorm_imports table
        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            ADD COLUMN IF NOT EXISTS "updated_at" timestamp without time zone DEFAULT now()
        `);

        // Add updated_at column to scorm_import_logs table
        await queryRunner.query(`
            ALTER TABLE "scorm_import_logs" 
            ADD COLUMN IF NOT EXISTS "updated_at" timestamp without time zone DEFAULT now()
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove updated_at column from scorm_import_logs table
        await queryRunner.query(`
            ALTER TABLE "scorm_import_logs" 
            DROP COLUMN IF EXISTS "updated_at"
        `);

        // Remove updated_at column from scorm_imports table
        await queryRunner.query(`
            ALTER TABLE "scorm_imports" 
            DROP COLUMN IF EXISTS "updated_at"
        `);
    }
}



