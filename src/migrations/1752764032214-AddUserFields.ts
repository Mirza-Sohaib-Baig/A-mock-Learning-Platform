import { MigrationInterface, QueryRunner } from "typeorm";

export class AddUserFields1752764032214 implements MigrationInterface {
    name = 'AddUserFields1752764032214'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add phone number column
        await queryRunner.query(`ALTER TABLE "lms_user" ADD "phone_number" character varying(20)`);
        
        // Add department column
        await queryRunner.query(`ALTER TABLE "lms_user" ADD "department" character varying(100)`);
        
        // Add join date column
        await queryRunner.query(`ALTER TABLE "lms_user" ADD "join_date" timestamp without time zone`);
        
        // Add index on phone number for faster lookups
        await queryRunner.query(`CREATE INDEX "IDX_lms_user_phone_number" ON "lms_user" ("phone_number")`);
        
        // Add index on department for faster lookups
        await queryRunner.query(`CREATE INDEX "IDX_lms_user_department" ON "lms_user" ("department")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX "IDX_lms_user_department"`);
        await queryRunner.query(`DROP INDEX "IDX_lms_user_phone_number"`);
        
        // Drop columns
        await queryRunner.query(`ALTER TABLE "lms_user" DROP COLUMN "join_date"`);
        await queryRunner.query(`ALTER TABLE "lms_user" DROP COLUMN "department"`);
        await queryRunner.query(`ALTER TABLE "lms_user" DROP COLUMN "phone_number"`);
    }
} 