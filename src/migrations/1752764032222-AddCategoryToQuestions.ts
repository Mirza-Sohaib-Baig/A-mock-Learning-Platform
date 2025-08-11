import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCategoryToQuestions1752764032222 implements MigrationInterface {
  name = 'AddCategoryToQuestions1752764032222';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create the enum type first
    await queryRunner.query(`
      CREATE TYPE "public"."question_category_enum" AS ENUM(
        'general', 'science', 'mathematics', 'programming', 'literature', 
        'history', 'geography', 'physics', 'chemistry', 'biology', 
        'computer_science', 'business', 'economics', 'psychology', 
        'sociology', 'other'
      )
    `);

    // Add the column with default value
    await queryRunner.query(`
      ALTER TABLE "exam_questions" 
      ADD COLUMN "category" "public"."question_category_enum" NOT NULL DEFAULT 'general'
    `);

    // Add index
    await queryRunner.query(`
      CREATE INDEX "idx_exam_questions_category" ON "exam_questions" ("category")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX "idx_exam_questions_category"
    `);

    // Drop column
    await queryRunner.query(`
      ALTER TABLE "exam_questions" DROP COLUMN "category"
    `);

    // Drop enum type
    await queryRunner.query(`
      DROP TYPE "public"."question_category_enum"
    `);
  }
} 