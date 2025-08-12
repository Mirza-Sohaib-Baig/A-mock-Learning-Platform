import { MigrationInterface, QueryRunner } from "typeorm";

export class AddExamScore1754054962285 implements MigrationInterface {
    name = 'AddExamScore1754054962285'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "exams" 
            ADD COLUMN "examScore" INTEGER DEFAULT 100
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "exams" 
            DROP COLUMN "examScore"
        `);
    }

}
