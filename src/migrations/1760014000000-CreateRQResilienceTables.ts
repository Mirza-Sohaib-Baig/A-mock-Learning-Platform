import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateRQResilienceTables1760014000000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create RQ Resilience Assessment table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_resilience_assessment" (
                "assessment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "title" character varying(255) NOT NULL,
                "description" text,
                "instructions" text,
                "course_id" uuid,
                "organization_id" uuid,
                "created_by" uuid,
                "status" character varying(50) DEFAULT 'draft',
                "published_at" timestamp without time zone,
                "is_active" boolean DEFAULT true,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_resilience_assessment_pkey" PRIMARY KEY ("assessment_id")
            )
        `);

    // Create indexes for RQ Resilience Assessment
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_assessment_course_id_idx" ON "rq_resilience_assessment" ("course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_assessment_org_id_idx" ON "rq_resilience_assessment" ("organization_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_assessment_status_idx" ON "rq_resilience_assessment" ("status")`,
    );

    // Create RQ Assessment Section table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_assessment_section" (
                "section_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "assessment_id" uuid NOT NULL,
                "title" character varying(255) NOT NULL,
                "description" text,
                "order" integer NOT NULL DEFAULT 1,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_assessment_section_pkey" PRIMARY KEY ("section_id")
            )
        `);

    // Create indexes for RQ Assessment Section
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_section_assessment_id_idx" ON "rq_assessment_section" ("assessment_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_section_order_idx" ON "rq_assessment_section" ("order")`,
    );

    // Create RQ Assessment Question table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_assessment_question" (
                "question_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "section_id" uuid NOT NULL,
                "question_text" text NOT NULL,
                "question_type" character varying(50) NOT NULL,
                "order" integer NOT NULL DEFAULT 1,
                "is_required" boolean DEFAULT true,
                "options" jsonb,
                "settings" jsonb,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_assessment_question_pkey" PRIMARY KEY ("question_id")
            )
        `);

    // Create indexes for RQ Assessment Question
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_question_section_id_idx" ON "rq_assessment_question" ("section_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_question_order_idx" ON "rq_assessment_question" ("order")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_question_type_idx" ON "rq_assessment_question" ("question_type")`,
    );

    // Create RQ Assessment Response table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_assessment_response" (
                "response_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "assessment_id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "started_at" timestamp without time zone DEFAULT now(),
                "submitted_at" timestamp without time zone,
                "status" character varying(50) DEFAULT 'in_progress',
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_assessment_response_pkey" PRIMARY KEY ("response_id")
            )
        `);

    // Create indexes for RQ Assessment Response
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_response_assessment_id_idx" ON "rq_assessment_response" ("assessment_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_response_user_id_idx" ON "rq_assessment_response" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_response_status_idx" ON "rq_assessment_response" ("status")`,
    );

    // Create RQ Assessment Answer table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "rq_assessment_answer" (
                "answer_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "response_id" uuid NOT NULL,
                "question_id" uuid NOT NULL,
                "answer_value" jsonb NOT NULL,
                "created_at" timestamp without time zone DEFAULT now(),
                "updated_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "rq_assessment_answer_pkey" PRIMARY KEY ("answer_id")
            )
        `);

    // Create indexes for RQ Assessment Answer
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_answer_response_id_idx" ON "rq_assessment_answer" ("response_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "rq_answer_question_id_idx" ON "rq_assessment_answer" ("question_id")`,
    );

    // Add foreign key constraints
    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_assessment_course_id_fkey'
                    AND table_name = 'rq_resilience_assessment'
                ) THEN
                    ALTER TABLE "rq_resilience_assessment"
                    ADD CONSTRAINT "rq_assessment_course_id_fkey"
                    FOREIGN KEY ("course_id") REFERENCES "course" ("course_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_assessment_org_id_fkey'
                    AND table_name = 'rq_resilience_assessment'
                ) THEN
                    ALTER TABLE "rq_resilience_assessment"
                    ADD CONSTRAINT "rq_assessment_org_id_fkey"
                    FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_assessment_created_by_fkey'
                    AND table_name = 'rq_resilience_assessment'
                ) THEN
                    ALTER TABLE "rq_resilience_assessment"
                    ADD CONSTRAINT "rq_assessment_created_by_fkey"
                    FOREIGN KEY ("created_by") REFERENCES "lms_user" ("user_id") ON DELETE SET NULL;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_section_assessment_id_fkey'
                    AND table_name = 'rq_assessment_section'
                ) THEN
                    ALTER TABLE "rq_assessment_section"
                    ADD CONSTRAINT "rq_section_assessment_id_fkey"
                    FOREIGN KEY ("assessment_id") REFERENCES "rq_resilience_assessment" ("assessment_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_question_section_id_fkey'
                    AND table_name = 'rq_assessment_question'
                ) THEN
                    ALTER TABLE "rq_assessment_question"
                    ADD CONSTRAINT "rq_question_section_id_fkey"
                    FOREIGN KEY ("section_id") REFERENCES "rq_assessment_section" ("section_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_response_assessment_id_fkey'
                    AND table_name = 'rq_assessment_response'
                ) THEN
                    ALTER TABLE "rq_assessment_response"
                    ADD CONSTRAINT "rq_response_assessment_id_fkey"
                    FOREIGN KEY ("assessment_id") REFERENCES "rq_resilience_assessment" ("assessment_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_response_user_id_fkey'
                    AND table_name = 'rq_assessment_response'
                ) THEN
                    ALTER TABLE "rq_assessment_response"
                    ADD CONSTRAINT "rq_response_user_id_fkey"
                    FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_answer_response_id_fkey'
                    AND table_name = 'rq_assessment_answer'
                ) THEN
                    ALTER TABLE "rq_assessment_answer"
                    ADD CONSTRAINT "rq_answer_response_id_fkey"
                    FOREIGN KEY ("response_id") REFERENCES "rq_assessment_response" ("response_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);

    await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints
                    WHERE constraint_name = 'rq_answer_question_id_fkey'
                    AND table_name = 'rq_assessment_answer'
                ) THEN
                    ALTER TABLE "rq_assessment_answer"
                    ADD CONSTRAINT "rq_answer_question_id_fkey"
                    FOREIGN KEY ("question_id") REFERENCES "rq_assessment_question" ("question_id") ON DELETE CASCADE;
                END IF;
            END $$;
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_answer" DROP CONSTRAINT IF EXISTS "rq_answer_question_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_answer" DROP CONSTRAINT IF EXISTS "rq_answer_response_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_response" DROP CONSTRAINT IF EXISTS "rq_response_user_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_response" DROP CONSTRAINT IF EXISTS "rq_response_assessment_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_question" DROP CONSTRAINT IF EXISTS "rq_question_section_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_section" DROP CONSTRAINT IF EXISTS "rq_section_assessment_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_resilience_assessment" DROP CONSTRAINT IF EXISTS "rq_assessment_created_by_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_resilience_assessment" DROP CONSTRAINT IF EXISTS "rq_assessment_org_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "rq_resilience_assessment" DROP CONSTRAINT IF EXISTS "rq_assessment_course_id_fkey"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_answer_question_id_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_answer_response_id_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_response_status_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_response_user_id_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "rq_response_assessment_id_idx"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_question_type_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_question_order_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "rq_question_section_id_idx"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_section_order_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "rq_section_assessment_id_idx"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_assessment_status_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "rq_assessment_org_id_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "rq_assessment_course_id_idx"`,
    );

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_assessment_answer"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_assessment_response"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_assessment_question"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_assessment_section"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "rq_resilience_assessment"`);
  }
}
