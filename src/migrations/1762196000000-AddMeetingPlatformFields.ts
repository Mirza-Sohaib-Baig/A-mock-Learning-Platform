import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMeetingPlatformFields1762196000000 implements MigrationInterface {
    name = 'AddMeetingPlatformFields1762196000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create enum type for meeting platform
        await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "public"."meeting_platform_enum" AS ENUM('google_meet', 'microsoft_teams', 'zoom', 'custom');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

        // Add columns to events table
        await queryRunner.query(`
            ALTER TABLE "events"
            ADD COLUMN IF NOT EXISTS "meeting_id" VARCHAR(255),
            ADD COLUMN IF NOT EXISTS "meeting_passcode" VARCHAR(255),
            ADD COLUMN IF NOT EXISTS "meeting_platform" meeting_platform_enum
        `);

        // Add column to webinars table
        await queryRunner.query(`
            ALTER TABLE "webinars"
            ADD COLUMN IF NOT EXISTS "meetingPlatform" meeting_platform_enum
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove columns from events table
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_platform"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_passcode"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_id"`);

        // Remove column from webinars table
        await queryRunner.query(`ALTER TABLE "webinars" DROP COLUMN IF EXISTS "meetingPlatform"`);

        // Drop enum type
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."meeting_platform_enum"`);
    }
}


