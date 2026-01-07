import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRoleBaseRolesJunctionTable1770000000004
  implements MigrationInterface
{
  name = 'CreateRoleBaseRolesJunctionTable1770000000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create junction table for many-to-many relationship between roles and base roles
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "role_base_roles" (
        "role_id" uuid NOT NULL,
        "base_role_id" uuid NOT NULL,
        "created_at" timestamp DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY ("role_id", "base_role_id")
      )
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "role_base_roles"
      ADD CONSTRAINT "FK_role_base_roles_role_id"
      FOREIGN KEY ("role_id") REFERENCES "role"("id")
      ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "role_base_roles"
      ADD CONSTRAINT "FK_role_base_roles_base_role_id"
      FOREIGN KEY ("base_role_id") REFERENCES "role"("id")
      ON DELETE CASCADE
    `);

    // Create indexes for better query performance
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_role_base_roles_role_id"
      ON "role_base_roles" ("role_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_role_base_roles_base_role_id"
      ON "role_base_roles" ("base_role_id")
    `);

    // Migrate existing data: Copy base_role_id from role table to junction table
    await queryRunner.query(`
      INSERT INTO "role_base_roles" ("role_id", "base_role_id", "created_at")
      SELECT "id", "base_role_id", "createdAt"
      FROM "role"
      WHERE "base_role_id" IS NOT NULL
      ON CONFLICT DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_base_roles_base_role_id"
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_base_roles_role_id"
    `);

    // Drop foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "role_base_roles"
      DROP CONSTRAINT IF EXISTS "FK_role_base_roles_base_role_id"
    `);

    await queryRunner.query(`
      ALTER TABLE "role_base_roles"
      DROP CONSTRAINT IF EXISTS "FK_role_base_roles_role_id"
    `);

    // Drop table
    await queryRunner.query(`
      DROP TABLE IF EXISTS "role_base_roles"
    `);
  }
}

