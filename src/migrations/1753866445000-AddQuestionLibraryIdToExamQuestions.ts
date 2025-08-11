import { MigrationInterface, QueryRunner } from "typeorm";

export class AddQuestionLibraryIdToExamQuestions1753866445000 implements MigrationInterface {
    name = 'AddQuestionLibraryIdToExamQuestions1753866445000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add questionLibraryId column to exam_questions table
        await queryRunner.query(`ALTER TABLE "exam_questions" ADD "questionLibraryId" uuid`);

        // Add index for better performance
        await queryRunner.query(`CREATE INDEX "IDX_exam_questions_questionLibraryId" ON "exam_questions" ("questionLibraryId")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop index
        await queryRunner.query(`DROP INDEX "IDX_exam_questions_questionLibraryId"`);

        // Drop column
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN "questionLibraryId"`);
    }
} 