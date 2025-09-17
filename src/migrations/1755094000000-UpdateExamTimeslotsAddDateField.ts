import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateExamTimeslotsAddDateField1755094000000 implements MigrationInterface {
    name = 'UpdateExamTimeslotsAddDateField1755094000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add date column
        await queryRunner.query(`ALTER TABLE "exam_timeslots" ADD COLUMN "date" DATE`);
        
        // Add time column for start time
        await queryRunner.query(`ALTER TABLE "exam_timeslots" ADD COLUMN "start_time_new" TIME`);
        
        // Add time column for end time
        await queryRunner.query(`ALTER TABLE "exam_timeslots" ADD COLUMN "end_time_new" TIME`);

        // Update existing records: extract date and time from startTime timestamp
        await queryRunner.query(`
            UPDATE "exam_timeslots" 
            SET 
                "date" = DATE("startTime"),
                "start_time_new" = TO_CHAR("startTime", 'HH24:MI')::TIME,
                "end_time_new" = TO_CHAR("endTime", 'HH24:MI')::TIME
        `);

        // Drop old timestamp columns
        await queryRunner.query(`ALTER TABLE "exam_timeslots" DROP COLUMN "startTime"`);
        await queryRunner.query(`ALTER TABLE "exam_timeslots" DROP COLUMN "endTime"`);

        // Rename new columns to original names
        await queryRunner.query(`ALTER TABLE "exam_timeslots" RENAME COLUMN "start_time_new" TO "startTime"`);
        await queryRunner.query(`ALTER TABLE "exam_timeslots" RENAME COLUMN "end_time_new" TO "endTime"`);

        // Make date column NOT NULL after data migration
        await queryRunner.query(`ALTER TABLE "exam_timeslots" ALTER COLUMN "date" SET NOT NULL`);

        // Update indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_startTime"`);
        await queryRunner.query(`CREATE INDEX "IDX_exam_timeslots_date" ON "exam_timeslots" ("date")`);
        await queryRunner.query(`CREATE INDEX "IDX_exam_timeslots_startTime" ON "exam_timeslots" ("startTime")`);
        
        // Update unique constraint to include date
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_exam_start"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_exam_timeslots_exam_date_start" ON "exam_timeslots" ("examId", "date", "startTime")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Add back timestamp columns
        await queryRunner.query(`ALTER TABLE "exam_timeslots" ADD COLUMN "startTime_old" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "exam_timeslots" ADD COLUMN "endTime_old" TIMESTAMP`);

        // Convert date + time back to timestamp
        await queryRunner.query(`
            UPDATE "exam_timeslots" 
            SET 
                "startTime_old" = ("date" + "startTime"::INTERVAL),
                "endTime_old" = ("date" + "endTime"::INTERVAL)
        `);

        // Drop new columns
        await queryRunner.query(`ALTER TABLE "exam_timeslots" DROP COLUMN "date"`);
        await queryRunner.query(`ALTER TABLE "exam_timeslots" DROP COLUMN "startTime"`);
        await queryRunner.query(`ALTER TABLE "exam_timeslots" DROP COLUMN "endTime"`);

        // Rename old columns back
        await queryRunner.query(`ALTER TABLE "exam_timeslots" RENAME COLUMN "startTime_old" TO "startTime"`);
        await queryRunner.query(`ALTER TABLE "exam_timeslots" RENAME COLUMN "endTime_old" TO "endTime"`);

        // Restore original indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_date"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_startTime"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_exam_date_start"`);
        
        await queryRunner.query(`CREATE INDEX "IDX_exam_timeslots_startTime" ON "exam_timeslots" ("startTime")`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_exam_timeslots_exam_start" ON "exam_timeslots" ("examId", "startTime")`);
    }
}











