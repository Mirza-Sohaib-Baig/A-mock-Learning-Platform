import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTimezoneToUserProfile1757300000000
  implements MigrationInterface
{
  name = 'AddTimezoneToUserProfile1757300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add timezone column to user_profile table
    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "timezone" varchar DEFAULT 'UTC'
        `);

    // Add comment for documentation
    await queryRunner.query(`
            COMMENT ON COLUMN "user_profile"."timezone" IS 'User timezone preference (e.g., America/New_York, Europe/London, UTC)'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove timezone column
    await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "timezone"
        `);
  }
}
