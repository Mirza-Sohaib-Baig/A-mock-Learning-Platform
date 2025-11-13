import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateRQAssessmentOrganizationTable1763100000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create junction table for many-to-many relationship
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_assessment_organization" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "assessment_id" uuid NOT NULL,
                "organization_id" uuid NOT NULL,
                "created_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_assessment_organization_pkey" PRIMARY KEY ("id")
            )
        `);

        // Create unique index to prevent duplicate assignments
        await queryRunner.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS "rq_assessment_org_unique_idx" 
            ON "rq_assessment_organization" ("assessment_id", "organization_id")
        `);

        // Create indexes for performance
        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "rq_assessment_org_assessment_id_idx" 
            ON "rq_assessment_organization" ("assessment_id")
        `);

        await queryRunner.query(`
            CREATE INDEX IF NOT EXISTS "rq_assessment_org_organization_id_idx" 
            ON "rq_assessment_organization" ("organization_id")
        `);

        // Add foreign key constraints
        await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_assessment_org_assessment_id_fkey'
                    AND table_name = 'rq_assessment_organization'
                ) THEN
                    ALTER TABLE "rq_assessment_organization"
                    ADD CONSTRAINT "rq_assessment_org_assessment_id_fkey"
                    FOREIGN KEY ("assessment_id") REFERENCES "rq_resilience_assessment" ("assessment_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

        await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_assessment_org_organization_id_fkey'
                    AND table_name = 'rq_assessment_organization'
                ) THEN
                    ALTER TABLE "rq_assessment_organization"
                    ADD CONSTRAINT "rq_assessment_org_organization_id_fkey"
                    FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

        // Migrate existing organizationId data to the new table
        await queryRunner.query(`
            INSERT INTO "rq_assessment_organization" ("assessment_id", "organization_id")
            SELECT "assessment_id", "organization_id"
            FROM "rq_resilience_assessment"
            WHERE "organization_id" IS NOT NULL
            ON CONFLICT ("assessment_id", "organization_id") DO NOTHING
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "rq_assessment_organization" 
            DROP CONSTRAINT IF EXISTS "rq_assessment_org_organization_id_fkey"
        `);
        await queryRunner.query(`
            ALTER TABLE "rq_assessment_organization" 
            DROP CONSTRAINT IF EXISTS "rq_assessment_org_assessment_id_fkey"
        `);

        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "rq_assessment_org_organization_id_idx"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "rq_assessment_org_assessment_id_idx"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "rq_assessment_org_unique_idx"`);

        // Drop table
        await queryRunner.query(`DROP TABLE IF EXISTS "rq_assessment_organization"`);
    }
}

