import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserProfileTables1700000000009
  implements MigrationInterface
{
  name = 'CreateUserProfileTables1700000000009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create user_profile table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_profile" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "bio" text,
                "linkedin_url" character varying,
                "website_url" character varying,
                "portfolio_url" character varying,
                "phone" character varying,
                "resume_path" character varying,
                "skills_and_interests" jsonb,
                "career_stage" character varying NOT NULL DEFAULT 'Learner',
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_user_profile_id" PRIMARY KEY ("id")
            )
        `);

    // Create career_objectives table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "career_objectives" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "title" character varying NOT NULL,
                "description" text,
                "progress_percentage" integer NOT NULL DEFAULT 0,
                "is_completed" boolean NOT NULL DEFAULT false,
                "sort_order" integer NOT NULL DEFAULT 1,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_career_objectives_id" PRIMARY KEY ("id")
            )
        `);

    // Create learning_goals table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "learning_goals" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "title" character varying NOT NULL,
                "description" text,
                "progress_percentage" integer NOT NULL DEFAULT 0,
                "is_completed" boolean NOT NULL DEFAULT false,
                "target_date" date,
                "sort_order" integer NOT NULL DEFAULT 1,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_learning_goals_id" PRIMARY KEY ("id")
            )
        `);

    // Create employment_history table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "employment_history" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "job_title" character varying NOT NULL,
                "company_name" character varying NOT NULL,
                "employment_type" character varying NOT NULL,
                "work_mode" character varying NOT NULL,
                "start_date" date NOT NULL,
                "end_date" date,
                "is_current" boolean NOT NULL DEFAULT false,
                "location" character varying,
                "salary" decimal(10,2),
                "salary_currency" character varying DEFAULT 'USD',
                "description" text,
                "responsibilities" text,
                "sort_order" integer NOT NULL DEFAULT 1,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_employment_history_id" PRIMARY KEY ("id")
            )
        `);

    // Create profile_questions table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "profile_questions" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "question_text" character varying NOT NULL,
                "label" character varying,
                "description" text,
                "question_type" character varying NOT NULL DEFAULT 'single_choice',
                "options" jsonb,
                "is_active" boolean NOT NULL DEFAULT true,
                "is_required" boolean NOT NULL DEFAULT false,
                "sort_order" integer NOT NULL DEFAULT 1,
                "weight" integer NOT NULL DEFAULT 1,
                "category" character varying,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_profile_questions_id" PRIMARY KEY ("id")
            )
        `);

    // Create profile_question_answers table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "profile_question_answers" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "question_id" uuid NOT NULL,
                "answer_value" text NOT NULL,
                "answer_metadata" jsonb,
                "created_at" timestamp without time zone NOT NULL DEFAULT now(),
                "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_profile_question_answers_id" PRIMARY KEY ("id")
            )
        `);

    // Create indexes for better performance
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_user_profile_user" ON "user_profile" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_user_profile_career_stage" ON "user_profile" ("career_stage")`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_career_objectives_user" ON "career_objectives" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_career_objectives_completed" ON "career_objectives" ("is_completed")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_career_objectives_order" ON "career_objectives" ("sort_order")`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_learning_goals_user" ON "learning_goals" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_learning_goals_completed" ON "learning_goals" ("is_completed")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_learning_goals_target_date" ON "learning_goals" ("target_date")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_learning_goals_order" ON "learning_goals" ("sort_order")`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_employment_history_user" ON "employment_history" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_employment_history_current" ON "employment_history" ("is_current")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_employment_history_company" ON "employment_history" ("company_name")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_employment_history_order" ON "employment_history" ("sort_order")`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_profile_questions_active" ON "profile_questions" ("is_active")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_profile_questions_required" ON "profile_questions" ("is_required")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_profile_questions_category" ON "profile_questions" ("category")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_profile_questions_order" ON "profile_questions" ("sort_order")`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_profile_question_answers_user" ON "profile_question_answers" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_profile_question_answers_question" ON "profile_question_answers" ("question_id")`,
    );

    // Add foreign key constraints
    // Only add if the lms_user table exists
    const lmsUserTableExists = await queryRunner.hasTable('lms_user');
    if (lmsUserTableExists) {
      // Foreign key for user_profile (nullable since profile is optional)
      await queryRunner.query(`
                ALTER TABLE "user_profile" 
                ADD CONSTRAINT "FK_user_profile_user_id" 
                FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);

      // Foreign key for career_objectives
      await queryRunner.query(`
                ALTER TABLE "career_objectives" 
                ADD CONSTRAINT "FK_career_objectives_user_id" 
                FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);

      // Foreign key for learning_goals
      await queryRunner.query(`
                ALTER TABLE "learning_goals" 
                ADD CONSTRAINT "FK_learning_goals_user_id" 
                FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);

      // Foreign key for employment_history
      await queryRunner.query(`
                ALTER TABLE "employment_history" 
                ADD CONSTRAINT "FK_employment_history_user_id" 
                FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);

      // Foreign key for profile_question_answers
      await queryRunner.query(`
                ALTER TABLE "profile_question_answers" 
                ADD CONSTRAINT "FK_profile_question_answers_user_id" 
                FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
            `);
    }

    // Foreign key for profile_question_answers.question_id
    await queryRunner.query(`
            ALTER TABLE "profile_question_answers" 
            ADD CONSTRAINT "FK_profile_question_answers_question_id" 
            FOREIGN KEY ("question_id") REFERENCES "profile_questions"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "profile_question_answers" DROP CONSTRAINT IF EXISTS "FK_profile_question_answers_question_id"`,
    );

    const lmsUserTableExists = await queryRunner.hasTable('lms_user');
    if (lmsUserTableExists) {
      await queryRunner.query(
        `ALTER TABLE "profile_question_answers" DROP CONSTRAINT IF EXISTS "FK_profile_question_answers_user_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "employment_history" DROP CONSTRAINT IF EXISTS "FK_employment_history_user_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "learning_goals" DROP CONSTRAINT IF EXISTS "FK_learning_goals_user_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "career_objectives" DROP CONSTRAINT IF EXISTS "FK_career_objectives_user_id"`,
      );
      await queryRunner.query(
        `ALTER TABLE "user_profile" DROP CONSTRAINT IF EXISTS "FK_user_profile_user_id"`,
      );
    }

    // Drop indexes
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_profile_question_answers_question"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_profile_question_answers_user"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_profile_questions_order"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_profile_questions_category"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_profile_questions_required"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_profile_questions_active"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_employment_history_order"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_employment_history_company"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_employment_history_current"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_employment_history_user"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_learning_goals_order"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_learning_goals_target_date"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_learning_goals_completed"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_learning_goals_user"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_career_objectives_order"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_career_objectives_completed"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_career_objectives_user"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_user_profile_career_stage"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_profile_user"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "profile_question_answers"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "profile_questions"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "employment_history"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "learning_goals"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "career_objectives"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "user_profile"`);
  }
}
