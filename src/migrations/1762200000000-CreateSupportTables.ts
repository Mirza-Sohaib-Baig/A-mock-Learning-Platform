import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateSupportTables1762200000000 implements MigrationInterface {
  name = 'CreateSupportTables1762200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(
      `CREATE TYPE "public"."support_tickets_status_enum" AS ENUM('open', 'in_progress', 'resolved', 'closed')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."support_tickets_priority_enum" AS ENUM('low', 'normal', 'high', 'urgent')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."new_ideas_importance_level_enum" AS ENUM('not_important', 'somewhat_important', 'important', 'critical')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."new_ideas_status_enum" AS ENUM('submitted', 'under_review', 'approved', 'rejected', 'implemented')`,
    );

    // Create support_tickets table
    await queryRunner.query(`CREATE TABLE "support_tickets" (
            "support_ticket_id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "user_id" uuid,
            "subject" character varying(255) NOT NULL,
            "description" text NOT NULL,
            "status" "public"."support_tickets_status_enum" NOT NULL DEFAULT 'open',
            "priority" "public"."support_tickets_priority_enum" NOT NULL DEFAULT 'normal',
            "assigned_to" uuid,
            "resolved_at" TIMESTAMP WITH TIME ZONE,
            "closed_at" TIMESTAMP WITH TIME ZONE,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_support_tickets" PRIMARY KEY ("support_ticket_id")
        )`);

    // Create support_ticket_comments table
    await queryRunner.query(`CREATE TABLE "support_ticket_comments" (
            "comment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "ticket_id" uuid NOT NULL,
            "user_id" uuid NOT NULL,
            "comment" text NOT NULL,
            "is_internal" boolean NOT NULL DEFAULT false,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_support_ticket_comments" PRIMARY KEY ("comment_id")
        )`);

    // Create feedback table
    await queryRunner.query(`CREATE TABLE "feedback" (
            "feedback_id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "user_id" uuid,
            "rating" integer NOT NULL,
            "feedback_text" text NOT NULL,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_feedback" PRIMARY KEY ("feedback_id")
        )`);

    // Create new_ideas table
    await queryRunner.query(`CREATE TABLE "new_ideas" (
            "idea_id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "user_id" uuid,
            "email" character varying(255),
            "what_to_do" text NOT NULL,
            "how_it_helps" text NOT NULL,
            "importance_level" "public"."new_ideas_importance_level_enum" NOT NULL,
            "status" "public"."new_ideas_status_enum" NOT NULL DEFAULT 'submitted',
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_new_ideas" PRIMARY KEY ("idea_id")
        )`);

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_support_tickets_user_id" ON "support_tickets" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_support_tickets_status" ON "support_tickets" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_support_tickets_priority" ON "support_tickets" ("priority")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_support_tickets_created_at" ON "support_tickets" ("created_at" DESC)`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_support_ticket_comments_ticket_id" ON "support_ticket_comments" ("ticket_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_support_ticket_comments_user_id" ON "support_ticket_comments" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_support_ticket_comments_created_at" ON "support_ticket_comments" ("created_at" DESC)`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_feedback_user_id" ON "feedback" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_feedback_rating" ON "feedback" ("rating")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_feedback_created_at" ON "feedback" ("created_at" DESC)`,
    );

    await queryRunner.query(
      `CREATE INDEX "IDX_new_ideas_user_id" ON "new_ideas" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_new_ideas_importance_level" ON "new_ideas" ("importance_level")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_new_ideas_status" ON "new_ideas" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_new_ideas_created_at" ON "new_ideas" ("created_at" DESC)`,
    );

    // Add foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_support_tickets_user_id" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_tickets" ADD CONSTRAINT "FK_support_tickets_assigned_to" FOREIGN KEY ("assigned_to") REFERENCES "lms_user"("user_id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket_comments" ADD CONSTRAINT "FK_support_ticket_comments_ticket_id" FOREIGN KEY ("ticket_id") REFERENCES "support_tickets"("support_ticket_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket_comments" ADD CONSTRAINT "FK_support_ticket_comments_user_id" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" ADD CONSTRAINT "FK_feedback_user_id" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "new_ideas" ADD CONSTRAINT "FK_new_ideas_user_id" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "new_ideas" DROP CONSTRAINT IF EXISTS "FK_new_ideas_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feedback" DROP CONSTRAINT IF EXISTS "FK_feedback_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket_comments" DROP CONSTRAINT IF EXISTS "FK_support_ticket_comments_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_ticket_comments" DROP CONSTRAINT IF EXISTS "FK_support_ticket_comments_ticket_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_tickets" DROP CONSTRAINT IF EXISTS "FK_support_tickets_assigned_to"`,
    );
    await queryRunner.query(
      `ALTER TABLE "support_tickets" DROP CONSTRAINT IF EXISTS "FK_support_tickets_user_id"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_new_ideas_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_new_ideas_status"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_new_ideas_importance_level"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_new_ideas_user_id"`);

    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_feedback_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_feedback_rating"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_feedback_user_id"`);

    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_ticket_comments_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_ticket_comments_user_id"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_ticket_comments_ticket_id"`,
    );

    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_tickets_created_at"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_tickets_priority"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_tickets_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_support_tickets_user_id"`,
    );

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "new_ideas"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "feedback"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "support_ticket_comments"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "support_tickets"`);

    // Drop enum types
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."new_ideas_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."new_ideas_importance_level_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."support_tickets_priority_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."support_tickets_status_enum"`,
    );
  }
}
