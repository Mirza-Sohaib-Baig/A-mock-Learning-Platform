import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAccessTypeToEvents1764109085000 implements MigrationInterface {
  name = 'AddAccessTypeToEvents1764109085000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create enum type for access_type
    await queryRunner.query(`
      DO $$ BEGIN
        CREATE TYPE "access_type_enum" AS ENUM('free', 'paid');
      EXCEPTION
        WHEN duplicate_object THEN null;
      END $$;
    `);

    // Add access_type column with default value 'free'
    await queryRunner.query(`
      ALTER TABLE "events"
      ADD COLUMN "access_type" "access_type_enum" NOT NULL DEFAULT 'free'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop column
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "access_type"`);

    // Drop enum type
    await queryRunner.query(`DROP TYPE IF EXISTS "access_type_enum"`);
  }
}

