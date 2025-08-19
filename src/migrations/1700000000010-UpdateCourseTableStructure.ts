import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateCourseTableStructure1700000000010 implements MigrationInterface {
    name = 'UpdateCourseTableStructure1700000000010'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if the course table exists before proceeding
        const courseTableExists = await queryRunner.hasTable('course');
        if (!courseTableExists) {
            console.log('Course table does not exist, skipping migration');
            return;
        }

        // Remove extra columns from the course table to match the current Course entity
        
        // Drop foreign key constraints first
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "FK_course_organization"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "FK_course_access_level"`);
        
        // Drop foreign key constraints that reference public_course_id before dropping the unique constraint
        await queryRunner.query(`ALTER TABLE "course_progress" DROP CONSTRAINT IF EXISTS "course_progress_public_course_id_course_public_course_id_fk"`);
        await queryRunner.query(`ALTER TABLE "certification" DROP CONSTRAINT IF EXISTS "certification_public_course_id_course_public_course_id_fk"`);
        
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_organization"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_access_level"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "idx_public_course_id"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_public_course_id"`);
        
        // Drop unique constraint for public_course_id (now safe to do)
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "course_public_course_id_key"`);
        
        // Remove columns that don't exist in the current Course entity
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN IF EXISTS "organization_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN IF EXISTS "access_level_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN IF EXISTS "public_course_id"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Check if the course table exists before proceeding
        const courseTableExists = await queryRunner.hasTable('course');
        if (!courseTableExists) {
            console.log('Course table does not exist, skipping rollback');
            return;
        }

        // Restore the removed columns and constraints (rollback)
        
        // Add back the removed columns
        await queryRunner.query(`ALTER TABLE "course" ADD COLUMN "public_course_id" character varying(50)`);
        await queryRunner.query(`ALTER TABLE "course" ADD COLUMN "access_level_id" uuid`);
        await queryRunner.query(`ALTER TABLE "course" ADD COLUMN "organization_id" uuid`);
        
        // Add unique constraint for public_course_id
        await queryRunner.query(`ALTER TABLE "course" ADD CONSTRAINT "course_public_course_id_key" UNIQUE ("public_course_id")`);
        
        // Recreate indexes
        await queryRunner.query(`CREATE INDEX "idx_public_course_id" ON "course" ("public_course_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_course_access_level" ON "course" ("access_level_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_course_organization" ON "course" ("organization_id")`);
        
        // Recreate foreign key constraints (only if referenced tables exist)
        const accessLevelTableExists = await queryRunner.hasTable('access_level');
        if (accessLevelTableExists) {
            await queryRunner.query(`
                ALTER TABLE "course" 
                ADD CONSTRAINT "FK_course_access_level" 
                FOREIGN KEY ("access_level_id") REFERENCES "access_level"("access_level_id") ON DELETE SET NULL ON UPDATE CASCADE
            `);
        }
        
        const organizationTableExists = await queryRunner.hasTable('organization');
        if (organizationTableExists) {
            await queryRunner.query(`
                ALTER TABLE "course" 
                ADD CONSTRAINT "FK_course_organization" 
                FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);
        }
        
        // Recreate foreign key constraints that reference public_course_id
        const courseProgressTableExists = await queryRunner.hasTable('course_progress');
        if (courseProgressTableExists) {
            await queryRunner.query(`
                ALTER TABLE "course_progress" 
                ADD CONSTRAINT "course_progress_public_course_id_course_public_course_id_fk" 
                FOREIGN KEY ("public_course_id") REFERENCES "course"("public_course_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);
        }
        
        const certificationTableExists = await queryRunner.hasTable('certification');
        if (certificationTableExists) {
            await queryRunner.query(`
                ALTER TABLE "certification" 
                ADD CONSTRAINT "certification_public_course_id_course_public_course_id_fk" 
                FOREIGN KEY ("public_course_id") REFERENCES "course"("public_course_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);
        }
    }
} 