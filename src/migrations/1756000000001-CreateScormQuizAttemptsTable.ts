import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateScormQuizAttemptsTable1756000000001 implements MigrationInterface {
    name = 'CreateScormQuizAttemptsTable1756000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create scorm_quiz_attempts table
        await queryRunner.query(`
            CREATE TYPE "public"."scorm_quiz_attempt_status_enum" AS ENUM('started', 'in_progress', 'completed', 'failed', 'cancelled')
        `);

        await queryRunner.query(`
            CREATE TABLE "scorm_quiz_attempts" (
                "attemptId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "courseId" uuid NOT NULL,
                "userId" uuid NOT NULL,
                "lessonSlug" character varying(255) NOT NULL,
                "moduleSlug" character varying(255) NOT NULL,
                "quizTitle" character varying(255) NOT NULL,
                "scoId" character varying(255) NOT NULL,
                "attemptNumber" integer NOT NULL DEFAULT '1',
                "status" "public"."scorm_quiz_attempt_status_enum" NOT NULL DEFAULT 'started',
                "startedAt" TIMESTAMP NOT NULL,
                "completedAt" TIMESTAMP,
                "score" decimal(5,2),
                "completionThreshold" decimal(5,2),
                "passed" boolean,
                "timeSpent" integer,
                "scormData" jsonb,
                "userResponses" jsonb,
                "metadata" jsonb,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_scorm_quiz_attempts" PRIMARY KEY ("attemptId")
            )
        `);

        // Create indexes
        await queryRunner.query(`
            CREATE INDEX "IDX_scorm_quiz_attempts_courseId" ON "scorm_quiz_attempts" ("courseId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_scorm_quiz_attempts_userId" ON "scorm_quiz_attempts" ("userId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_scorm_quiz_attempts_lessonSlug" ON "scorm_quiz_attempts" ("lessonSlug")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_scorm_quiz_attempts_status" ON "scorm_quiz_attempts" ("status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_scorm_quiz_attempts_userId_courseId_lessonSlug" ON "scorm_quiz_attempts" ("userId", "courseId", "lessonSlug")
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "scorm_quiz_attempts" 
            ADD CONSTRAINT "FK_scorm_quiz_attempts_courseId" 
            FOREIGN KEY ("courseId") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "scorm_quiz_attempts" 
            ADD CONSTRAINT "FK_scorm_quiz_attempts_userId" 
            FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`ALTER TABLE "scorm_quiz_attempts" DROP CONSTRAINT "FK_scorm_quiz_attempts_userId"`);
        await queryRunner.query(`ALTER TABLE "scorm_quiz_attempts" DROP CONSTRAINT "FK_scorm_quiz_attempts_courseId"`);

        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_scorm_quiz_attempts_userId_courseId_lessonSlug"`);
        await queryRunner.query(`DROP INDEX "IDX_scorm_quiz_attempts_status"`);
        await queryRunner.query(`DROP INDEX "IDX_scorm_quiz_attempts_lessonSlug"`);
        await queryRunner.query(`DROP INDEX "IDX_scorm_quiz_attempts_userId"`);
        await queryRunner.query(`DROP INDEX "IDX_scorm_quiz_attempts_courseId"`);

        // Drop table
        await queryRunner.query(`DROP TABLE "scorm_quiz_attempts"`);

        // Drop enum
        await queryRunner.query(`DROP TYPE "public"."scorm_quiz_attempt_status_enum"`);
    }
} 