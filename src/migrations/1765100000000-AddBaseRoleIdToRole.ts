import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBaseRoleIdToRole1765100000000 implements MigrationInterface {
  name = 'AddBaseRoleIdToRole1765100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add base_role_id column to role table
    await queryRunner.query(`
      ALTER TABLE "role"
      ADD COLUMN IF NOT EXISTS "base_role_id" uuid NULL
    `);

    // Create index for better query performance
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_role_base_role_id"
      ON "role" ("base_role_id")
    `);

    // Add foreign key constraint (optional, but recommended for data integrity)
    // Note: This will fail if there are existing roles with invalid baseRoleId values
    // Uncomment if you want referential integrity
    // await queryRunner.query(`
    //   ALTER TABLE "role"
    //   ADD CONSTRAINT "FK_role_base_role_id"
    //   FOREIGN KEY ("base_role_id") REFERENCES "role"("id")
    //   ON DELETE SET NULL
    // `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraint if it exists
    // await queryRunner.query(`
    //   ALTER TABLE "role"
    //   DROP CONSTRAINT IF EXISTS "FK_role_base_role_id"
    // `);

    // Drop index
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_role_base_role_id"
    `);

    // Remove column
    await queryRunner.query(`
      ALTER TABLE "role"
      DROP COLUMN IF EXISTS "base_role_id"
    `);
  }
}

