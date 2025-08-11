import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddDifficultyLevelToQuestions1752764032220 implements MigrationInterface {
  name = 'AddDifficultyLevelToQuestions1752764032220';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create the enum type first
    await queryRunner.query(`
      CREATE TYPE "public"."exam_questions_difficultylevel_enum" AS ENUM('easy', 'medium', 'hard')
    `);

    // Add the column with default value
    await queryRunner.query(`
      ALTER TABLE "exam_questions" 
      ADD COLUMN "difficultyLevel" "public"."exam_questions_difficultylevel_enum" NOT NULL DEFAULT 'medium'
    `);

    // Add index
    await queryRunner.query(`
      CREATE INDEX "idx_exam_questions_difficulty_level" ON "exam_questions" ("difficultyLevel")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX "idx_exam_questions_difficulty_level"
    `);

    // Drop column
    await queryRunner.query(`
      ALTER TABLE "exam_questions" DROP COLUMN "difficultyLevel"
    `);

    // Drop enum type
    await queryRunner.query(`
      DROP TYPE "public"."exam_questions_difficultylevel_enum"
    `);
  }
} 