import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEnhancedCommentSystem1754301749664
  implements MigrationInterface
{
  name = 'CreateEnhancedCommentSystem1754301749664';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop existing course_comments table if it exists (we'll recreate with enhanced structure)
    await queryRunner.query(`DROP TABLE IF EXISTS "course_comments" CASCADE`);

    // Create enhanced course_comments table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "course_comments" (
        "comment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "course_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "content" text NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "is_edited" boolean NOT NULL DEFAULT false,
        "edited_at" timestamp without time zone,
        "likes_count" integer NOT NULL DEFAULT 0,
        "replies_count" integer NOT NULL DEFAULT 0,
        "metadata" jsonb,
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_course_comments_id" PRIMARY KEY ("comment_id"),
        CONSTRAINT "CHK_likes_count_positive" CHECK ("likes_count" >= 0),
        CONSTRAINT "CHK_replies_count_positive" CHECK ("replies_count" >= 0)
      )
    `);

    // Create comment_replies table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "comment_replies" (
        "reply_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "comment_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "parent_reply_id" uuid,
        "reply_to_user_id" uuid,
        "content" text NOT NULL,
        "is_active" boolean NOT NULL DEFAULT true,
        "is_edited" boolean NOT NULL DEFAULT false,
        "edited_at" timestamp without time zone,
        "likes_count" integer NOT NULL DEFAULT 0,
        "nested_replies_count" integer NOT NULL DEFAULT 0,
        "metadata" jsonb,
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        "updated_at" timestamp without time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_comment_replies_id" PRIMARY KEY ("reply_id"),
        CONSTRAINT "CHK_reply_likes_count_positive" CHECK ("likes_count" >= 0),
        CONSTRAINT "CHK_nested_replies_count_positive" CHECK ("nested_replies_count" >= 0)
      )
    `);

    // Create comment_likes table
    await queryRunner.query(`
      CREATE TYPE "comment_likes_likeable_type_enum" AS ENUM('comment', 'reply')
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "comment_likes" (
        "like_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid NOT NULL,
        "likeable_type" "comment_likes_likeable_type_enum" NOT NULL,
        "comment_id" uuid,
        "reply_id" uuid,
        "created_at" timestamp without time zone NOT NULL DEFAULT now(),
        CONSTRAINT "PK_comment_likes_id" PRIMARY KEY ("like_id"),
        CONSTRAINT "CHK_like_target" CHECK (
          ("likeable_type" = 'comment' AND "comment_id" IS NOT NULL AND "reply_id" IS NULL) OR
          ("likeable_type" = 'reply' AND "reply_id" IS NOT NULL AND "comment_id" IS NULL)
        )
      )
    `);

    // Add indexes for course_comments
    await queryRunner.query(
      `CREATE INDEX "IDX_course_comments_course_id" ON "course_comments" ("course_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_course_comments_user_id" ON "course_comments" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_course_comments_created_at" ON "course_comments" ("created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_course_comments_is_active" ON "course_comments" ("is_active")`,
    );

    // Add indexes for comment_replies
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_replies_comment_id" ON "comment_replies" ("comment_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_replies_user_id" ON "comment_replies" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_replies_parent_reply_id" ON "comment_replies" ("parent_reply_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_replies_created_at" ON "comment_replies" ("created_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_replies_is_active" ON "comment_replies" ("is_active")`,
    );

    // Add indexes for comment_likes
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_likes_user_id" ON "comment_likes" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_likes_likeable_type" ON "comment_likes" ("likeable_type")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_likes_comment_id" ON "comment_likes" ("comment_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_likes_reply_id" ON "comment_likes" ("reply_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_likes_created_at" ON "comment_likes" ("created_at")`,
    );

    // Add unique constraints to prevent duplicate likes
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_user_comment_like" ON "comment_likes" ("user_id", "comment_id") 
      WHERE "comment_id" IS NOT NULL
    `);
    await queryRunner.query(`
      CREATE UNIQUE INDEX "UQ_user_reply_like" ON "comment_likes" ("user_id", "reply_id") 
      WHERE "reply_id" IS NOT NULL
    `);

    // Add foreign key constraints for course_comments
    await queryRunner.query(`
      ALTER TABLE "course_comments" 
      ADD CONSTRAINT "FK_course_comments_course_id" 
      FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "course_comments" 
      ADD CONSTRAINT "FK_course_comments_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    // Add foreign key constraints for comment_replies
    await queryRunner.query(`
      ALTER TABLE "comment_replies" 
      ADD CONSTRAINT "FK_comment_replies_comment_id" 
      FOREIGN KEY ("comment_id") REFERENCES "course_comments"("comment_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "comment_replies" 
      ADD CONSTRAINT "FK_comment_replies_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "comment_replies" 
      ADD CONSTRAINT "FK_comment_replies_parent_reply_id" 
      FOREIGN KEY ("parent_reply_id") REFERENCES "comment_replies"("reply_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "comment_replies" 
      ADD CONSTRAINT "FK_comment_replies_reply_to_user_id" 
      FOREIGN KEY ("reply_to_user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    // Add foreign key constraints for comment_likes
    await queryRunner.query(`
      ALTER TABLE "comment_likes" 
      ADD CONSTRAINT "FK_comment_likes_user_id" 
      FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "comment_likes" 
      ADD CONSTRAINT "FK_comment_likes_comment_id" 
      FOREIGN KEY ("comment_id") REFERENCES "course_comments"("comment_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "comment_likes" 
      ADD CONSTRAINT "FK_comment_likes_reply_id" 
      FOREIGN KEY ("reply_id") REFERENCES "comment_replies"("reply_id") ON DELETE CASCADE ON UPDATE CASCADE
    `);

    // Create triggers to automatically update counts
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_comment_likes_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF NEW.likeable_type = 'comment' THEN
            UPDATE course_comments SET likes_count = likes_count + 1 WHERE comment_id = NEW.comment_id;
          ELSIF NEW.likeable_type = 'reply' THEN
            UPDATE comment_replies SET likes_count = likes_count + 1 WHERE reply_id = NEW.reply_id;
          END IF;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          IF OLD.likeable_type = 'comment' THEN
            UPDATE course_comments SET likes_count = likes_count - 1 WHERE comment_id = OLD.comment_id;
          ELSIF OLD.likeable_type = 'reply' THEN
            UPDATE comment_replies SET likes_count = likes_count - 1 WHERE reply_id = OLD.reply_id;
          END IF;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryRunner.query(`
      CREATE TRIGGER trigger_update_comment_likes_count
      AFTER INSERT OR DELETE ON comment_likes
      FOR EACH ROW EXECUTE FUNCTION update_comment_likes_count();
    `);

    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_replies_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          UPDATE course_comments SET replies_count = replies_count + 1 WHERE comment_id = NEW.comment_id;
          IF NEW.parent_reply_id IS NOT NULL THEN
            UPDATE comment_replies SET nested_replies_count = nested_replies_count + 1 WHERE reply_id = NEW.parent_reply_id;
          END IF;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          UPDATE course_comments SET replies_count = replies_count - 1 WHERE comment_id = OLD.comment_id;
          IF OLD.parent_reply_id IS NOT NULL THEN
            UPDATE comment_replies SET nested_replies_count = nested_replies_count - 1 WHERE reply_id = OLD.parent_reply_id;
          END IF;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    await queryRunner.query(`
      CREATE TRIGGER trigger_update_replies_count
      AFTER INSERT OR DELETE ON comment_replies
      FOR EACH ROW EXECUTE FUNCTION update_replies_count();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop triggers
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trigger_update_comment_likes_count ON comment_likes`,
    );
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trigger_update_replies_count ON comment_replies`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS update_comment_likes_count()`,
    );
    await queryRunner.query(`DROP FUNCTION IF EXISTS update_replies_count()`);

    // Drop tables in reverse order
    await queryRunner.query(`DROP TABLE IF EXISTS "comment_likes"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "comment_replies"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "course_comments"`);

    // Drop enum type
    await queryRunner.query(
      `DROP TYPE IF EXISTS "comment_likes_likeable_type_enum"`,
    );
  }
}
