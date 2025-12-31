import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropOldFlagTypeColumn1770000000002 implements MigrationInterface {
  name = 'DropOldFlagTypeColumn1770000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the old enum column if it still exists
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
    // Recreate the enum type (if needed for rollback)
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "case_flag_type_enum" AS ENUM (
          'content_understanding_issue',
          'assessment_difficulty_confusion',
          'assignment_submission_issue',
          'technical_platform_issue',
          'pacing_workload_concern',
          'attendance_issue',
          'feedback_request',
          'personal_wellbeing_concern'
        );
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Add back the old column (nullable for rollback)
    await queryRunner.query(`
      ALTER TABLE "case" 
      ADD COLUMN IF NOT EXISTS "flag_type" "case_flag_type_enum"
    `);
  }
}

