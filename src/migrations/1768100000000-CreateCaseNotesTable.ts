import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateCaseNotesTable1768100000000 implements MigrationInterface {
  name = 'CreateCaseNotesTable1768100000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for note type
    await queryRunner.query(
      `CREATE TYPE "public"."case_note_note_type_enum" AS ENUM('note', 'status_change', 'flag_raised')`,
    );

    // Create case_note table
    await queryRunner.query(`CREATE TABLE "case_note" (
            "note_id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "case_id" uuid NOT NULL,
            "user_id" uuid NOT NULL,
            "note_type" "public"."case_note_note_type_enum" NOT NULL DEFAULT 'note',
            "content" text NOT NULL,
            "previous_status" "public"."case_status_enum",
            "new_status" "public"."case_status_enum",
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_case_note" PRIMARY KEY ("note_id")
        )`);

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_case_note_case_id" ON "case_note" ("case_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_note_user_id" ON "case_note" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_note_created_at" ON "case_note" ("created_at" DESC)`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_case_note_note_type" ON "case_note" ("note_type")`,
    );

    // Add foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "case_note" ADD CONSTRAINT "FK_case_note_case_id" FOREIGN KEY ("case_id") REFERENCES "case"("case_id") ON DELETE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_note" ADD CONSTRAINT "FK_case_note_user_id" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "case_note" DROP CONSTRAINT IF EXISTS "FK_case_note_user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "case_note" DROP CONSTRAINT IF EXISTS "FK_case_note_case_id"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_note_note_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_note_created_at"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_note_user_id"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_case_note_case_id"`);

    // Drop table
    await queryRunner.query(`DROP TABLE IF EXISTS "case_note"`);

    // Drop enum type
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."case_note_note_type_enum"`,
    );
  }
}

