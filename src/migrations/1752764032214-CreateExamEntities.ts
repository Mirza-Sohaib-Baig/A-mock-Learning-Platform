import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateExamEntities1752764032214 implements MigrationInterface {
    name = 'CreateExamEntities1752764032214'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create exam_types enum
        await queryRunner.query(`
            CREATE TYPE "public"."exam_type_enum" AS ENUM('practicum', 'proctored', 'practice_assignment')
        `);

        // Create exam_status enum
        await queryRunner.query(`
            CREATE TYPE "public"."exam_status_enum" AS ENUM('draft', 'published', 'scheduled', 'archived')
        `);

        // Create question_type enum
        await queryRunner.query(`
            CREATE TYPE "public"."question_type_enum" AS ENUM('multiple_choice', 'true_false', 'essay', 'short_answer', 'matching', 'fill_in_the_blank', 'numerical')
        `);

        // Create difficulty_level enum
        await queryRunner.query(`
            CREATE TYPE "public"."difficulty_level_enum" AS ENUM('easy', 'medium', 'hard')
        `);

        // Create exams table
        await queryRunner.query(`
            CREATE TABLE "exams" (
                "examId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying(255) NOT NULL,
                "description" text,
                "examType" "public"."exam_type_enum" NOT NULL DEFAULT 'practicum',
                "maxAttempts" integer NOT NULL DEFAULT '1',
                "courseId" uuid NOT NULL,
                "passingScore" decimal(5,2) NOT NULL DEFAULT '70.0',
                "duration" integer NOT NULL,
                "examDate" TIMESTAMP NOT NULL,
                "instructions" text,
                "status" "public"."exam_status_enum" NOT NULL DEFAULT 'draft',
                "publishedAt" TIMESTAMP,
                "scheduledFor" TIMESTAMP,
                "isActive" boolean NOT NULL DEFAULT false,
                "instructorId" uuid NOT NULL,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_exams_title" UNIQUE ("title"),
                CONSTRAINT "PK_exams" PRIMARY KEY ("examId")
            )
        `);

        // Create exam_questions table
        await queryRunner.query(`
            CREATE TABLE "exam_questions" (
                "questionId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "examId" uuid NOT NULL,
                "questionText" text NOT NULL,
                "questionType" "public"."question_type_enum" NOT NULL,
                "difficultyLevel" "public"."difficulty_level_enum" NOT NULL DEFAULT 'medium',
                "order" integer NOT NULL DEFAULT '1',
                "options" jsonb,
                "correctAnswer" jsonb,
                "explanation" text,
                "isRequired" boolean NOT NULL DEFAULT false,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_exam_questions" PRIMARY KEY ("questionId")
            )
        `);

        // Create exam_rubrics table
        await queryRunner.query(`
            CREATE TABLE "exam_rubrics" (
                "rubricId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "examId" uuid NOT NULL,
                "title" character varying(255) NOT NULL,
                "description" text,
                "criteria" jsonb NOT NULL,
                "instructions" text,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_exam_rubrics" PRIMARY KEY ("rubricId")
            )
        `);

        // Create indexes
        await queryRunner.query(`
            CREATE INDEX "IDX_exams_title" ON "exams" ("title")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exams_courseId" ON "exams" ("courseId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exams_instructorId" ON "exams" ("instructorId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exams_status" ON "exams" ("status")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exams_examType" ON "exams" ("examType")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exam_questions_examId" ON "exam_questions" ("examId")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exam_questions_questionType" ON "exam_questions" ("questionType")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exam_questions_difficultyLevel" ON "exam_questions" ("difficultyLevel")
        `);

        await queryRunner.query(`
            CREATE INDEX "IDX_exam_rubrics_examId" ON "exam_rubrics" ("examId")
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "exam_questions" ADD CONSTRAINT "FK_exam_questions_exam" 
            FOREIGN KEY ("examId") REFERENCES "exams"("examId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "exam_rubrics" ADD CONSTRAINT "FK_exam_rubrics_exam" 
            FOREIGN KEY ("examId") REFERENCES "exams"("examId") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`ALTER TABLE "exam_rubrics" DROP CONSTRAINT "FK_exam_rubrics_exam"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP CONSTRAINT "FK_exam_questions_exam"`);

        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_exam_rubrics_examId"`);
        await queryRunner.query(`DROP INDEX "IDX_exam_questions_difficultyLevel"`);
        await queryRunner.query(`DROP INDEX "IDX_exam_questions_questionType"`);
        await queryRunner.query(`DROP INDEX "IDX_exam_questions_examId"`);
        await queryRunner.query(`DROP INDEX "IDX_exams_examType"`);
        await queryRunner.query(`DROP INDEX "IDX_exams_status"`);
        await queryRunner.query(`DROP INDEX "IDX_exams_instructorId"`);
        await queryRunner.query(`DROP INDEX "IDX_exams_courseId"`);
        await queryRunner.query(`DROP INDEX "IDX_exams_title"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE "exam_rubrics"`);
        await queryRunner.query(`DROP TABLE "exam_questions"`);
        await queryRunner.query(`DROP TABLE "exams"`);

        // Drop enums
        await queryRunner.query(`DROP TYPE "public"."difficulty_level_enum"`);
        await queryRunner.query(`DROP TYPE "public"."question_type_enum"`);
        await queryRunner.query(`DROP TYPE "public"."exam_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."exam_type_enum"`);
    }
} 