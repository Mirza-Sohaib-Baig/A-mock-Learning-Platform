import { MigrationInterface, QueryRunner } from "typeorm";

export class AddThemeToUserProfile1755096000000 implements MigrationInterface {
    name = 'AddThemeToUserProfile1755096000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // First create the enum type if it doesn't exist
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_profile_theme_enum') THEN
                    CREATE TYPE user_profile_theme_enum AS ENUM('dark', 'light');
                END IF;
            END $$;
        `);

        // Add the theme column to user_profile table
        await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN "theme" user_profile_theme_enum DEFAULT 'light'
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove the theme column
        await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN "theme"
        `);

        // Drop the enum type (only if no other tables are using it)
        await queryRunner.query(`
            DROP TYPE IF EXISTS user_profile_theme_enum
        `);
    }
} 