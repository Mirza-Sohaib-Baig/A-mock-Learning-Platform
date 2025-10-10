import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOrganizationIdToCourse1760012764641 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add organization_id column to course table
        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD COLUMN "organization_id" uuid
        `);

        // Add foreign key constraint
        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD CONSTRAINT "course_organization_id_fkey" 
            FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE
        `);

        // Add index for better performance
        await queryRunner.query(`
            CREATE INDEX "course_organization_id_idx" ON "course" ("organization_id")
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop index
        await queryRunner.query(`DROP INDEX IF EXISTS "course_organization_id_idx"`);
        
        // Drop foreign key constraint
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "course_organization_id_fkey"`);
        
        // Drop column
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN IF EXISTS "organization_id"`);
    }

}
