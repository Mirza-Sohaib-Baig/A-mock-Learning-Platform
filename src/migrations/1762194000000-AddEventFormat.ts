import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEventFormat1762194000000 implements MigrationInterface {
  name = 'AddEventFormat1762194000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."events_format_enum" AS ENUM('online','in_person','hybrid')`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" ADD COLUMN "format" "public"."events_format_enum" NOT NULL DEFAULT 'online'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "events" DROP COLUMN "format"`);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."events_format_enum"`,
    );
  }
}
