import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrganizationIdToExams1766500000001
  implements MigrationInterface
{
  name = 'AddOrganizationIdToExams1766500000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if the exams table exists
    const examsTableExists = await queryRunner.hasTable('exams');
    if (!examsTableExists) {
      console.log('Exams table does not exist, skipping migration');
      return;
    }

    // Check if organization_id column already exists
    const organizationIdColumnExists = await queryRunner.hasColumn(
      'exams',
      'organization_id',
    );
    if (organizationIdColumnExists) {
      console.log(
        'Organization ID column already exists in exams table, skipping migration',
      );
      return;
    }

    // Add the organization_id column to the exams table
    await queryRunner.query(`
            ALTER TABLE "exams" 
            ADD COLUMN "organization_id" uuid
        `);

    // Create index on organization_id
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "IDX_exams_organization_id" 
            ON "exams" ("organization_id")
        `);

    // Add foreign key constraint to organizations table
    await queryRunner.query(`
            ALTER TABLE "exams" 
            ADD CONSTRAINT "FK_exams_organization_id" 
            FOREIGN KEY ("organization_id") 
            REFERENCES "organization"("organization_id") 
            ON DELETE SET NULL
        `);

    console.log('Successfully added organization_id column to exams table');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Check if the exams table exists
    const examsTableExists = await queryRunner.hasTable('exams');
    if (!examsTableExists) {
      console.log('Exams table does not exist, skipping rollback');
      return;
    }

    // Check if organization_id column exists before trying to drop it
    const organizationIdColumnExists = await queryRunner.hasColumn(
      'exams',
      'organization_id',
    );
    if (!organizationIdColumnExists) {
      console.log(
        'Organization ID column does not exist in exams table, skipping rollback',
      );
      return;
    }

    // Drop foreign key constraint
    await queryRunner.query(`
            ALTER TABLE "exams" 
            DROP CONSTRAINT IF EXISTS "FK_exams_organization_id"
        `);

    // Drop index
    await queryRunner.query(`
            DROP INDEX IF EXISTS "IDX_exams_organization_id"
        `);

    // Remove the organization_id column from the exams table
    await queryRunner.query(`
            ALTER TABLE "exams" 
            DROP COLUMN "organization_id"
        `);

    console.log('Successfully removed organization_id column from exams table');
  }
}

