import { MigrationInterface, QueryRunner } from "typeorm";

export class AddScheduledStatusToEvents1762198000000 implements MigrationInterface {
    name = 'AddScheduledStatusToEvents1762198000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add 'scheduled' to the events_status_enum
        // Note: PostgreSQL requires new enum values to be committed before they can be used
        // We use the connection's query method directly (outside queryRunner) to auto-commit
        const connection = queryRunner.connection;

        // Use connection.query() which operates outside the migration transaction
        await connection.query(`
            DO $$ BEGIN
                ALTER TYPE "public"."events_status_enum" ADD VALUE 'scheduled';
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Note: We cannot remove a value from a PostgreSQL enum type easily
        // If you need to remove 'scheduled', you would need to:
        // 1. Create a new enum without 'scheduled'
        // 2. Update all rows to use the new enum
        // 3. Drop the old enum and rename the new one
        // This is left as a manual operation if needed
    }
}

