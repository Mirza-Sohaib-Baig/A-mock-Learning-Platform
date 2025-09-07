import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCreatedByToExam1757267500000 implements MigrationInterface {
    name = 'AddCreatedByToExam1757267500000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "exams" ADD "created_by" uuid`);
        await queryRunner.query(`ALTER TABLE "exams" ADD CONSTRAINT "FK_exam_created_by" FOREIGN KEY ("created_by") REFERENCES "lms_user"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "exams" DROP CONSTRAINT "FK_exam_created_by"`);
        await queryRunner.query(`ALTER TABLE "exams" DROP COLUMN "created_by"`);
    }
}
