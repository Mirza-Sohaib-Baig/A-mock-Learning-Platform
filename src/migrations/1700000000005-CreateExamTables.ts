import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateExamTables1754301749659 implements MigrationInterface {
    name = 'CreateExamTables1754301749659'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create exams table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "exams" (
                "examId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying NOT NULL,
                "description" text,
                "examType" character varying NOT NULL DEFAULT 'practicum',
                "maxAttempts" integer NOT NULL DEFAULT 1,
                "courseId" uuid NOT NULL,
                "passingScore" numeric NOT NULL DEFAULT '70',
                "duration" integer NOT NULL,
                "examDate" timestamp without time zone NOT NULL,
                "instructions" text,
                "status" character varying NOT NULL DEFAULT 'draft',
                "publishedAt" timestamp without time zone,
                "scheduledFor" timestamp without time zone,
                "isActive" boolean NOT NULL DEFAULT false,
                "instructorId" uuid NOT NULL,
                "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                "problem" jsonb,
                "rubric" jsonb,
                "exam_score" numeric,
                "examCategory" character varying NOT NULL DEFAULT 'quiz',
                "examScore" integer DEFAULT 100,
                CONSTRAINT "PK_exams_id" PRIMARY KEY ("examId")
            )
        `);

        // Create exam_instances table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "exam_instances" (
                "instanceId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "examId" uuid NOT NULL,
                "userId" uuid NOT NULL,
                "attemptNumber" integer NOT NULL DEFAULT 1,
                "status" character varying NOT NULL DEFAULT 'started',
                "startedAt" timestamp without time zone NOT NULL,
                "submittedAt" timestamp without time zone,
                "gradedAt" timestamp without time zone,
                "score" numeric,
                "percentage" numeric,
                "passed" boolean,
                "answers" jsonb,
                "grading" jsonb,
                "feedback" text,
                "timeSpent" integer,
                "isLate" boolean NOT NULL DEFAULT false,
                "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_exam_instances_id" PRIMARY KEY ("instanceId")
            )
        `);

        // Create exam_questions table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "exam_questions" (
                "questionId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "examId" uuid NOT NULL,
                "order" integer NOT NULL DEFAULT 1,
                "points" integer NOT NULL DEFAULT 1,
                "questionLibraryId" uuid,
                "difficultyLevel" character varying NOT NULL DEFAULT 'medium',
                "category" character varying NOT NULL DEFAULT 'general',
                CONSTRAINT "PK_exam_questions_id" PRIMARY KEY ("questionId")
            )
        `);

        // Create exam_rubrics table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "exam_rubrics" (
                "rubricId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "examId" uuid NOT NULL,
                "title" character varying NOT NULL,
                "description" text,
                "criteria" jsonb NOT NULL,
                "instructions" text,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_exam_rubrics_id" PRIMARY KEY ("rubricId")
            )
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_course" ON "exams" ("courseId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_instructor" ON "exams" ("instructorId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_status" ON "exams" ("status")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_type" ON "exams" ("examType")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_category" ON "exams" ("examCategory")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_active" ON "exams" ("isActive")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exams_date" ON "exams" ("examDate")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_instances_exam" ON "exam_instances" ("examId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_instances_user" ON "exam_instances" ("userId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_instances_status" ON "exam_instances" ("status")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_instances_attempt" ON "exam_instances" ("attemptNumber")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_instances_started" ON "exam_instances" ("startedAt")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_questions_exam" ON "exam_questions" ("examId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_questions_order" ON "exam_questions" ("order")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_questions_library" ON "exam_questions" ("questionLibraryId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_questions_difficulty" ON "exam_questions" ("difficultyLevel")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_questions_category" ON "exam_questions" ("category")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_rubrics_exam" ON "exam_rubrics" ("examId")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_exam_rubrics_active" ON "exam_rubrics" ("isActive")`);

        // Note: Foreign key constraints will be added in a separate migration
        // after ensuring all referenced tables exist and data is consistent
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_rubrics_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_rubrics_exam"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_questions_category"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_questions_difficulty"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_questions_library"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_questions_order"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_questions_exam"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_instances_started"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_instances_attempt"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_instances_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_instances_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exam_instances_exam"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_date"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_category"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_type"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_instructor"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_exams_course"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE IF EXISTS "exam_rubrics"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "exam_questions"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "exam_instances"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "exams"`);
    }
}
