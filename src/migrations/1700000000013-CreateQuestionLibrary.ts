import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateQuestionLibrary1754301749653 implements MigrationInterface {
    name = 'CreateQuestionLibrary1754301749653'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create enum types first (with IF NOT EXISTS)
        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "public"."question_library_questiontype_enum" AS ENUM('multiple_choice', 'true_false', 'essay', 'short_answer', 'matching', 'fill_in_the_blank', 'numerical');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "public"."question_library_difficultylevel_enum" AS ENUM('easy', 'medium', 'hard');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "public"."question_library_category_enum" AS ENUM('general', 'science', 'mathematics', 'programming', 'literature', 'history', 'geography', 'physics', 'chemistry', 'biology', 'computer_science', 'business', 'economics', 'psychology', 'sociology', 'other');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Create the table (with IF NOT EXISTS)
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "question_library" (
                "questionId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "questionText" text NOT NULL,
                "questionType" "public"."question_library_questiontype_enum" NOT NULL,
                "difficultyLevel" "public"."question_library_difficultylevel_enum" NOT NULL DEFAULT 'medium',
                "category" "public"."question_library_category_enum" NOT NULL DEFAULT 'general',
                "points" integer NOT NULL DEFAULT '1',
                "options" jsonb,
                "correctAnswer" jsonb,
                "explanation" text,
                "isRequired" boolean NOT NULL DEFAULT false,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdBy" uuid,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_question_library" PRIMARY KEY ("questionId")
            )
        `);

        // Create indexes (with IF NOT EXISTS)
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "IDX_question_library_questionType" ON "question_library" ("questionType")
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "IDX_question_library_difficultyLevel" ON "question_library" ("difficultyLevel")
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "IDX_question_library_category" ON "question_library" ("category")
        `);

        // Add foreign key constraint for createdBy (with IF NOT EXISTS)
        await queryRunner.query(`
            DO $$ BEGIN
                ALTER TABLE "question_library" ADD CONSTRAINT "FK_question_library_createdBy" 
                FOREIGN KEY ("createdBy") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE NO ACTION;
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraint
        await queryRunner.query(`ALTER TABLE "question_library" DROP CONSTRAINT IF EXISTS "FK_question_library_createdBy"`);

        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_category"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_difficultyLevel"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_questionType"`);

        // Drop table
        await queryRunner.query(`DROP TABLE IF EXISTS "question_library"`);

        // Drop enum types
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."question_library_category_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."question_library_difficultylevel_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."question_library_questiontype_enum"`);
    }
}
