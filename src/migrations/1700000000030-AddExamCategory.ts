import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddExamCategory1752764032221 implements MigrationInterface {
  name = 'AddExamCategory1752764032221';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TYPE "public"."exam_category_enum" AS ENUM('final', 'midterm', 'quiz', 'assignment', 'practical', 'project', 'homework')
    `);
    
    await queryRunner.query(`
      ALTER TABLE "exams"
      ADD COLUMN "examCategory" "public"."exam_category_enum" NOT NULL DEFAULT 'quiz'
    `);
    
    await queryRunner.query(`
      CREATE INDEX "idx_exams_exam_category" ON "exams" ("examCategory")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DROP INDEX "idx_exams_exam_category"
    `);
    
    await queryRunner.query(`
      ALTER TABLE "exams" DROP COLUMN "examCategory"
    `);
    
    await queryRunner.query(`
      DROP TYPE "public"."exam_category_enum"
    `);
  }
} 