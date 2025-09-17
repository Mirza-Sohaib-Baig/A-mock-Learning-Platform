import { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveTimeslotUniqueConstraint1755095000000 implements MigrationInterface {
    name = 'RemoveTimeslotUniqueConstraint1755095000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Remove the unique constraint that prevents overlapping timeslots
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_exam_date_start"`);
        
        // Create a non-unique index for better query performance
        await queryRunner.query(`CREATE INDEX "IDX_exam_timeslots_exam_date_start" ON "exam_timeslots" ("examId", "date", "startTime")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Restore the unique constraint
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_timeslots_exam_date_start"`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_exam_timeslots_exam_date_start" ON "exam_timeslots" ("examId", "date", "startTime")`);
    }
}











