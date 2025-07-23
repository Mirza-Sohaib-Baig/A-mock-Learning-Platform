import { MigrationInterface, QueryRunner } from 'typeorm';

export class ChangeUserStatusToNumber1752764032216 implements MigrationInterface {
    name = 'ChangeUserStatusToNumber1752764032216';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // First, update existing string values to numbers
        await queryRunner.query(`
            UPDATE "lms_user" 
            SET "status" = CASE 
                WHEN "status" = 'active' THEN '1'
                WHEN "status" = 'inactive' THEN '0'
                ELSE '1'
            END
        `);
        
        // Then change the column type to integer
        await queryRunner.query(`
            ALTER TABLE "lms_user" 
            ALTER COLUMN "status" TYPE integer USING "status"::integer
        `);
        
        // Set default value to 1 (active)
        await queryRunner.query(`
            ALTER TABLE "lms_user" 
            ALTER COLUMN "status" SET DEFAULT 1
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Change back to string
        await queryRunner.query(`
            ALTER TABLE "lms_user" 
            ALTER COLUMN "status" TYPE varchar(20) USING 
            CASE 
                WHEN "status" = 1 THEN 'active'
                WHEN "status" = 0 THEN 'inactive'
                ELSE 'active'
            END
        `);
        
        // Set default back to 'active'
        await queryRunner.query(`
            ALTER TABLE "lms_user" 
            ALTER COLUMN "status" SET DEFAULT 'active'
        `);
    }
} 