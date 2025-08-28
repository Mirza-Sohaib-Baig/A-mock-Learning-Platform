import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCourseQuizTables1756000000000 implements MigrationInterface {
    name = 'CreateCourseQuizTables1756000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create course_quizzes table
        await queryRunner.query(`
            CREATE TYPE "public"."course_quiz_type_enum" AS ENUM('quiz', 'assignment', 'practice')
        `);

        await queryRunner.query(`
            CREATE TYPE "public"."course_quiz_status_enum" AS ENUM('draft', 'published', 'archived')
        `);

        await queryRunner.query(`
            CREATE TABLE "course_quizzes" (
                "quizId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "courseId" uuid NOT NULL,
                "title" character varying(255) NOT NULL,
                "description" text,
                "quizType" "public"."course_quiz_type_enum" NOT NULL DEFAULT 'quiz',
                "status" "public"."course_quiz_status_enum" NOT NULL DEFAULT 'draft',
                "lessonSlug" character varying(255) NOT NULL,
                "moduleSlug" character varying(255) NOT NULL,
                "order" integer NOT NULL DEFAULT '1',
                "timeLimit" integer NOT NULL DEFAULT '30',
                "maxAttempts" integer NOT NULL DEFAULT '1',
                "passingScore" decimal(5,2) NOT NULL DEFAULT '70.0',
                "totalPoints" integer NOT NULL DEFAULT '0',
                "scormData" jsonb,
                "settings" jsonb,
                "createdBy" uuid NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_course_quizzes" PRIMARY KEY ("quizId")
            )
        `);

        // Create course_quiz_attempts table
        await queryRunner.query(`
            CREATE TYPE "public"."course_quiz_attempt_status_enum" AS ENUM('started', 'in_progress', 'submitted', 'graded', 'cancelled', 'expired')
        `);

        await queryRunner.query(`
            CREATE TABLE "course_quiz_attempts" (
                "attemptId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "quizId" uuid NOT NULL,
                "userId" uuid NOT NULL,
                "attemptNumber" integer NOT NULL DEFAULT '1',
                "status" "public"."course_quiz_attempt_status_enum" NOT NULL DEFAULT 'started',
                "startedAt" TIMESTAMP NOT NULL,
                "submittedAt" TIMESTAMP,
                "gradedAt" TIMESTAMP,
                "score" decimal(5,2),
                "percentage" decimal(5,2),
                "passed" boolean,
                "timeSpent" integer,
                "isLate" boolean NOT NULL DEFAULT false,
                "metadata" jsonb,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_course_quiz_attempts" PRIMARY KEY ("attemptId")
            )
        `);

        // Create course_quiz_question_attempts table
        await queryRunner.query(`
            CREATE TABLE "course_quiz_question_attempts" (
                "questionAttemptId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "attemptId" uuid NOT NULL,
                "questionLibraryId" uuid NOT NULL,
                "order" integer NOT NULL DEFAULT '1',
                "userAnswer" jsonb NOT NULL,
                "isCorrect" boolean,
                "pointsEarned" decimal(5,2) NOT NULL DEFAULT '0',
                "pointsPossible" decimal(5,2) NOT NULL DEFAULT '1',
                "feedback" text,
                "timeSpent" integer,
                "metadata" jsonb,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_course_quiz_question_attempts" PRIMARY KEY ("questionAttemptId")
            )
        `);

        // Create indexes
        await queryRunner.query(`
            CREATE INDEX "IDX_course_quizzes_courseId" ON "course_quizzes" ("courseId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quizzes_lessonSlug" ON "course_quizzes" ("lessonSlug")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quizzes_status" ON "course_quizzes" ("status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quizzes_quizType" ON "course_quizzes" ("quizType")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_attempts_quizId" ON "course_quiz_attempts" ("quizId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_attempts_userId" ON "course_quiz_attempts" ("userId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_attempts_status" ON "course_quiz_attempts" ("status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_attempts_userId_quizId" ON "course_quiz_attempts" ("userId", "quizId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_attempts_startedAt" ON "course_quiz_attempts" ("startedAt")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_question_attempts_attemptId" ON "course_quiz_question_attempts" ("attemptId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_question_attempts_questionLibraryId" ON "course_quiz_question_attempts" ("questionLibraryId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_course_quiz_question_attempts_isCorrect" ON "course_quiz_question_attempts" ("isCorrect")
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "course_quizzes" 
            ADD CONSTRAINT "FK_course_quizzes_courseId" 
            FOREIGN KEY ("courseId") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_quizzes" 
            ADD CONSTRAINT "FK_course_quizzes_createdBy" 
            FOREIGN KEY ("createdBy") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_quiz_attempts" 
            ADD CONSTRAINT "FK_course_quiz_attempts_quizId" 
            FOREIGN KEY ("quizId") REFERENCES "course_quizzes"("quizId") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_quiz_attempts" 
            ADD CONSTRAINT "FK_course_quiz_attempts_userId" 
            FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_quiz_question_attempts" 
            ADD CONSTRAINT "FK_course_quiz_question_attempts_attemptId" 
            FOREIGN KEY ("attemptId") REFERENCES "course_quiz_attempts"("attemptId") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_quiz_question_attempts" 
            ADD CONSTRAINT "FK_course_quiz_question_attempts_questionLibraryId" 
            FOREIGN KEY ("questionLibraryId") REFERENCES "question_library"("questionId") ON DELETE CASCADE ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`ALTER TABLE "course_quiz_question_attempts" DROP CONSTRAINT "FK_course_quiz_question_attempts_questionLibraryId"`);
        await queryRunner.query(`ALTER TABLE "course_quiz_question_attempts" DROP CONSTRAINT "FK_course_quiz_question_attempts_attemptId"`);
        await queryRunner.query(`ALTER TABLE "course_quiz_attempts" DROP CONSTRAINT "FK_course_quiz_attempts_userId"`);
        await queryRunner.query(`ALTER TABLE "course_quiz_attempts" DROP CONSTRAINT "FK_course_quiz_attempts_quizId"`);
        await queryRunner.query(`ALTER TABLE "course_quizzes" DROP CONSTRAINT "FK_course_quizzes_createdBy"`);
        await queryRunner.query(`ALTER TABLE "course_quizzes" DROP CONSTRAINT "FK_course_quizzes_courseId"`);

        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_question_attempts_isCorrect"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_question_attempts_questionLibraryId"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_question_attempts_attemptId"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_attempts_startedAt"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_attempts_userId_quizId"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_attempts_status"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_attempts_userId"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quiz_attempts_quizId"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quizzes_quizType"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quizzes_status"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quizzes_lessonSlug"`);
        await queryRunner.query(`DROP INDEX "IDX_course_quizzes_courseId"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "course_quiz_question_attempts"`);
        await queryRunner.query(`DROP TABLE "course_quiz_attempts"`);
        await queryRunner.query(`DROP TABLE "course_quizzes"`);

        // Drop enums
        await queryRunner.query(`DROP TYPE "public"."course_quiz_attempt_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."course_quiz_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."course_quiz_type_enum"`);
    }
} 