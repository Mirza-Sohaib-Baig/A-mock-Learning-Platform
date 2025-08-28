import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCourseEnrollments1754301749663 implements MigrationInterface {
    name = 'CreateCourseEnrollments1754301749663'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create course_enrollments table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "course_enrollments" (
                "enrollment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "course_id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "enrollment_status" character varying(20) NOT NULL DEFAULT 'enrolled',
                "enrollment_date" timestamp without time zone NOT NULL DEFAULT now(),
                "completion_date" timestamp without time zone,
                "progress_percentage" integer DEFAULT 0,
                "metadata" jsonb,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_course_enrollments_id" PRIMARY KEY ("enrollment_id"),
                CONSTRAINT "UQ_course_enrollments_course_user" UNIQUE ("course_id", "user_id"),
                CONSTRAINT "CHK_enrollment_status" CHECK ("enrollment_status" IN ('enrolled', 'dropped', 'completed', 'suspended')),
                CONSTRAINT "CHK_progress_percentage" CHECK ("progress_percentage" >= 0 AND "progress_percentage" <= 100)
            )
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "course_enrollments" 
            ADD CONSTRAINT "FK_course_enrollments_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_enrollments" 
            ADD CONSTRAINT "FK_course_enrollments_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Create indexes for performance
        await queryRunner.query(`
            CREATE INDEX "IDX_course_enrollments_course_id" ON "course_enrollments" ("course_id")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_enrollments_user_id" ON "course_enrollments" ("user_id")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_enrollments_status" ON "course_enrollments" ("enrollment_status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_enrollments_enrollment_date" ON "course_enrollments" ("enrollment_date")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_enrollments_enrollment_date"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_enrollments_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_enrollments_user_id"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_course_enrollments_course_id"`);

        // Drop foreign key constraints
        await queryRunner.query(`ALTER TABLE "course_enrollments" DROP CONSTRAINT IF EXISTS "FK_course_enrollments_user_id"`);
        await queryRunner.query(`ALTER TABLE "course_enrollments" DROP CONSTRAINT IF EXISTS "FK_course_enrollments_course_id"`);

        // Drop table
        await queryRunner.query(`DROP TABLE IF EXISTS "course_enrollments"`);
    }
}
