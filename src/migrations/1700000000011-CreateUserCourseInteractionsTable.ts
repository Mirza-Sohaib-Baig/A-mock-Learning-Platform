import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateUserCourseInteractionsTable1700000000011
  implements MigrationInterface
{
  name = 'CreateUserCourseInteractionsTable1700000000011';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create user_course_interactions table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_course_interactions" (
                "interaction_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "user_id" uuid NOT NULL,
                "course_id" uuid NOT NULL,
                "interaction_type" character varying NOT NULL,
                "is_active" boolean NOT NULL DEFAULT true,
                "metadata" jsonb,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_user_course_interactions_id" PRIMARY KEY ("interaction_id")
            )
        `);

    // Create enum type for interaction_type if it doesn't exist
    await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "course_interaction_type_enum" AS ENUM('favorite', 'like', 'dislike', 'enroll', 'complete', 'rate');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

    // Alter the interaction_type column to use the enum
    await queryRunner.query(`
            ALTER TABLE "user_course_interactions" 
            ALTER COLUMN "interaction_type" TYPE "course_interaction_type_enum" 
            USING "interaction_type"::"course_interaction_type_enum"
        `);

    // Create indexes
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_user_course_interactions_user" ON "user_course_interactions" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_user_course_interactions_course" ON "user_course_interactions" ("course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "IDX_user_course_interactions_type" ON "user_course_interactions" ("interaction_type")`,
    );

    // Create unique constraint
    await queryRunner.query(`
            ALTER TABLE "user_course_interactions" 
            ADD CONSTRAINT "UQ_user_course_interactions_unique" 
            UNIQUE ("user_id", "course_id", "interaction_type")
        `);

    // Add foreign key constraints
    await queryRunner.query(`
            ALTER TABLE "user_course_interactions" 
            ADD CONSTRAINT "FK_user_course_interactions_user" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "user_course_interactions" 
            ADD CONSTRAINT "FK_user_course_interactions_course" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "user_course_interactions" DROP CONSTRAINT IF EXISTS "FK_user_course_interactions_course"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_course_interactions" DROP CONSTRAINT IF EXISTS "FK_user_course_interactions_user"`,
    );

    // Drop unique constraint
    await queryRunner.query(
      `ALTER TABLE "user_course_interactions" DROP CONSTRAINT IF EXISTS "UQ_user_course_interactions_unique"`,
    );

    // Drop indexes
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_user_course_interactions_type"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_user_course_interactions_course"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_user_course_interactions_user"`,
    );

    // Drop the table
    await queryRunner.query(`DROP TABLE IF EXISTS "user_course_interactions"`);

    // Drop the enum type
    await queryRunner.query(
      `DROP TYPE IF EXISTS "course_interaction_type_enum"`,
    );
  }
}
