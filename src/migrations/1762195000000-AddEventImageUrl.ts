import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEventImageUrl1762195000000 implements MigrationInterface {
    name = 'AddEventImageUrl1762195000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" ADD COLUMN "image_url" character varying(500)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "image_url"`);
    }
}

