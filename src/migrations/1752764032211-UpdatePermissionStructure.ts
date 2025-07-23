import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatePermissionStructure1752764032211 implements MigrationInterface {
    name = 'UpdatePermissionStructure1752764032211'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add new columns to permissions table
        await queryRunner.query(`ALTER TABLE "permission" ADD "module" character varying NOT NULL DEFAULT 'User'`);
        await queryRunner.query(`ALTER TABLE "permission" ADD "function" character varying NOT NULL DEFAULT 'Account'`);
        await queryRunner.query(`ALTER TABLE "permission" ADD "action" character varying NOT NULL DEFAULT 'View'`);
        await queryRunner.query(`ALTER TABLE "permission" ADD "isActive" boolean NOT NULL DEFAULT true`);

        // Update existing permissions to have proper module structure
        await queryRunner.query(`
            UPDATE "permission" 
            SET 
                "module" = CASE 
                    WHEN "name" LIKE 'user%' OR "name" LIKE 'User%' THEN 'User'
                    WHEN "name" LIKE 'course%' OR "name" LIKE 'Course%' THEN 'Course'
                    WHEN "name" LIKE 'role%' OR "name" LIKE 'Role%' THEN 'User'
                    WHEN "name" LIKE 'permission%' OR "name" LIKE 'Permission%' THEN 'User'
                    ELSE 'User'
                END,
                "function" = CASE 
                    WHEN "name" LIKE '%account%' OR "name" LIKE '%Account%' THEN 'Account'
                    WHEN "name" LIKE '%role%' OR "name" LIKE '%Role%' THEN 'Roles'
                    WHEN "name" LIKE '%profile%' OR "name" LIKE '%Profile%' THEN 'Profile'
                    WHEN "name" LIKE '%course%' OR "name" LIKE '%Course%' THEN 'Courses'
                    ELSE 'Account'
                END,
                "action" = CASE 
                    WHEN "name" LIKE '%create%' OR "name" LIKE '%Create%' THEN 'Create'
                    WHEN "name" LIKE '%edit%' OR "name" LIKE '%Edit%' OR "name" LIKE '%update%' OR "name" LIKE '%Update%' THEN 'Edit'
                    WHEN "name" LIKE '%view%' OR "name" LIKE '%View%' OR "name" LIKE '%read%' OR "name" LIKE '%Read%' THEN 'View'
                    ELSE 'View'
                END
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove the new columns
        await queryRunner.query(`ALTER TABLE "permission" DROP COLUMN "isActive"`);
        await queryRunner.query(`ALTER TABLE "permission" DROP COLUMN "action"`);
        await queryRunner.query(`ALTER TABLE "permission" DROP COLUMN "function"`);
        await queryRunner.query(`ALTER TABLE "permission" DROP COLUMN "module"`);
    }
} 