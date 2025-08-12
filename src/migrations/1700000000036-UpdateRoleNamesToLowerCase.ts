import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateRoleNamesToLowerCase1753962042379 implements MigrationInterface {
    name = 'UpdateRoleNamesToLowerCase1753962042379'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            UPDATE role
            SET "name" = LOWER("name")
            WHERE "name" IS NOT NULL;
          `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            UPDATE role
            SET "name" = INITCAP("name")
            WHERE "name" IS NOT NULL;
          `);
    }

}
