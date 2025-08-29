import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateAiCourseGenerationTables1756000000002 implements MigrationInterface {
  name = 'CreateAiCourseGenerationTables1756000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create course_conversations table
    await queryRunner.query(`
      CREATE TABLE "course_conversations" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "course_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "conversation_id" character varying(255) NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_course_conversations" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_course_conversations_conversation_id" UNIQUE ("conversation_id")
      )
    `);

    // Create indexes for course_conversations
    await queryRunner.query(`
      CREATE INDEX "IDX_course_conversations_course_id" ON "course_conversations" ("course_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_course_conversations_user_id" ON "course_conversations" ("user_id")
    `);

    // Create conversation_messages table
    await queryRunner.query(`
      CREATE TABLE "conversation_messages" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "conversation_id" character varying(255) NOT NULL,
        "role" character varying(10) NOT NULL,
        "content" text NOT NULL,
        "content_snapshot" jsonb,
        "timestamp" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_conversation_messages" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for conversation_messages
    await queryRunner.query(`
      CREATE INDEX "IDX_conversation_messages_conversation_id" ON "conversation_messages" ("conversation_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_conversation_messages_timestamp" ON "conversation_messages" ("timestamp")
    `);

    // Create course_content_snapshots table
    await queryRunner.query(`
      CREATE TABLE "course_content_snapshots" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "course_id" uuid NOT NULL,
        "conversation_id" character varying(255),
        "content" jsonb NOT NULL,
        "is_final" boolean NOT NULL DEFAULT false,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_course_content_snapshots" PRIMARY KEY ("id")
      )
    `);

    // Create indexes for course_content_snapshots
    await queryRunner.query(`
      CREATE INDEX "IDX_course_content_snapshots_course_id" ON "course_content_snapshots" ("course_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_course_content_snapshots_conversation_id" ON "course_content_snapshots" ("conversation_id")
    `);

    await queryRunner.query(`
      CREATE INDEX "IDX_course_content_snapshots_created_at" ON "course_content_snapshots" ("created_at")
    `);

    // Add foreign key constraints
    await queryRunner.query(`
      ALTER TABLE "course_conversations" 
      ADD CONSTRAINT "FK_course_conversations_course_id" 
      FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "course_conversations" 
      ADD CONSTRAINT "FK_course_conversations_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "conversation_messages" 
      ADD CONSTRAINT "FK_conversation_messages_conversation_id" 
      FOREIGN KEY ("conversation_id") REFERENCES "course_conversations"("conversation_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "course_content_snapshots" 
      ADD CONSTRAINT "FK_course_content_snapshots_course_id" 
      FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints first
    await queryRunner.query(`ALTER TABLE "course_content_snapshots" DROP CONSTRAINT "FK_course_content_snapshots_course_id"`);
    await queryRunner.query(`ALTER TABLE "conversation_messages" DROP CONSTRAINT "FK_conversation_messages_conversation_id"`);
    await queryRunner.query(`ALTER TABLE "course_conversations" DROP CONSTRAINT "FK_course_conversations_user_id"`);
    await queryRunner.query(`ALTER TABLE "course_conversations" DROP CONSTRAINT "FK_course_conversations_course_id"`);

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_course_content_snapshots_created_at"`);
    await queryRunner.query(`DROP INDEX "IDX_course_content_snapshots_conversation_id"`);
    await queryRunner.query(`DROP INDEX "IDX_course_content_snapshots_course_id"`);
    await queryRunner.query(`DROP INDEX "IDX_conversation_messages_timestamp"`);
    await queryRunner.query(`DROP INDEX "IDX_conversation_messages_conversation_id"`);
    await queryRunner.query(`DROP INDEX "IDX_course_conversations_user_id"`);
    await queryRunner.query(`DROP INDEX "IDX_course_conversations_course_id"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "course_content_snapshots"`);
    await queryRunner.query(`DROP TABLE "conversation_messages"`);
    await queryRunner.query(`DROP TABLE "course_conversations"`);
  }
} 