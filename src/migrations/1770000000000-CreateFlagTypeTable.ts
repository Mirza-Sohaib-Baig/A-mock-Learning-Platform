import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateFlagTypeTable1770000000000 implements MigrationInterface {
  name = 'CreateFlagTypeTable1770000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create flag_type table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "flag_type" (
        "flag_type_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(255) NOT NULL,
        "label" character varying(255) NOT NULL,
        "description" text,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_flag_type" PRIMARY KEY ("flag_type_id")
      )
    `);

    // Create unique index on name
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_flag_type_name" ON "flag_type" ("name")
    `);

    // Insert default flag types
    await queryRunner.query(`
      INSERT INTO "flag_type" ("name", "label", "description", "is_active") VALUES
      ('content_issue', 'Content', 'Difficulty understanding or accessing course content and materials', true),
      ('assessment_issue', 'Assessment', 'Problems with assessments, quizzes, exams, or grading', true),
      ('assignment_issue', 'Assignment', 'Issues with submitting, completing, or understanding assignments', true),
      ('technical_issue', 'Technical', 'Platform, system, or technical problems affecting learning', true),
      ('workload_issue', 'Workload', 'Concerns about course pacing, workload, deadlines, or time management', true),
      ('attendance_issue', 'Attendance', 'Issues related to class attendance, participation, or engagement', true),
      ('feedback_request', 'Feedback', 'Request for feedback, clarification, guidance, or support', true),
      ('wellbeing_issue', 'Wellbeing', 'Personal, health, or wellbeing-related concerns requiring support', true)
      ON CONFLICT ("name") DO NOTHING
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_flag_type_name"`);

    // Drop table
    await queryRunner.query(`DROP TABLE IF EXISTS "flag_type"`);
  }
}

