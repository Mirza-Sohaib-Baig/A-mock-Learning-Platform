import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUnifiedCourseProgressTable1757300000001 implements MigrationInterface {
  name = 'CreateUnifiedCourseProgressTable1757300000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create the unified course_progress table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "course_progress_unified" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "course_id" uuid NOT NULL,
        
        -- Course-level progress
        "overall_progress_percentage" decimal(5,2) NOT NULL DEFAULT 0,
        "overall_completion_status" character varying(20) NOT NULL DEFAULT 'not_started',
        "overall_success_status" character varying(20) NOT NULL DEFAULT 'unknown',
        "total_lessons" integer NOT NULL DEFAULT 0,
        "completed_lessons" integer NOT NULL DEFAULT 0,
        "in_progress_lessons" integer NOT NULL DEFAULT 0,
        "not_started_lessons" integer NOT NULL DEFAULT 0,
        "total_time_spent" integer NOT NULL DEFAULT 0,
        "estimated_total_time" integer,
        
        -- Scores and assessment
        "overall_score" decimal(5,2),
        "passing_score" decimal(5,2),
        "passed" boolean,
        
        -- SCORM compliance
        "scorm_progress_measure" decimal(5,4),
        "calculation_method" character varying(30) NOT NULL DEFAULT 'equal_weighting',
        
        -- Lesson-level progress (JSONB for flexibility)
        "lesson_progress" jsonb NOT NULL DEFAULT '{}',
        
        -- Content-level progress (JSONB for flexibility)
        "content_progress" jsonb NOT NULL DEFAULT '{}',
        
        -- SCORM session data (JSONB for flexibility)
        "scorm_sessions" jsonb NOT NULL DEFAULT '{}',
        
        -- Current state
        "current_lesson_slug" text,
        "current_module_slug" text,
        "suspend_data" text,
        "bookmark" text,
        
        -- Timestamps
        "first_accessed" timestamp without time zone,
        "last_accessed" timestamp without time zone,
        "completed_at" timestamp without time zone,
        
        -- Metadata
        "metadata" jsonb DEFAULT '{}',
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
        
        -- Constraints
        CONSTRAINT "PK_course_progress_unified_id" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_course_progress_unified_user_course" UNIQUE ("user_id", "course_id"),
        CONSTRAINT "CHK_unified_completion_status" CHECK ("overall_completion_status" IN ('not_started', 'in_progress', 'completed', 'failed')),
        CONSTRAINT "CHK_unified_success_status" CHECK ("overall_success_status" IN ('passed', 'failed', 'unknown')),
        CONSTRAINT "CHK_unified_progress_percentage" CHECK ("overall_progress_percentage" >= 0 AND "overall_progress_percentage" <= 100),
        CONSTRAINT "CHK_unified_scorm_progress_measure" CHECK ("scorm_progress_measure" >= 0 AND "scorm_progress_measure" <= 1),
        CONSTRAINT "CHK_unified_total_lessons" CHECK ("total_lessons" >= 0),
        CONSTRAINT "CHK_unified_completed_lessons" CHECK ("completed_lessons" >= 0),
        CONSTRAINT "CHK_unified_in_progress_lessons" CHECK ("in_progress_lessons" >= 0),
        CONSTRAINT "CHK_unified_not_started_lessons" CHECK ("not_started_lessons" >= 0),
        CONSTRAINT "CHK_unified_total_time_spent" CHECK ("total_time_spent" >= 0),
        CONSTRAINT "CHK_unified_calculation_method" CHECK ("calculation_method" IN ('equal_weighting', 'time_based', 'content_type_weighted', 'custom'))
      )
    `);

    // Create indexes for performance
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_user_id" ON "course_progress_unified" ("user_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_course_id" ON "course_progress_unified" ("course_id")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_completion_status" ON "course_progress_unified" ("overall_completion_status")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_user_course" ON "course_progress_unified" ("user_id", "course_id")
    `);

    // Create GIN indexes for JSONB fields for better performance
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_lesson_progress_gin" ON "course_progress_unified" USING GIN ("lesson_progress")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_content_progress_gin" ON "course_progress_unified" USING GIN ("content_progress")
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_scorm_sessions_gin" ON "course_progress_unified" USING GIN ("scorm_sessions")
    `);

    // Create partial indexes for common queries
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_active_sessions" ON "course_progress_unified" ("user_id", "course_id") 
      WHERE "scorm_sessions" ? 'active'
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_course_progress_unified_incomplete" ON "course_progress_unified" ("user_id") 
      WHERE "overall_completion_status" IN ('not_started', 'in_progress')
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes first
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_incomplete"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_active_sessions"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_scorm_sessions_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_content_progress_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_lesson_progress_gin"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_user_course"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_completion_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_course_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_progress_unified_user_id"`);

    // Drop the table
    await queryRunner.query(`DROP TABLE IF EXISTS "course_progress_unified"`);
  }
}
