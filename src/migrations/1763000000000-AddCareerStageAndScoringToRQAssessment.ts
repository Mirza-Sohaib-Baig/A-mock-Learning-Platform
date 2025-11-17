import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCareerStageAndScoringToRQAssessment1763000000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add career stage to response table
        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            ADD COLUMN IF NOT EXISTS "career_stage" character varying(50);
        `);

        // Add scoring fields to response table
        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            ADD COLUMN IF NOT EXISTS "domain_scores" jsonb;
        `);

        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            ADD COLUMN IF NOT EXISTS "overall_resilience_index" decimal(5,2);
        `);

        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            ADD COLUMN IF NOT EXISTS "current_question_index" integer DEFAULT 0;
        `);

        // Add overview/description field to assessment table for RQ model description
        await queryRunner.query(`
            ALTER TABLE "rq_resilience_assessment"
            ADD COLUMN IF NOT EXISTS "overview" text;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            DROP COLUMN IF EXISTS "career_stage";
        `);

        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            DROP COLUMN IF EXISTS "domain_scores";
        `);

        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            DROP COLUMN IF EXISTS "overall_resilience_index";
        `);

        await queryRunner.query(`
            ALTER TABLE "rq_assessment_response"
            DROP COLUMN IF EXISTS "current_question_index";
        `);

        await queryRunner.query(`
            ALTER TABLE "rq_resilience_assessment"
            DROP COLUMN IF EXISTS "overview";
        `);
    }
}

