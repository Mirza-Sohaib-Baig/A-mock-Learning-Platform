import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCaseTable1768000000000 implements MigrationInterface {
  name = 'CreateCaseTable1768000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum types
    await queryRunner.query(
      `CREATE TYPE "public"."case_flag_type_enum" AS ENUM('attendance_issue')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."case_status_enum" AS ENUM('open', 'in_progress', 'resolved', 'closed')`,
    );

    // Create case table
    await queryRunner.query(`CREATE TABLE "case" (
            "case_id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "learner_id" uuid NOT NULL,
            "course_id" uuid NOT NULL,
            "flag_type" "public"."case_flag_type_enum" NOT NULL,
            "assigned_to" uuid NOT NULL,
            "description" text NOT NULL,
            "status" "public"."case_status_enum" NOT NULL DEFAULT 'open',
            "organization_id" uuid NOT NULL,
            "created_by" uuid NOT NULL,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_case" PRIMARY KEY ("case_id")
        )`);

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_case_organization_id" ON "case" ("organization_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_learner_id" ON "case" ("learner_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_assigned_to" ON "case" ("assigned_to")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_status" ON "case" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_created_at" ON "case" ("created_at" DESC)`,
    );

    // Add foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "case" ADD CONSTRAINT "FK_case_learner_id" FOREIGN KEY ("learner_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" ADD CONSTRAINT "FK_case_course_id" FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" ADD CONSTRAINT "FK_case_assigned_to" FOREIGN KEY ("assigned_to") REFERENCES "lms_user"("user_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" ADD CONSTRAINT "FK_case_created_by" FOREIGN KEY ("created_by") REFERENCES "lms_user"("user_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" ADD CONSTRAINT "FK_case_organization_id" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "case" DROP CONSTRAINT IF EXISTS "FK_case_organization_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" DROP CONSTRAINT IF EXISTS "FK_case_created_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" DROP CONSTRAINT IF EXISTS "FK_case_assigned_to"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" DROP CONSTRAINT IF EXISTS "FK_case_course_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case" DROP CONSTRAINT IF EXISTS "FK_case_learner_id"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_status"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_assigned_to"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_learner_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_organization_id"`);

    // Drop table
    await queryRunner.query(`DROP TABLE IF EXISTS "case"`);

    // Drop enum types
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."case_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."case_flag_type_enum"`,
    );
  }
}

