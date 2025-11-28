import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateAssignmentInstanceTable1756000000001
  implements MigrationInterface
{
  name = 'UpdateAssignmentInstanceTable1756000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add missing columns to assignment_instance table
    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "course_id" uuid
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "assignment_path" text
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "requirement_submissions" jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "submission_status" varchar DEFAULT 'draft'
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "submission_metadata" jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "grading_info" jsonb
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "created_at" timestamp DEFAULT CURRENT_TIMESTAMP
    `);

    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD COLUMN IF NOT EXISTS "updated_at" timestamp DEFAULT CURRENT_TIMESTAMP
    `);

    // Add foreign key constraint for course_id
    await queryRunner.query(`
      ALTER TABLE "assignment_instance" 
      ADD CONSTRAINT "FK_assignment_instance_course_id" 
      FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    // Create indexes for new columns
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_assignment_instance_course_id" 
      ON "assignment_instance" ("course_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_assignment_instance_assignment_path" 
      ON "assignment_instance" ("assignment_path")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_assignment_instance_submission_status" 
      ON "assignment_instance" ("submission_status")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_assignment_instance_submission_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_assignment_instance_assignment_path"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_assignment_instance_course_id"`,
    );

    // Drop foreign key constraint
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP CONSTRAINT IF EXISTS "FK_assignment_instance_course_id"`,
    );

    // Drop columns
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "updated_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "created_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "grading_info"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "submission_metadata"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "submission_status"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "requirement_submissions"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "assignment_path"`,
    );
    await queryRunner.query(
      `ALTER TABLE "assignment_instance" DROP COLUMN IF EXISTS "course_id"`,
    );
  }
}
