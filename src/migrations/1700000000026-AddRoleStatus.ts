import { MigrationInterface, QueryRunner } from "typeorm";

export class AddRoleStatus1752764032217 implements MigrationInterface {
    name = 'AddRoleStatus1752764032217'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if role table exists (singular, as per existing migrations)
        const tableExists = await queryRunner.hasTable('role');
        
        if (tableExists) {
            // Add status column to existing role table
            await queryRunner.query(`
                ALTER TABLE "role" 
                ADD COLUMN IF NOT EXISTS "status" boolean NOT NULL DEFAULT true
            `);

            // Add index for status column
            await queryRunner.query(`
                CREATE INDEX IF NOT EXISTS "IDX_role_status" ON "role" ("status")
            `);

            // Add description column if it doesn't exist
            await queryRunner.query(`
                ALTER TABLE "role" 
                ADD COLUMN IF NOT EXISTS "description" text
            `);

            // Add unique constraint on name if it doesn't exist
            await queryRunner.query(`
                ALTER TABLE "role" 
                ADD CONSTRAINT IF NOT EXISTS "UQ_role_name" UNIQUE ("name")
            `);
        } else {
            // Create the roles table (plural, as per entity definition)
            await queryRunner.query(`
                CREATE TABLE "roles" (
                    "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                    "name" character varying(255) NOT NULL,
                    "description" text,
                    "status" boolean NOT NULL DEFAULT true,
                    "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                    "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                    CONSTRAINT "UQ_roles_name" UNIQUE ("name"),
                    CONSTRAINT "PK_roles" PRIMARY KEY ("id")
                )
            `);

            // Create indexes
            await queryRunner.query(`
                CREATE INDEX "IDX_roles_name" ON "roles" ("name")
            `);

            await queryRunner.query(`
                CREATE INDEX "IDX_roles_status" ON "roles" ("status")
            `);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop index
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_role_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_roles_status"`);

        // Drop status column
        await queryRunner.query(`
            ALTER TABLE "role" 
            DROP COLUMN IF EXISTS "status"
        `);

        await queryRunner.query(`
            ALTER TABLE "roles" 
            DROP COLUMN IF EXISTS "status"
        `);

        // Drop description column
        await queryRunner.query(`
            ALTER TABLE "role" 
            DROP COLUMN IF EXISTS "description"
        `);

        await queryRunner.query(`
            ALTER TABLE "roles" 
            DROP COLUMN IF EXISTS "description"
        `);
    }
} 