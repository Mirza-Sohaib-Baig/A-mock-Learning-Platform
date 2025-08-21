import { MigrationInterface, QueryRunner } from "typeorm";

export class AddManifestColumnOnly1755074159900 implements MigrationInterface {
    name = 'AddManifestColumnOnly1755074159900'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if the course table exists
        const courseTableExists = await queryRunner.hasTable('course');
        if (!courseTableExists) {
            console.log('Course table does not exist, skipping migration');
            return;
        }

        // Check if manifest column already exists
        const manifestColumnExists = await queryRunner.hasColumn('course', 'manifest');
        if (manifestColumnExists) {
            console.log('Manifest column already exists, skipping migration');
            return;
        }

        // Add the manifest column to the course table
        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD COLUMN "manifest" jsonb
        `);

        console.log('Successfully added manifest column to course table');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Check if the course table exists
        const courseTableExists = await queryRunner.hasTable('course');
        if (!courseTableExists) {
            console.log('Course table does not exist, skipping rollback');
            return;
        }

        // Check if manifest column exists before trying to drop it
        const manifestColumnExists = await queryRunner.hasColumn('course', 'manifest');
        if (!manifestColumnExists) {
            console.log('Manifest column does not exist, skipping rollback');
            return;
        }

        // Remove the manifest column from the course table
        await queryRunner.query(`
            ALTER TABLE "course" 
            DROP COLUMN "manifest"
        `);

        console.log('Successfully removed manifest column from course table');
    }
} 