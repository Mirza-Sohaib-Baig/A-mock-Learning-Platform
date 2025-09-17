import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdateCommentSystemForLikeDislike1754301749665
  implements MigrationInterface
{
  name = 'UpdateCommentSystemForLikeDislike1754301749665';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop existing triggers first
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trigger_update_comment_likes_count ON comment_likes`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS update_comment_likes_count()`,
    );

    // Rename comment_likes table to comment_reactions
    await queryRunner.query(
      `ALTER TABLE IF EXISTS "comment_likes" RENAME TO "comment_reactions"`,
    );

    // Add reaction_type column and rename like_id to reaction_id
    await queryRunner.query(
      `ALTER TABLE "comment_reactions" RENAME COLUMN "like_id" TO "reaction_id"`,
    );

    // Create reaction_type enum if it doesn't exist
    await queryRunner.query(
      `CREATE TYPE "comment_reactions_reaction_type_enum" AS ENUM('like', 'dislike')`,
    );

    // Add reaction_type column
    await queryRunner.query(
      `ALTER TABLE "comment_reactions" ADD COLUMN "reaction_type" "comment_reactions_reaction_type_enum" NOT NULL DEFAULT 'like'`,
    );

    // Add dislikes_count columns to course_comments
    await queryRunner.query(
      `ALTER TABLE "course_comments" ADD COLUMN "dislikes_count" integer NOT NULL DEFAULT 0`,
    );

    // Add dislikes_count columns to comment_replies
    await queryRunner.query(
      `ALTER TABLE "comment_replies" ADD COLUMN "dislikes_count" integer NOT NULL DEFAULT 0`,
    );

    // Add check constraints for new count columns
    await queryRunner.query(
      `ALTER TABLE "course_comments" ADD CONSTRAINT "CHK_dislikes_count_positive" CHECK ("dislikes_count" >= 0)`,
    );

    await queryRunner.query(
      `ALTER TABLE "comment_replies" ADD CONSTRAINT "CHK_reply_dislikes_count_positive" CHECK ("dislikes_count" >= 0)`,
    );

    // Drop old unique constraints
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_user_comment_like"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_user_reply_like"`);

    // Add new unique constraints for reactions (one reaction per user per comment/reply)
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_user_comment_reaction" ON "comment_reactions" ("user_id", "comment_id") WHERE "comment_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_user_reply_reaction" ON "comment_reactions" ("user_id", "reply_id") WHERE "reply_id" IS NOT NULL`,
    );

    // Add index for reaction_type
    await queryRunner.query(
      `CREATE INDEX "IDX_comment_reactions_reaction_type" ON "comment_reactions" ("reaction_type")`,
    );

    // Update the check constraint to include reaction_type
    await queryRunner.query(
      `ALTER TABLE "comment_reactions" DROP CONSTRAINT IF EXISTS "CHK_like_target"`,
    );

    await queryRunner.query(`
      ALTER TABLE "comment_reactions" ADD CONSTRAINT "CHK_reaction_target" CHECK (
        ("likeable_type" = 'comment' AND "comment_id" IS NOT NULL AND "reply_id" IS NULL) OR
        ("likeable_type" = 'reply' AND "reply_id" IS NOT NULL AND "comment_id" IS NULL)
      )
    `);

    // Create updated trigger function for likes and dislikes
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_comment_reactions_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          IF NEW.likeable_type = 'comment' THEN
            IF NEW.reaction_type = 'like' THEN
              UPDATE course_comments SET likes_count = likes_count + 1 WHERE comment_id = NEW.comment_id;
            ELSIF NEW.reaction_type = 'dislike' THEN
              UPDATE course_comments SET dislikes_count = dislikes_count + 1 WHERE comment_id = NEW.comment_id;
            END IF;
          ELSIF NEW.likeable_type = 'reply' THEN
            IF NEW.reaction_type = 'like' THEN
              UPDATE comment_replies SET likes_count = likes_count + 1 WHERE reply_id = NEW.reply_id;
            ELSIF NEW.reaction_type = 'dislike' THEN
              UPDATE comment_replies SET dislikes_count = dislikes_count + 1 WHERE reply_id = NEW.reply_id;
            END IF;
          END IF;
          RETURN NEW;
        ELSIF TG_OP = 'UPDATE' THEN
          -- Handle reaction type change (like to dislike or vice versa)
          IF OLD.likeable_type = 'comment' THEN
            -- Remove old reaction count
            IF OLD.reaction_type = 'like' THEN
              UPDATE course_comments SET likes_count = likes_count - 1 WHERE comment_id = OLD.comment_id;
            ELSIF OLD.reaction_type = 'dislike' THEN
              UPDATE course_comments SET dislikes_count = dislikes_count - 1 WHERE comment_id = OLD.comment_id;
            END IF;
            -- Add new reaction count
            IF NEW.reaction_type = 'like' THEN
              UPDATE course_comments SET likes_count = likes_count + 1 WHERE comment_id = NEW.comment_id;
            ELSIF NEW.reaction_type = 'dislike' THEN
              UPDATE course_comments SET dislikes_count = dislikes_count + 1 WHERE comment_id = NEW.comment_id;
            END IF;
          ELSIF OLD.likeable_type = 'reply' THEN
            -- Remove old reaction count
            IF OLD.reaction_type = 'like' THEN
              UPDATE comment_replies SET likes_count = likes_count - 1 WHERE reply_id = OLD.reply_id;
            ELSIF OLD.reaction_type = 'dislike' THEN
              UPDATE comment_replies SET dislikes_count = dislikes_count - 1 WHERE reply_id = OLD.reply_id;
            END IF;
            -- Add new reaction count
            IF NEW.reaction_type = 'like' THEN
              UPDATE comment_replies SET likes_count = likes_count + 1 WHERE reply_id = NEW.reply_id;
            ELSIF NEW.reaction_type = 'dislike' THEN
              UPDATE comment_replies SET dislikes_count = dislikes_count + 1 WHERE reply_id = NEW.reply_id;
            END IF;
          END IF;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          IF OLD.likeable_type = 'comment' THEN
            IF OLD.reaction_type = 'like' THEN
              UPDATE course_comments SET likes_count = likes_count - 1 WHERE comment_id = OLD.comment_id;
            ELSIF OLD.reaction_type = 'dislike' THEN
              UPDATE course_comments SET dislikes_count = dislikes_count - 1 WHERE comment_id = OLD.comment_id;
            END IF;
          ELSIF OLD.likeable_type = 'reply' THEN
            IF OLD.reaction_type = 'like' THEN
              UPDATE comment_replies SET likes_count = likes_count - 1 WHERE reply_id = OLD.reply_id;
            ELSIF OLD.reaction_type = 'dislike' THEN
              UPDATE comment_replies SET dislikes_count = dislikes_count - 1 WHERE reply_id = OLD.reply_id;
            END IF;
          END IF;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create new trigger
    await queryRunner.query(`
      CREATE TRIGGER trigger_update_comment_reactions_count
      AFTER INSERT OR UPDATE OR DELETE ON comment_reactions
      FOR EACH ROW EXECUTE FUNCTION update_comment_reactions_count();
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop trigger
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trigger_update_comment_reactions_count ON comment_reactions`,
    );
    await queryRunner.query(
      `DROP FUNCTION IF EXISTS update_comment_reactions_count()`,
    );

    // Remove dislikes_count columns
    await queryRunner.query(
      `ALTER TABLE "course_comments" DROP COLUMN IF EXISTS "dislikes_count"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_replies" DROP COLUMN IF EXISTS "dislikes_count"`,
    );

    // Drop constraints
    await queryRunner.query(
      `ALTER TABLE "course_comments" DROP CONSTRAINT IF EXISTS "CHK_dislikes_count_positive"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_replies" DROP CONSTRAINT IF EXISTS "CHK_reply_dislikes_count_positive"`,
    );

    // Drop new indexes
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_user_comment_reaction"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "UQ_user_reply_reaction"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_comment_reactions_reaction_type"`,
    );

    // Remove reaction_type column
    await queryRunner.query(
      `ALTER TABLE "comment_reactions" DROP COLUMN IF EXISTS "reaction_type"`,
    );

    // Rename back to comment_likes
    await queryRunner.query(
      `ALTER TABLE "comment_reactions" RENAME COLUMN "reaction_id" TO "like_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "comment_reactions" RENAME TO "comment_likes"`,
    );

    // Drop enum type
    await queryRunner.query(
      `DROP TYPE IF EXISTS "comment_reactions_reaction_type_enum"`,
    );

    // Recreate old constraints and triggers
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_user_comment_like" ON "comment_likes" ("user_id", "comment_id") WHERE "comment_id" IS NOT NULL`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "UQ_user_reply_like" ON "comment_likes" ("user_id", "reply_id") WHERE "reply_id" IS NOT NULL`,
    );
  }
}
