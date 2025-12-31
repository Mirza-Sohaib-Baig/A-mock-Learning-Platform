import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateCaseTableForFlagType1770000000001 implements MigrationInterface {
  name = 'UpdateCaseTableForFlagType1770000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add flag_type_id column (nullable initially for migration)
    await queryRunner.query(`
      ALTER TABLE "case" 
      ADD COLUMN IF NOT EXISTS "flag_type_id" uuid
    `);

    // Migrate existing data: map enum values to flag_type_id
    // First, get the flag_type_id for 'attendance_issue'
    await queryRunner.query(`
      UPDATE "case" 
      SET "flag_type_id" = (
        SELECT "flag_type_id" 
        FROM "flag_type" 
        WHERE "name" = 'attendance_issue' 
        LIMIT 1
      )
      WHERE "flag_type_id" IS NULL
    `);

    // Make flag_type_id NOT NULL after migration
    await queryRunner.query(`
      ALTER TABLE "case" 
      ALTER COLUMN "flag_type_id" SET NOT NULL
    `);

    // Create index on flag_type_id
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_case_flag_type_id" ON "case" ("flag_type_id")
    `);

    // Add foreign key constraint
    await queryRunner.query(`
      ALTER TABLE "case" 
      ADD CONSTRAINT "FK_case_flag_type_id" 
      FOREIGN KEY ("flag_type_id") 
      REFERENCES "flag_type"("flag_type_id") 
      ON DELETE RESTRICT
    `);

    // Drop the old enum column
    await queryRunner.query(`
      ALTER TABLE "case" 
      DROP COLUMN IF EXISTS "flag_type"
    `);

    // Drop the old enum type if it exists
    await queryRunner.query(`
      DROP TYPE IF EXISTS "case_flag_type_enum"
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraint
    await queryRunner.query(`
      ALTER TABLE "case" 
      DROP CONSTRAINT IF EXISTS "FK_case_flag_type_id"
    `);

    // Drop index
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_flag_type_id"`);

    // Drop flag_type_id column
    await queryRunner.query(`
      ALTER TABLE "case" 
      DROP COLUMN IF EXISTS "flag_type_id"
    `);
  }
}

