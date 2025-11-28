import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateEventsOnly1762192000000 implements MigrationInterface {
  name = 'CreateEventsOnly1762192000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."events_type_enum" AS ENUM('coach', 'webinar', 'group_coaching')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."events_host_role_enum" AS ENUM('learner', 'instructor', 'company_admin')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."events_visibility_enum" AS ENUM('public', 'org', 'private')`,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."events_status_enum" AS ENUM('published', 'completed', 'cancelled')`,
    );

    await queryRunner.query(`CREATE TABLE "events" (
            "id" uuid NOT NULL DEFAULT gen_random_uuid(),
            "title" character varying(200) NOT NULL,
            "description" text,
            "type" "public"."events_type_enum" NOT NULL,
            "host_id" uuid,
            "host_name" character varying(120) NOT NULL,
            "host_role" "public"."events_host_role_enum" NOT NULL,
            "meeting_link" character varying(255),
            "start_time" TIMESTAMP WITH TIME ZONE NOT NULL,
            "end_time" TIMESTAMP WITH TIME ZONE NOT NULL,
            "capacity" integer,
            "price_cents" integer,
            "currency" character(3) NOT NULL DEFAULT 'USD',
            "registration_required" boolean NOT NULL DEFAULT true,
            "visibility" "public"."events_visibility_enum" NOT NULL DEFAULT 'public',
            "status" "public"."events_status_enum" NOT NULL DEFAULT 'published',
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_events_id" PRIMARY KEY ("id")
        )`);

    await queryRunner.query(
      `CREATE INDEX "IDX_events_start_time" ON "events" ("start_time")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_events_type" ON "events" ("type")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_events_host_role" ON "events" ("host_role")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_events_host_role"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_events_type"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_events_start_time"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "events"`);
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."events_status_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."events_visibility_enum"`,
    );
    await queryRunner.query(
      `DROP TYPE IF EXISTS "public"."events_host_role_enum"`,
    );
    await queryRunner.query(`DROP TYPE IF EXISTS "public"."events_type_enum"`);
  }
}
