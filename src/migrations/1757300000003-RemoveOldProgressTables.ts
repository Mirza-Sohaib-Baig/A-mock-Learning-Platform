import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveOldProgressTables1757300000003
  implements MigrationInterface
{
  name = 'RemoveOldProgressTables1757300000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('Removing old progress tracking tables...');

    // Drop indexes first
    console.log('Dropping indexes...');

    // Drop indexes for scorm_sessions
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_scorm_sessions_user_course_sco"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_scorm_sessions_session_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_scorm_sessions_course_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_scorm_sessions_user_id"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_scorm_sessions_sco_id"`);

    // Drop indexes for lesson_progress
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_lesson_progress_user_course_lesson"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_lesson_progress_completion_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_lesson_progress_lesson_slug"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_lesson_progress_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_lesson_progress_course_id"`,
    );

    // Drop indexes for course_progress_summary
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_course_progress_summary_user_course"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_course_progress_summary_overall_completion_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_course_progress_summary_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_course_progress_summary_course_id"`,
    );

    console.log('Dropping tables...');

    // Drop tables in reverse dependency order
    await queryRunner.query(`DROP TABLE IF EXISTS "scorm_sessions" CASCADE`);
    await queryRunner.query(`DROP TABLE IF EXISTS "lesson_progress" CASCADE`);
    await queryRunner.query(
      `DROP TABLE IF EXISTS "course_progress_summary" CASCADE`,
    );

    // Keep the old course_progress table for now (it might be used by other modules)
    // await queryRunner.query(`DROP TABLE IF EXISTS "course_progress" CASCADE`);

    console.log('Old progress tracking tables removed successfully!');
    console.log(
      'Note: course_progress table was kept for backward compatibility',
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log('Recreating old progress tracking tables...');

    // Recreate course_progress_summary table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "course_progress_summary" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "course_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "overall_completion_status" character varying(20) NOT NULL DEFAULT 'not attempted',
        "overall_success_status" character varying(20) NOT NULL DEFAULT 'unknown',
        "overall_progress_percentage" decimal(5,2) NOT NULL DEFAULT 0,
        "scorm_progress_measure" decimal(5,4),
        "total_lessons" integer NOT NULL DEFAULT 0,
        "completed_lessons" integer NOT NULL DEFAULT 0,
        "in_progress_lessons" integer NOT NULL DEFAULT 0,
        "not_started_lessons" integer NOT NULL DEFAULT 0,
        "total_time_spent" integer NOT NULL DEFAULT 0,
        "estimated_total_time" integer,
        "overall_score" decimal(5,2),
        "passing_score" decimal(5,2),
        "passed" boolean,
        "calculation_method" character varying(30) NOT NULL DEFAULT 'equal_weighting',
        "first_accessed" timestamp without time zone,
        "last_accessed" timestamp without time zone,
        "completed_at" timestamp without time zone,
        "current_lesson_slug" text,
        "suspend_data" text,
        "lesson_completion_summary" jsonb,
        "content_type_progress" jsonb,
        "scorm_tracking_data" jsonb,
        "metadata" jsonb,
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_course_progress_summary_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_course_progress_summary_user_course" UNIQUE ("user_id", "course_id"),
        CONSTRAINT "CHK_course_completion_status" CHECK ("overall_completion_status" IN ('not attempted', 'incomplete', 'completed', 'unknown')),
        CONSTRAINT "CHK_course_success_status" CHECK ("overall_success_status" IN ('passed', 'failed', 'unknown')),
        CONSTRAINT "CHK_course_progress_percentage" CHECK ("overall_progress_percentage" >= 0 AND "overall_progress_percentage" <= 100),
        CONSTRAINT "CHK_course_scorm_progress_measure" CHECK ("scorm_progress_measure" >= 0 AND "scorm_progress_measure" <= 1),
        CONSTRAINT "CHK_course_total_lessons" CHECK ("total_lessons" >= 0),
        CONSTRAINT "CHK_course_completed_lessons" CHECK ("completed_lessons" >= 0),
        CONSTRAINT "CHK_course_in_progress_lessons" CHECK ("in_progress_lessons" >= 0),
        CONSTRAINT "CHK_course_not_started_lessons" CHECK ("not_started_lessons" >= 0),
        CONSTRAINT "CHK_course_total_time_spent" CHECK ("total_time_spent" >= 0),
        CONSTRAINT "CHK_calculation_method" CHECK ("calculation_method" IN ('equal_weighting', 'time_based', 'content_type_weighted', 'custom'))
      )
    `);

    // Recreate lesson_progress table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "lesson_progress" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "course_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "lesson_slug" character varying(255) NOT NULL,
        "module_slug" character varying(255) NOT NULL,
        "lesson_title" character varying(255) NOT NULL,
        "completion_status" character varying(20) NOT NULL DEFAULT 'not_started',
        "progress_percentage" decimal(5,2) NOT NULL DEFAULT 0,
        "time_spent" integer NOT NULL DEFAULT 0,
        "first_accessed" timestamp without time zone,
        "last_accessed" timestamp without time zone,
        "completed_at" timestamp without time zone,
        "score" decimal(5,2),
        "passing_score" decimal(5,2),
        "passed" boolean,
        "attempts_count" integer NOT NULL DEFAULT 0,
        "bookmark" text,
        "content_progress" jsonb,
        "scorm_data" jsonb,
        "metadata" jsonb,
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_lesson_progress_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_lesson_progress_user_course_lesson" UNIQUE ("user_id", "course_id", "lesson_slug"),
        CONSTRAINT "CHK_lesson_completion_status" CHECK ("completion_status" IN ('not_started', 'in_progress', 'completed', 'failed')),
        CONSTRAINT "CHK_lesson_progress_percentage" CHECK ("progress_percentage" >= 0 AND "progress_percentage" <= 100),
        CONSTRAINT "CHK_lesson_time_spent" CHECK ("time_spent" >= 0),
        CONSTRAINT "CHK_lesson_attempts_count" CHECK ("attempts_count" >= 0)
      )
    `);

    // Recreate scorm_sessions table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "scorm_sessions" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "session_id" varchar(255) NOT NULL,
        "course_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "sco_id" varchar(255) NOT NULL,
        "lesson_slug" varchar(255),
        "module_slug" varchar(255),
        "session_status" varchar(20) DEFAULT 'active',
        "completion_status" varchar(20) DEFAULT 'not attempted',
        "success_status" varchar(20) DEFAULT 'unknown',
        "progress_measure" decimal(5,4),
        "score_scaled" decimal(5,2),
        "score_raw" decimal(5,2),
        "score_max" decimal(5,2),
        "score_min" decimal(5,2),
        "session_time" integer,
        "total_time" integer,
        "lesson_location" text,
        "suspend_data" text,
        "interactions" jsonb,
        "objectives" jsonb,
        "metadata" jsonb,
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        "last_accessed" timestamp without time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_scorm_sessions_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_scorm_sessions_user_course_sco_session" UNIQUE ("user_id", "course_id", "sco_id", "session_id")
      )
    `);

    // Recreate indexes
    console.log('Recreating indexes...');

    // Indexes for course_progress_summary
    await queryRunner.query(
      `CREATE INDEX "IDX_course_progress_summary_course_id" ON "course_progress_summary" ("course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_course_progress_summary_user_id" ON "course_progress_summary" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_course_progress_summary_overall_completion_status" ON "course_progress_summary" ("overall_completion_status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_course_progress_summary_user_course" ON "course_progress_summary" ("user_id", "course_id")`,
    );

    // Indexes for lesson_progress
    await queryRunner.query(
      `CREATE INDEX "IDX_lesson_progress_course_id" ON "lesson_progress" ("course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_lesson_progress_user_id" ON "lesson_progress" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_lesson_progress_lesson_slug" ON "lesson_progress" ("lesson_slug")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_lesson_progress_completion_status" ON "lesson_progress" ("completion_status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_lesson_progress_user_course" ON "lesson_progress" ("user_id", "course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_lesson_progress_user_course_lesson" ON "lesson_progress" ("user_id", "course_id", "lesson_slug")`,
    );

    // Indexes for scorm_sessions
    await queryRunner.query(
      `CREATE INDEX "IDX_scorm_sessions_course_id" ON "scorm_sessions" ("course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_scorm_sessions_user_id" ON "scorm_sessions" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_scorm_sessions_sco_id" ON "scorm_sessions" ("sco_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_scorm_sessions_session_status" ON "scorm_sessions" ("session_status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_scorm_sessions_user_course_sco" ON "scorm_sessions" ("user_id", "course_id", "sco_id")`,
    );

    console.log('Old progress tracking tables recreated successfully!');
  }
}
