import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOrganizationIdToEvents1764076608000
  implements MigrationInterface
{
  name = 'AddOrganizationIdToEvents1764076608000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add organization_id column to events table
    await queryRunner.query(
      `ALTER TABLE "events" ADD COLUMN "organization_id" uuid`,
    );

    // Create index on organization_id for better query performance
    await queryRunner.query(
      `CREATE INDEX "IDX_events_organization_id" ON "events" ("organization_id")`,
    );

    // Create composite index for visibility and organization_id for filtering private events
    await queryRunner.query(
      `CREATE INDEX "IDX_events_visibility_organization_id" ON "events" ("visibility", "organization_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_events_visibility_organization_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_events_organization_id"`,
    );

    // Drop column
    await queryRunner.query(
      `ALTER TABLE "events" DROP COLUMN "organization_id"`,
    );
  }
}
