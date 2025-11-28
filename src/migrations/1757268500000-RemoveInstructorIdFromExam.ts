import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveInstructorIdFromExam1757268500000
  implements MigrationInterface
{
  name = 'RemoveInstructorIdFromExam1757268500000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if instructor_id column exists, if yes remove it
    const hasInstructorId = await queryRunner.hasColumn(
      'exams',
      'instructor_id',
    );
    if (hasInstructorId) {
      await queryRunner.query(
        `ALTER TABLE "exams" DROP CONSTRAINT "FK_exam_instructor_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "exams" DROP COLUMN "instructor_id"`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "exams" ADD "instructor_id" uuid`);
    await queryRunner.query(
      `ALTER TABLE "exams" ADD CONSTRAINT "FK_exam_instructor_id" FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }
}
