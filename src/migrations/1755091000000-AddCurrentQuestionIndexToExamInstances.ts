import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCurrentQuestionIndexToExamInstances1755091000000 implements MigrationInterface {
    name = 'AddCurrentQuestionIndexToExamInstances1755091000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if the column already exists to avoid errors
        const columnExists = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'exam_instances' 
            AND column_name = 'currentQuestionIndex'
        `);

        if (columnExists.length === 0) {
            // Add currentQuestionIndex column to exam_instances table
            await queryRunner.query(`
                ALTER TABLE "exam_instances" 
                ADD COLUMN "currentQuestionIndex" integer DEFAULT 1
            `);

            // Create index on currentQuestionIndex for performance
            await queryRunner.query(`
                CREATE INDEX "IDX_exam_instances_currentQuestionIndex" 
                ON "exam_instances" ("currentQuestionIndex")
            `);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Check if the index exists before dropping
        const indexExists = await queryRunner.query(`
            SELECT indexname 
            FROM pg_indexes 
            WHERE tablename = 'exam_instances' 
            AND indexname = 'IDX_exam_instances_currentQuestionIndex'
        `);

        if (indexExists.length > 0) {
            await queryRunner.query(`DROP INDEX "public"."IDX_exam_instances_currentQuestionIndex"`);
        }

        // Check if the column exists before dropping
        const columnExists = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'exam_instances' 
            AND column_name = 'currentQuestionIndex'
        `);

        if (columnExists.length > 0) {
            await queryRunner.query(`ALTER TABLE "exam_instances" DROP COLUMN "currentQuestionIndex"`);
        }
    }
}

