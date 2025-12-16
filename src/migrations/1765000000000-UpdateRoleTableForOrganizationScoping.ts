import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateRoleTableForOrganizationScoping1765000000000
  implements MigrationInterface
{
  name = 'UpdateRoleTableForOrganizationScoping1765000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the old unique constraint on name
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_name"
    `);

    // Add new columns
    await queryRunner.query(`
      ALTER TABLE "role"
      ADD COLUMN IF NOT EXISTS "organization_id" uuid NULL,
      ADD COLUMN IF NOT EXISTS "persona" character varying(50) NULL,
      ADD COLUMN IF NOT EXISTS "is_system_role" boolean NOT NULL DEFAULT false
    `);

    // Create new unique constraint on (name, organizationId)
    // This allows same role name in different organizations
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_role_name_organization"
      ON "role" ("name", "organization_id")
    `);

    // Create indexes for better query performance
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_role_organization_id"
      ON "role" ("organization_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_role_persona"
      ON "role" ("persona")
    `);

    // Update existing roles to be system roles (base personas)
    // These are the global roles that will be seeded
    await queryRunner.query(`
      UPDATE "role"
      SET "is_system_role" = true
      WHERE "name" IN ('admin', 'instructor', 'coach', 'learner', 'superadmin')
    `);

    // Set persona for existing base roles
    await queryRunner.query(`
      UPDATE "role"
      SET "persona" = 'admin'
      WHERE "name" = 'admin' AND "persona" IS NULL
    `);

    await queryRunner.query(`
      UPDATE "role"
      SET "persona" = 'instructor'
      WHERE "name" = 'instructor' AND "persona" IS NULL
    `);

    await queryRunner.query(`
      UPDATE "role"
      SET "persona" = 'coach'
      WHERE "name" = 'coach' AND "persona" IS NULL
    `);

    await queryRunner.query(`
      UPDATE "role"
      SET "persona" = 'learner'
      WHERE "name" IN ('learner', 'student') AND "persona" IS NULL
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_persona"
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_organization_id"
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_name_organization"
    `);

    // Remove columns
    await queryRunner.query(`
      ALTER TABLE "role"
      DROP COLUMN IF EXISTS "is_system_role",
      DROP COLUMN IF EXISTS "persona",
      DROP COLUMN IF EXISTS "organization_id"
    `);

    // Restore old unique constraint on name
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_role_name"
      ON "role" ("name")
    `);
  }
}



