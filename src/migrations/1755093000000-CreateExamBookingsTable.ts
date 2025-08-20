import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateExamBookingsTable1755093000000 implements MigrationInterface {
    name = 'CreateExamBookingsTable1755093000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create booking status enum (only if it doesn't exist)
        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "public"."exam_bookings_status_enum" AS ENUM('booked', 'cancelled', 'completed', 'no_show');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Create exam_bookings table (only if it doesn't exist)
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "exam_bookings" (
                "bookingId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "userId" uuid NOT NULL,
                "courseId" uuid NOT NULL,
                "examId" uuid NOT NULL,
                "timeslotId" uuid NOT NULL,
                "status" "public"."exam_bookings_status_enum" NOT NULL DEFAULT 'booked',
                "bookingDate" TIMESTAMP NOT NULL DEFAULT now(),
                "bookingDetails" jsonb,
                "notes" text,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_exam_bookings" PRIMARY KEY ("bookingId")
            )
        `);

        // Create indexes (only if they don't exist)
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_bookings_userId" ON "exam_bookings" ("userId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_bookings_courseId" ON "exam_bookings" ("courseId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_bookings_examId" ON "exam_bookings" ("examId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_bookings_timeslotId" ON "exam_bookings" ("timeslotId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_bookings_status" ON "exam_bookings" ("status")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_bookings_bookingDate" ON "exam_bookings" ("bookingDate")`);
        
        // Create unique constraint to prevent duplicate bookings (only if it doesn't exist)
        await queryRunner.query(`CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exam_bookings_user_timeslot" ON "exam_bookings" ("userId", "timeslotId")`);

        // Add foreign key constraints (only if they don't exist)
        await queryRunner.query(`
            DO $$ BEGIN
                ALTER TABLE "exam_bookings"
                ADD CONSTRAINT "FK_exam_bookings_userId"
                FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE;
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        await queryRunner.query(`
            DO $$ BEGIN
                ALTER TABLE "exam_bookings"
                ADD CONSTRAINT "FK_exam_bookings_courseId"
                FOREIGN KEY ("courseId") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE;
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        await queryRunner.query(`
            DO $$ BEGIN
                ALTER TABLE "exam_bookings"
                ADD CONSTRAINT "FK_exam_bookings_examId"
                FOREIGN KEY ("examId") REFERENCES "exams"("examId") ON DELETE CASCADE ON UPDATE CASCADE;
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        await queryRunner.query(`
            DO $$ BEGIN
                ALTER TABLE "exam_bookings"
                ADD CONSTRAINT "FK_exam_bookings_timeslotId"
                FOREIGN KEY ("timeslotId") REFERENCES "exam_timeslots"("timeslotId") ON DELETE CASCADE ON UPDATE CASCADE;
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove foreign key constraints
        await queryRunner.query(`ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_timeslotId"`);
        await queryRunner.query(`ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_examId"`);
        await queryRunner.query(`ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_courseId"`);
        await queryRunner.query(`ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_userId"`);

        // Remove indexes
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_user_timeslot"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_bookingDate"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_status"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_timeslotId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_examId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_courseId"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_userId"`);

        // Drop table and enum
        await queryRunner.query(`DROP TABLE "exam_bookings"`);
        await queryRunner.query(`DROP TYPE "public"."exam_bookings_status_enum"`);
    }
}
