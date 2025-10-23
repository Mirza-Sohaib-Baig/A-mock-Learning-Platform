import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateScheduledCourseTables1758000000000 implements MigrationInterface {
    name = 'CreateScheduledCourseTables1758000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add is_instructor_led column to course table
        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD COLUMN "is_instructor_led" boolean DEFAULT false
        `);

        // Create scheduled_courses table
        await queryRunner.query(`
            CREATE TABLE "scheduled_courses" (
                "scheduled_course_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid,
                "course_name" character varying(255) NOT NULL,
                "instructor_id" uuid NOT NULL,
                "start_date" date NOT NULL,
                "end_date" date NOT NULL,
                "recurrence" character varying(20) NOT NULL DEFAULT 'weekly',
                "custom_recurrence_config" jsonb,
                "day_schedules" jsonb NOT NULL,
                "registration_start_date" timestamp,
                "registration_end_date" timestamp,
                "total_course_duration_weeks" integer,
                "is_active" boolean NOT NULL DEFAULT true,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_scheduled_courses" PRIMARY KEY ("scheduled_course_id")
            )
        `);

        // Create course_sessions table
        await queryRunner.query(`
            CREATE TABLE "course_sessions" (
                "session_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "scheduled_course_id" uuid NOT NULL,
                "session_date" date NOT NULL,
                "start_time" time NOT NULL,
                "end_time" time NOT NULL,
                "instructor_id" uuid NOT NULL,
                "status" character varying(20) NOT NULL DEFAULT 'scheduled',
                "meeting_link" character varying(255),
                "meeting_id" character varying(255),
                "passcode" character varying(255),
                "notes" text,
                "metadata" jsonb,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_course_sessions" PRIMARY KEY ("session_id")
            )
        `);

        // Create indexes for scheduled_courses
        await queryRunner.query(`
            CREATE INDEX "IDX_scheduled_courses_course_id" ON "scheduled_courses" ("course_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_scheduled_courses_instructor_id" ON "scheduled_courses" ("instructor_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_scheduled_courses_start_date" ON "scheduled_courses" ("start_date")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_scheduled_courses_end_date" ON "scheduled_courses" ("end_date")
        `);

        // Create indexes for course_sessions
        await queryRunner.query(`
            CREATE INDEX "IDX_course_sessions_scheduled_course_id" ON "course_sessions" ("scheduled_course_id")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_course_sessions_session_date" ON "course_sessions" ("session_date")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_course_sessions_status" ON "course_sessions" ("status")
        `);
        await queryRunner.query(`
            CREATE INDEX "IDX_course_sessions_instructor_id" ON "course_sessions" ("instructor_id")
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "scheduled_courses" 
            ADD CONSTRAINT "FK_scheduled_courses_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE SET NULL
        `);
        await queryRunner.query(`
            ALTER TABLE "scheduled_courses" 
            ADD CONSTRAINT "FK_scheduled_courses_instructor_id" 
            FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "course_sessions" 
            ADD CONSTRAINT "FK_course_sessions_scheduled_course_id" 
            FOREIGN KEY ("scheduled_course_id") REFERENCES "scheduled_courses"("scheduled_course_id") ON DELETE CASCADE
        `);
        await queryRunner.query(`
            ALTER TABLE "course_sessions" 
            ADD CONSTRAINT "FK_course_sessions_instructor_id" 
            FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "course_sessions" 
            DROP CONSTRAINT "FK_course_sessions_instructor_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "course_sessions" 
            DROP CONSTRAINT "FK_course_sessions_scheduled_course_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "scheduled_courses" 
            DROP CONSTRAINT "FK_scheduled_courses_instructor_id"
        `);
        await queryRunner.query(`
            ALTER TABLE "scheduled_courses" 
            DROP CONSTRAINT "FK_scheduled_courses_course_id"
        `);

        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_course_sessions_instructor_id"`);
        await queryRunner.query(`DROP INDEX "IDX_course_sessions_status"`);
        await queryRunner.query(`DROP INDEX "IDX_course_sessions_session_date"`);
        await queryRunner.query(`DROP INDEX "IDX_course_sessions_scheduled_course_id"`);
        await queryRunner.query(`DROP INDEX "IDX_scheduled_courses_end_date"`);
        await queryRunner.query(`DROP INDEX "IDX_scheduled_courses_start_date"`);
        await queryRunner.query(`DROP INDEX "IDX_scheduled_courses_instructor_id"`);
        await queryRunner.query(`DROP INDEX "IDX_scheduled_courses_course_id"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "course_sessions"`);
        await queryRunner.query(`DROP TABLE "scheduled_courses"`);

        // Remove is_instructor_led column from course table
        await queryRunner.query(`
            ALTER TABLE "course" 
            DROP COLUMN "is_instructor_led"
        `);
    }
}
