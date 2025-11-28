import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateExamBookingsTable1755090000000
  implements MigrationInterface
{
  name = 'CreateExamBookingsTable1755090000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create booking status enum
    await queryRunner.query(`
            CREATE TYPE "public"."exam_bookings_status_enum" AS ENUM('booked', 'cancelled', 'completed', 'no_show')
        `);

    // Create exam_bookings table
    await queryRunner.query(`
            CREATE TABLE "exam_bookings" (
                "bookingId" uuid NOT NULL DEFAULT uuid_generate_v4(),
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

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_bookings_userId" ON "exam_bookings" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_bookings_courseId" ON "exam_bookings" ("courseId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_bookings_examId" ON "exam_bookings" ("examId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_bookings_timeslotId" ON "exam_bookings" ("timeslotId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_bookings_status" ON "exam_bookings" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_bookings_bookingDate" ON "exam_bookings" ("bookingDate")`,
    );

    // Create unique constraint to prevent duplicate bookings
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_exam_bookings_user_timeslot" ON "exam_bookings" ("userId", "timeslotId")`,
    );

    // Add foreign key constraints
    await queryRunner.query(`
            ALTER TABLE "exam_bookings"
            ADD CONSTRAINT "FK_exam_bookings_userId"
            FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "exam_bookings"
            ADD CONSTRAINT "FK_exam_bookings_courseId"
            FOREIGN KEY ("courseId") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "exam_bookings"
            ADD CONSTRAINT "FK_exam_bookings_examId"
            FOREIGN KEY ("examId") REFERENCES "exams"("examId") ON DELETE CASCADE ON UPDATE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "exam_bookings"
            ADD CONSTRAINT "FK_exam_bookings_timeslotId"
            FOREIGN KEY ("timeslotId") REFERENCES "exam_timeslots"("timeslotId") ON DELETE CASCADE ON UPDATE CASCADE
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_timeslotId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_examId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_courseId"`,
    );
    await queryRunner.query(
      `ALTER TABLE "exam_bookings" DROP CONSTRAINT "FK_exam_bookings_userId"`,
    );

    // Remove indexes
    await queryRunner.query(
      `DROP INDEX "public"."IDX_exam_bookings_user_timeslot"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_exam_bookings_bookingDate"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_status"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_exam_bookings_timeslotId"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_examId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_courseId"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_exam_bookings_userId"`);

    // Drop table and enum
    await queryRunner.query(`DROP TABLE "exam_bookings"`);
    await queryRunner.query(`DROP TYPE "public"."exam_bookings_status_enum"`);
  }
}
