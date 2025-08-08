import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateQuestionLibraryTable1753866430000 implements MigrationInterface {
    name = 'CreateQuestionLibraryTable1753866430000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create uuid-ossp extension if it doesn't exist
        await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);

        // Create enums first
        await queryRunner.query(`
            CREATE TYPE "question_library_questiontype_enum" AS ENUM (
                'multiple_choice', 'true_false', 'essay', 'short_answer',
                'matching', 'fill_in_the_blank', 'numerical'
            )
        `);

        await queryRunner.query(`
            CREATE TYPE "question_library_difficultylevel_enum" AS ENUM (
                'easy', 'medium', 'hard'
            )
        `);

        await queryRunner.query(`
            CREATE TYPE "question_library_category_enum" AS ENUM (
                'general', 'science', 'mathematics', 'programming', 'literature',
                'history', 'geography', 'physics', 'chemistry', 'biology',
                'computer_science', 'business', 'economics', 'psychology',
                'sociology', 'other'
            )
        `);

        // Create the question_library table
        await queryRunner.query(`
            CREATE TABLE "question_library" (
                "questionId" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "questionText" text NOT NULL,
                "questionType" "question_library_questiontype_enum" NOT NULL,
                "difficultyLevel" "question_library_difficultylevel_enum" NOT NULL DEFAULT 'medium',
                "category" "question_library_category_enum" NOT NULL DEFAULT 'general',
                "points" integer NOT NULL DEFAULT 1,
                "options" jsonb,
                "correctAnswer" jsonb,
                "explanation" text,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdBy" uuid,
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_question_library" PRIMARY KEY ("questionId")
            )
        `);

        // Create indexes
        await queryRunner.query(`CREATE INDEX "IDX_question_library_questionType" ON "question_library" ("questionType")`);
        await queryRunner.query(`CREATE INDEX "IDX_question_library_difficultyLevel" ON "question_library" ("difficultyLevel")`);
        await queryRunner.query(`CREATE INDEX "IDX_question_library_category" ON "question_library" ("category")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_question_library_category"`);
        await queryRunner.query(`DROP INDEX "IDX_question_library_difficultyLevel"`);
        await queryRunner.query(`DROP INDEX "IDX_question_library_questionType"`);

        // Drop table
        await queryRunner.query(`DROP TABLE "question_library"`);

        // Drop enums
        await queryRunner.query(`DROP TYPE "question_library_category_enum"`);
        await queryRunner.query(`DROP TYPE "question_library_difficultylevel_enum"`);
        await queryRunner.query(`DROP TYPE "question_library_questiontype_enum"`);
    }
} 