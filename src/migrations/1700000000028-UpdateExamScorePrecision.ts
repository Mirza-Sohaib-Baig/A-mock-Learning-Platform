import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateExamScorePrecision1752764032219 implements MigrationInterface {
  name = 'UpdateExamScorePrecision1752764032219';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "exams" 
      ALTER COLUMN "exam_score" TYPE decimal(10,2)
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE "exams" 
      ALTER COLUMN "exam_score" TYPE decimal(5,2)
    `);
  }
} 