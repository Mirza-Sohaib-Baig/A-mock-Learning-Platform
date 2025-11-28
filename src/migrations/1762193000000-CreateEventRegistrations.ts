import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEventRegistrations1762193000000
  implements MigrationInterface
{
  name = 'CreateEventRegistrations1762193000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."event_registrations_status_enum" AS ENUM('registered','waitlisted','cancelled','attended','no_show')`,
    );
    await queryRunner.query(`
          CREATE TABLE "event_registrations" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "event_id" uuid NOT NULL,
            "user_id" uuid NOT NULL,
            "status" "public"."event_registrations_status_enum" NOT NULL DEFAULT 'registered',
            "registered_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "attended_at" TIMESTAMP WITH TIME ZONE,
            CONSTRAINT "PK_event_registrations_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_event_user" UNIQUE ("event_id","user_id"),
            CONSTRAINT "FK_event_reg_event" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE,
            CONSTRAINT "FK_event_reg_user" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
          )
        `);
    await queryRunner.query(
      `CREATE INDEX "IDX_event_reg_user" ON "event_registrations" ("user_id","status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_event_reg_event" ON "event_registrations" ("event_id")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_event_reg_event"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_event_reg_user"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "event_registrations"`);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."event_registrations_status_enum"`,
    );
  }
}
