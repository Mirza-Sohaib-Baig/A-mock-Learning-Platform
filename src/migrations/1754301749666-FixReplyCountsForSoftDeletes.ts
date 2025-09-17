import { MigrationInterface, QueryRunner } from 'typeorm';

export class FixReplyCountsForSoftDeletes1754301749666
  implements MigrationInterface
{
  name = 'FixReplyCountsForSoftDeletes1754301749666';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop existing trigger for replies count
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trigger_update_replies_count ON comment_replies`,
    );
    await queryRunner.query(`DROP FUNCTION IF EXISTS update_replies_count()`);

    // Create updated trigger function that handles soft deletes properly
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION update_replies_count()
      RETURNS TRIGGER AS $$
      BEGIN
        IF TG_OP = 'INSERT' THEN
          -- Only count if the reply is active
          IF NEW.is_active = true THEN
            UPDATE course_comments SET replies_count = replies_count + 1 WHERE comment_id = NEW.comment_id;
            IF NEW.parent_reply_id IS NOT NULL THEN
              UPDATE comment_replies SET nested_replies_count = nested_replies_count + 1 WHERE reply_id = NEW.parent_reply_id;
            END IF;
          END IF;
          RETURN NEW;
        ELSIF TG_OP = 'UPDATE' THEN
          -- Handle is_active flag changes (soft delete/undelete)
          IF OLD.is_active = true AND NEW.is_active = false THEN
            -- Reply was soft-deleted
            UPDATE course_comments SET replies_count = replies_count - 1 WHERE comment_id = NEW.comment_id;
            IF NEW.parent_reply_id IS NOT NULL THEN
              UPDATE comment_replies SET nested_replies_count = nested_replies_count - 1 WHERE reply_id = NEW.parent_reply_id;
            END IF;
            -- Also decrease count for all nested replies of this reply
            UPDATE course_comments SET replies_count = replies_count - (
              SELECT COUNT(*) FROM comment_replies 
              WHERE parent_reply_id = NEW.reply_id AND is_active = true
            ) WHERE comment_id = NEW.comment_id;
          ELSIF OLD.is_active = false AND NEW.is_active = true THEN
            -- Reply was restored
            UPDATE course_comments SET replies_count = replies_count + 1 WHERE comment_id = NEW.comment_id;
            IF NEW.parent_reply_id IS NOT NULL THEN
              UPDATE comment_replies SET nested_replies_count = nested_replies_count + 1 WHERE reply_id = NEW.parent_reply_id;
            END IF;
          END IF;
          RETURN NEW;
        ELSIF TG_OP = 'DELETE' THEN
          -- Handle actual hard deletes (if they ever happen)
          IF OLD.is_active = true THEN
            UPDATE course_comments SET replies_count = replies_count - 1 WHERE comment_id = OLD.comment_id;
            IF OLD.parent_reply_id IS NOT NULL THEN
              UPDATE comment_replies SET nested_replies_count = nested_replies_count - 1 WHERE reply_id = OLD.parent_reply_id;
            END IF;
          END IF;
          RETURN OLD;
        END IF;
        RETURN NULL;
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Create new trigger that handles INSERT, UPDATE, and DELETE
    await queryRunner.query(`
      CREATE TRIGGER trigger_update_replies_count
      AFTER INSERT OR UPDATE OR DELETE ON comment_replies
      FOR EACH ROW EXECUTE FUNCTION update_replies_count();
    `);

    // Also create a function to fix existing reply counts
    await queryRunner.query(`
      CREATE OR REPLACE FUNCTION fix_reply_counts()
      RETURNS void AS $$
      BEGIN
        -- Fix course_comments reply counts
        UPDATE course_comments SET replies_count = (
          SELECT COUNT(*) 
          FROM comment_replies 
          WHERE comment_id = course_comments.comment_id 
          AND is_active = true
        );
        
        -- Fix comment_replies nested reply counts
        UPDATE comment_replies SET nested_replies_count = (
          SELECT COUNT(*) 
          FROM comment_replies AS nested 
          WHERE nested.parent_reply_id = comment_replies.reply_id 
          AND nested.is_active = true
        );
        
        RAISE NOTICE 'Reply counts have been fixed';
      END;
      $$ LANGUAGE plpgsql;
    `);

    // Execute the fix function to correct existing data
    await queryRunner.query(`SELECT fix_reply_counts();`);

    // Drop the temporary fix function
    await queryRunner.query(`DROP FUNCTION IF EXISTS fix_reply_counts();`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the updated trigger
    await queryRunner.query(
      `DROP TRIGGER IF EXISTS trigger_update_replies_count ON comment_replies`,
    );
    await queryRunner.query(`DROP FUNCTION IF EXISTS update_replies_count()`);

    // Recreate the old trigger (simplified version)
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
}
