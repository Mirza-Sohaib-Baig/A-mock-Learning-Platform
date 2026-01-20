import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateExternalAssessmentTables1770000000008
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create RQ External Assessment Response table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_external_assessment_response" (
                "response_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "assessment_id" uuid NOT NULL,
                "external_user_id" uuid NOT NULL,
                "started_at" timestamp without time zone DEFAULT now(),
                "submitted_at" timestamp without time zone,
                "status" character varying(50) DEFAULT 'in_progress',
                "career_stage" character varying(50),
                "domain_scores" jsonb,
                "overall_resilience_index" decimal(5,2),
                "current_question_index" integer DEFAULT 0,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_external_assessment_response_pkey" PRIMARY KEY ("response_id")
            )
        `);

    // Create indexes for RQ External Assessment Response
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_external_response_assessment_id_idx" ON "rq_external_assessment_response" ("assessment_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_external_response_external_user_id_idx" ON "rq_external_assessment_response" ("external_user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_external_response_status_idx" ON "rq_external_assessment_response" ("status")`,
    );

    // Create RQ External Assessment Answer table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_external_assessment_answer" (
                "answer_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "response_id" uuid NOT NULL,
                "question_id" uuid NOT NULL,
                "answer_value" jsonb NOT NULL,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_external_assessment_answer_pkey" PRIMARY KEY ("answer_id")
            )
        `);

    // Create indexes for RQ External Assessment Answer
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_external_answer_response_id_idx" ON "rq_external_assessment_answer" ("response_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_external_answer_question_id_idx" ON "rq_external_assessment_answer" ("question_id")`,
    );

    // Add foreign key constraints
    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_external_response_assessment_id_fkey'
                    AND table_name = 'rq_external_assessment_response'
                ) THEN
                    ALTER TABLE "rq_external_assessment_response"
                    ADD CONSTRAINT "rq_external_response_assessment_id_fkey"
                    FOREIGN KEY ("assessment_id") REFERENCES "rq_resilience_assessment" ("assessment_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_external_response_external_user_id_fkey'
                    AND table_name = 'rq_external_assessment_response'
                ) THEN
                    ALTER TABLE "rq_external_assessment_response"
                    ADD CONSTRAINT "rq_external_response_external_user_id_fkey"
                    FOREIGN KEY ("external_user_id") REFERENCES "email_access_code" ("id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_external_answer_response_id_fkey'
                    AND table_name = 'rq_external_assessment_answer'
                ) THEN
                    ALTER TABLE "rq_external_assessment_answer"
                    ADD CONSTRAINT "rq_external_answer_response_id_fkey"
                    FOREIGN KEY ("response_id") REFERENCES "rq_external_assessment_response" ("response_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_external_answer_question_id_fkey'
                    AND table_name = 'rq_external_assessment_answer'
                ) THEN
                    ALTER TABLE "rq_external_assessment_answer"
                    ADD CONSTRAINT "rq_external_answer_question_id_fkey"
                    FOREIGN KEY ("question_id") REFERENCES "rq_assessment_question" ("question_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "rq_external_assessment_answer" DROP CONSTRAINT IF EXISTS "rq_external_answer_question_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_external_assessment_answer" DROP CONSTRAINT IF EXISTS "rq_external_answer_response_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_external_assessment_response" DROP CONSTRAINT IF EXISTS "rq_external_response_external_user_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_external_assessment_response" DROP CONSTRAINT IF EXISTS "rq_external_response_assessment_id_fkey"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_external_answer_question_id_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_external_answer_response_id_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_external_response_status_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_external_response_external_user_id_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "rq_external_response_assessment_id_idx"`,
    );

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_external_assessment_answer"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_external_assessment_response"`);
  }
}

