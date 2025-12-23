import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrganizationIdToResources1766500000000
  implements MigrationInterface
{
  name = 'AddOrganizationIdToResources1766500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if the resources table exists
    const resourcesTableExists = await queryRunner.hasTable('resources');
    if (!resourcesTableExists) {
      console.log('Resources table does not exist, skipping migration');
      return;
    }

    // Check if organization_id column already exists
    const organizationIdColumnExists = await queryRunner.hasColumn(
      'resources',
      'organization_id',
    );
    if (organizationIdColumnExists) {
      console.log(
        'Organization ID column already exists in resources table, skipping migration',
      );
      return;
    }

    // Add the organization_id column to the resources table
    await queryRunner.query(`
            ALTER TABLE "resources" 
            ADD COLUMN "organization_id" uuid
        `);

    // Create index on organization_id
    await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "IDX_resources_organization_id" 
            ON "resources" ("organization_id")
        `);

    // Add foreign key constraint to organizations table
    await queryRunner.query(`
            ALTER TABLE "resources" 
            ADD CONSTRAINT "FK_resources_organization_id" 
            FOREIGN KEY ("organization_id") 
            REFERENCES "organization"("organization_id") 
            ON DELETE SET NULL
        `);

    console.log(
      'Successfully added organization_id column to resources table',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Check if the resources table exists
    const resourcesTableExists = await queryRunner.hasTable('resources');
    if (!resourcesTableExists) {
      console.log('Resources table does not exist, skipping rollback');
      return;
    }

    // Check if organization_id column exists before trying to drop it
    const organizationIdColumnExists = await queryRunner.hasColumn(
      'resources',
      'organization_id',
    );
    if (!organizationIdColumnExists) {
      console.log(
        'Organization ID column does not exist in resources table, skipping rollback',
      );
      return;
    }

    // Drop foreign key constraint
    await queryRunner.query(`
            ALTER TABLE "resources" 
            DROP CONSTRAINT IF EXISTS "FK_resources_organization_id"
        `);

    // Drop index
    await queryRunner.query(`
            DROP INDEX IF EXISTS "IDX_resources_organization_id"
        `);

    // Remove the organization_id column from the resources table
    await queryRunner.query(`
            ALTER TABLE "resources" 
            DROP COLUMN "organization_id"
        `);

    console.log(
      'Successfully removed organization_id column from resources table',
    );
  }
}

