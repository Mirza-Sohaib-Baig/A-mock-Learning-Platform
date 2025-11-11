import { MigrationInterface, QueryRunner } from 'typeorm';

export class MakeTimeslotIdNullableInBookings1757500000000
  implements MigrationInterface
{
  name = 'MakeTimeslotIdNullableInBookings1757500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the unique constraint on userId+timeslotId if it exists
    // This constraint doesn't work well with NULL values
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_exam_bookings_user_timeslot";
    `);

    // Drop the foreign key constraint temporarily to modify the column
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_bookings"
        DROP CONSTRAINT IF EXISTS "FK_exam_bookings_timeslotId";
      EXCEPTION
        WHEN undefined_object THEN null;
      END $$;
    `);

    // Make timeslotId nullable
    await queryRunner.query(`
      ALTER TABLE "exam_bookings"
      ALTER COLUMN "timeslotId" DROP NOT NULL;
    `);

    // Re-add the foreign key constraint (now allowing NULL)
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_bookings"
        ADD CONSTRAINT "FK_exam_bookings_timeslotId"
        FOREIGN KEY ("timeslotId") REFERENCES "exam_timeslots"("timeslotId") 
        ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Create a partial unique index for bookings with timeslots
    // This prevents duplicate bookings for the same user+timeslot combination
    // But allows multiple bookings with NULL timeslotId (for pre-assessments)
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exam_bookings_user_timeslot"
      ON "exam_bookings" ("userId", "timeslotId")
      WHERE "timeslotId" IS NOT NULL;
    `);

    // Create a unique index for pre-assessments (userId + examId where timeslotId is NULL)
    // This prevents multiple pre-assessment bookings for the same user+exam
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exam_bookings_user_exam_no_timeslot"
      ON "exam_bookings" ("userId", "examId")
      WHERE "timeslotId" IS NULL;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the partial unique indexes
    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_exam_bookings_user_exam_no_timeslot";
    `);

    await queryRunner.query(`
      DROP INDEX IF EXISTS "IDX_exam_bookings_user_timeslot";
    `);

    // Drop the foreign key constraint
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_bookings"
        DROP CONSTRAINT IF EXISTS "FK_exam_bookings_timeslotId";
      EXCEPTION
        WHEN undefined_object THEN null;
      END $$;
    `);

    // Make timeslotId NOT NULL again
    // Note: This will fail if there are any NULL values in the column
    await queryRunner.query(`
      ALTER TABLE "exam_bookings"
      ALTER COLUMN "timeslotId" SET NOT NULL;
    `);

    // Re-add the original unique constraint
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_exam_bookings_user_timeslot"
      ON "exam_bookings" ("userId", "timeslotId");
    `);

    // Re-add the foreign key constraint
    await queryRunner.query(`
      DO $$ BEGIN
        ALTER TABLE "exam_bookings"
        ADD CONSTRAINT "FK_exam_bookings_timeslotId"
        FOREIGN KEY ("timeslotId") REFERENCES "exam_timeslots"("timeslotId") 
        ON DELETE CASCADE ON UPDATE CASCADE;
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);
  }
}



