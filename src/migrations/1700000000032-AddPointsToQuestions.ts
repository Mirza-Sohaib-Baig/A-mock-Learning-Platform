import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPointsToQuestions1752764032223 implements MigrationInterface {
  name = 'AddPointsToQuestions1752764032223';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add the points column with default value
    await queryRunner.query(`
      ALTER TABLE "exam_questions" 
      ADD COLUMN "points" integer NOT NULL DEFAULT 1
    `);

    // Add index for better performance
    await queryRunner.query(`
      CREATE INDEX "idx_exam_questions_points" ON "exam_questions" ("points")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop index
    await queryRunner.query(`
      DROP INDEX "idx_exam_questions_points"
    `);

    // Drop column
    await queryRunner.query(`
      ALTER TABLE "exam_questions" DROP COLUMN "points"
    `);
  }
} 