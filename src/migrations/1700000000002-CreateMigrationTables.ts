import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMigrationTables1754301749656 implements MigrationInterface {
    name = 'CreateMigrationTables1754301749656'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create drizzle_migrations table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "drizzle_migrations" (
                "id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "hash" text NOT NULL,
                "applied_at" timestamp without time zone DEFAULT now(),
                CONSTRAINT "PK_drizzle_migrations_id" PRIMARY KEY ("id")
            )
        `);

        // Create migrations table (for legacy migration tracking)
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "migrations" (
                "id" SERIAL NOT NULL,
                "timestamp" bigint NOT NULL,
                "name" character varying NOT NULL,
                CONSTRAINT "PK_migrations_id" PRIMARY KEY ("id")
            )
        `);

        // Create indexes
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_drizzle_migrations_hash" ON "drizzle_migrations" ("hash")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_migrations_timestamp" ON "migrations" ("timestamp")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_migrations_name" ON "migrations" ("name")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_migrations_name"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_migrations_timestamp"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_drizzle_migrations_hash"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE IF EXISTS "migrations"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "drizzle_migrations"`);
    }
}
