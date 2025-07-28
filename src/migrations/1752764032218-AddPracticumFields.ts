import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPracticumFields1752764032218 implements MigrationInterface {
  name = 'AddPracticumFields1752764032218';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "exams" 
      ADD COLUMN "problem" jsonb,
      ADD COLUMN "rubric" jsonb,
      ADD COLUMN "exam_score" decimal(5,2)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "exams" 
      DROP COLUMN "problem",
      DROP COLUMN "rubric", 
      DROP COLUMN "exam_score"
    `);
  }
} 