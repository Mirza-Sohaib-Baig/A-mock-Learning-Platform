import { MigrationInterface, QueryRunner } from "typeorm";

export class MoveDataToQuestionLibrary1753866500000 implements MigrationInterface {
    name = 'MoveDataToQuestionLibrary1753866500000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Step 1: Move existing exam_questions data to question_library
        console.log('Moving existing exam_questions data to question_library...');
        
        await queryRunner.query(`
            INSERT INTO question_library (
                "questionId", "questionText", "questionType", "difficultyLevel", 
                "category", "points", "options", "correctAnswer", "explanation", 
                "isRequired", "isActive", "createdAt", "updatedAt"
            )
            SELECT 
                "questionId", "questionText", 
                "questionType"::text::question_library_questiontype_enum, 
                "difficultyLevel"::text::question_library_difficultylevel_enum, 
                "category"::text::question_library_category_enum, 
                "points", "options", "correctAnswer", "explanation", 
                "isRequired", "isActive", "createdAt", "updatedAt"
            FROM exam_questions
            WHERE "questionLibraryId" IS NULL
        `);

        // Step 2: Update exam_questions to link to question_library
        await queryRunner.query(`
            UPDATE exam_questions 
            SET "questionLibraryId" = "questionId"
            WHERE "questionLibraryId" IS NULL
        `);

        // Step 3: Remove columns from exam_questions to make it a pivot table
        // Keep only: questionId, examId, questionLibraryId, order, points
        
        // First, drop foreign key constraints
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP CONSTRAINT IF EXISTS "FK_f7526fc85762afb5794ecd400bf"`);
        
        // Drop columns that are now in question_library
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "questionText"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "questionType"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "difficultyLevel"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "category"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "options"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "correctAnswer"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "explanation"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "isRequired"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "isActive"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "createdAt"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN IF EXISTS "updatedAt"`);
        
        // Add back the foreign key constraint
        await queryRunner.query(`
            ALTER TABLE "exam_questions" 
            ADD CONSTRAINT "FK_f7526fc85762afb5794ecd400bf" 
            FOREIGN KEY ("questionLibraryId") 
            REFERENCES "question_library"("questionId") 
            ON DELETE SET NULL ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // This is a complex migration, rollback would require recreating the original structure
        // For now, we'll just log that rollback is not supported
        console.log('Rollback not supported for this migration. Manual intervention required.');
    }
} 