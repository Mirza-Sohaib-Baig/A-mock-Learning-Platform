import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateExamAttemptsTable1764200000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create exam_attempts table with camelCase column names to match existing schema
    await queryRunner.query(`
      CREATE TABLE exam_attempts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "examId" UUID NOT NULL,
        "userId" UUID NOT NULL,
        "bookingId" UUID NULL,
        "attemptNumber" INT NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS' CHECK (status IN ('IN_PROGRESS', 'SUBMITTED', 'COMPLETED', 'EXPIRED', 'CANCELLED')),
        "startedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "submittedAt" TIMESTAMPTZ NULL,
        "durationSeconds" INT NULL,
        score NUMERIC(10, 2) NULL,
        "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
        CONSTRAINT fk_exam_attempts_exam FOREIGN KEY ("examId") REFERENCES exams("examId") ON DELETE CASCADE,
        CONSTRAINT fk_exam_attempts_user FOREIGN KEY ("userId") REFERENCES lms_user("user_id") ON DELETE CASCADE,
        CONSTRAINT fk_exam_attempts_booking FOREIGN KEY ("bookingId") REFERENCES exam_bookings("bookingId") ON DELETE SET NULL
      );
    `);

    // Create index for efficient lookup by exam and user
    await queryRunner.query(`
      CREATE INDEX idx_exam_attempts_exam_user ON exam_attempts ("examId", "userId");
    `);

    // Create unique index to prevent duplicate attempt numbers for the same exam and user
    await queryRunner.query(`
      CREATE UNIQUE INDEX ux_exam_attempts_exam_user_attempt ON exam_attempts ("examId", "userId", "attemptNumber");
    `);

    // Create index for status filtering
    await queryRunner.query(`
      CREATE INDEX idx_exam_attempts_status ON exam_attempts (status);
    `);

    // Create index for booking lookups
    await queryRunner.query(`
      CREATE INDEX idx_exam_attempts_booking ON exam_attempts ("bookingId");
    `);

    console.log('Created exam_attempts table with indexes and constraints');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop indexes first
    await queryRunner.query(`DROP INDEX IF EXISTS idx_exam_attempts_booking;`);
    await queryRunner.query(`DROP INDEX IF EXISTS idx_exam_attempts_status;`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS ux_exam_attempts_exam_user_attempt;`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS idx_exam_attempts_exam_user;`,
    );

    // Drop table
    await queryRunner.query(`DROP TABLE IF EXISTS exam_attempts;`);

    console.log('Dropped exam_attempts table and all indexes');
  }
}
