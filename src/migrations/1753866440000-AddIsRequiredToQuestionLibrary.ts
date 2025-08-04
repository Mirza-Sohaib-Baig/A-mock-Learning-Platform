import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsRequiredToQuestionLibrary1753866440000 implements MigrationInterface {
    name = 'AddIsRequiredToQuestionLibrary1753866440000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "question_library" ADD "isRequired" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "question_library" DROP COLUMN "isRequired"`);
    }
} 