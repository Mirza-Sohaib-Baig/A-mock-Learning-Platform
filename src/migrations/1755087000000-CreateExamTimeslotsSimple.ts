import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateExamTimeslotsSimple1755087000000
  implements MigrationInterface
{
  name = 'CreateExamTimeslotsSimple1755087000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create timeslot status enum
    await queryRunner.query(`
            CREATE TYPE "public"."exam_timeslots_status_enum" AS ENUM('available', 'booked', 'cancelled', 'completed')
        `);

    // Create exam_timeslots table
    await queryRunner.query(`
            CREATE TABLE "exam_timeslots" (
                "timeslotId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "examId" uuid NOT NULL,
                "startTime" TIMESTAMP NOT NULL,
                "endTime" TIMESTAMP NOT NULL,
                "maxCapacity" integer NOT NULL DEFAULT 1,
                "currentBookings" integer NOT NULL DEFAULT 0,
                "status" "public"."exam_timeslots_status_enum" NOT NULL DEFAULT 'available',
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_exam_timeslots" PRIMARY KEY ("timeslotId")
            )
        `);

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_timeslots_examId" ON "exam_timeslots" ("examId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_timeslots_startTime" ON "exam_timeslots" ("startTime")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_exam_timeslots_status" ON "exam_timeslots" ("status")`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_exam_timeslots_exam_start" ON "exam_timeslots" ("examId", "startTime")`,
    );

    // Add foreign key constraint
    await queryRunner.query(`
            ALTER TABLE "exam_timeslots" 
            ADD CONSTRAINT "FK_exam_timeslots_examId" 
            FOREIGN KEY ("examId") REFERENCES "exams"("examId") ON DELETE CASCADE ON UPDATE CASCADE
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraint
    await queryRunner.query(
      `ALTER TABLE "exam_timeslots" DROP CONSTRAINT "FK_exam_timeslots_examId"`,
    );

    // Drop indexes
    await queryRunner.query(
      `DROP INDEX "public"."IDX_exam_timeslots_exam_start"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_exam_timeslots_status"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_exam_timeslots_startTime"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_exam_timeslots_examId"`);

    // Drop table and enum
    await queryRunner.query(`DROP TABLE "exam_timeslots"`);
    await queryRunner.query(`DROP TYPE "public"."exam_timeslots_status_enum"`);
  }
}
