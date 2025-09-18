import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProfileVisibilitySettings1755200000000
  implements MigrationInterface
{
  name = 'AddProfileVisibilitySettings1755200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add visibility control columns to user_profile table
    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "profile_information_visible" boolean NOT NULL DEFAULT true
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "bio_visible" boolean NOT NULL DEFAULT true
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "skills_interests_visible" boolean NOT NULL DEFAULT true
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "learning_goals_visible" boolean NOT NULL DEFAULT true
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "employment_history_visible" boolean NOT NULL DEFAULT false
        `);

    // Add comments for documentation
    await queryRunner.query(`
            COMMENT ON COLUMN "user_profile"."profile_information_visible" IS 'Controls visibility of basic profile information (LinkedIn, Website, Portfolio)'
        `);

    await queryRunner.query(`
            COMMENT ON COLUMN "user_profile"."bio_visible" IS 'Controls visibility of user bio section'
        `);

    await queryRunner.query(`
            COMMENT ON COLUMN "user_profile"."skills_interests_visible" IS 'Controls visibility of skills and interests section'
        `);

    await queryRunner.query(`
            COMMENT ON COLUMN "user_profile"."learning_goals_visible" IS 'Controls visibility of learning goals section'
        `);

    await queryRunner.query(`
            COMMENT ON COLUMN "user_profile"."employment_history_visible" IS 'Controls visibility of employment history section (default hidden for privacy)'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove visibility control columns
    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "employment_history_visible"
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "learning_goals_visible"
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "skills_interests_visible"
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "bio_visible"
        `);

    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "profile_information_visible"
        `);
  }
}
