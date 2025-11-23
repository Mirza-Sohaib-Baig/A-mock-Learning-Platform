import { MigrationInterface, QueryRunner } from "typeorm";

export class ChangeEventsStatusDefaultToScheduled1762198000001 implements MigrationInterface {
    name = 'ChangeEventsStatusDefaultToScheduled1762198000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Update the default value of the status column to 'scheduled'
        // This must be in a separate migration after the enum value is added
        await queryRunner.query(`
            ALTER TABLE "events"
            ALTER COLUMN "status" SET DEFAULT 'scheduled';
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Revert the default value back to 'published'
        await queryRunner.query(`
            ALTER TABLE "events"
            ALTER COLUMN "status" SET DEFAULT 'published';
        `);
    }
}


