import { MigrationInterface, QueryRunner } from 'typeorm';

export class DropWebinarsTables1762197000000 implements MigrationInterface {
  name = 'DropWebinarsTables1762197000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints first
    await queryRunner.query(`
      ALTER TABLE "webinar_registrations"
      DROP CONSTRAINT IF EXISTS "FK_webinar_registration_user"
    `);

    await queryRunner.query(`
      ALTER TABLE "webinar_registrations"
      DROP CONSTRAINT IF EXISTS "FK_webinar_registration_webinar"
    `);

    await queryRunner.query(`
      ALTER TABLE "webinars"
      DROP CONSTRAINT IF EXISTS "FK_webinar_instructor"
    `);

    // Drop indexes
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_webinar_registration_status"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_webinar_registration_user"`,
    );
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_webinar_registration_webinar"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_webinar_instructor"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "IDX_webinar_status"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "IDX_webinar_scheduled_date"`,
    );

    // Drop constraints
    await queryRunner.query(`
      ALTER TABLE "webinar_registrations"
      DROP CONSTRAINT IF EXISTS "CHK_registration_status"
    `);

    await queryRunner.query(`
      ALTER TABLE "webinars"
      DROP CONSTRAINT IF EXISTS "CHK_webinar_status"
    `);

    // Drop tables
    await queryRunner.query(`DROP TABLE IF EXISTS "webinar_registrations"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "webinars"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Recreate webinars table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "webinars" (
        "webinarId" uuid NOT NULL DEFAULT gen_random_uuid(),
        "title" character varying(255) NOT NULL,
        "description" text,
        "scheduledDate" TIMESTAMP NOT NULL,
        "duration" integer NOT NULL,
        "instructorId" uuid NOT NULL,
        "meetingLink" character varying(255),
        "meetingId" character varying(255),
        "passcode" character varying(255),
        "maxCapacity" integer NOT NULL DEFAULT 100,
        "currentRegistrations" integer NOT NULL DEFAULT 0,
        "status" character varying NOT NULL DEFAULT 'scheduled',
        "imageUrl" text,
        "metadata" jsonb,
        "meetingPlatform" meeting_platform_enum,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_webinar_id" PRIMARY KEY ("webinarId")
      )
    `);

    // Recreate webinar_registrations table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "webinar_registrations" (
        "registrationId" uuid NOT NULL DEFAULT gen_random_uuid(),
        "webinarId" uuid NOT NULL,
        "userId" uuid NOT NULL,
        "registrationStatus" character varying NOT NULL DEFAULT 'registered',
        "attendedAt" TIMESTAMP,
        "metadata" jsonb,
        "registeredAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
        CONSTRAINT "PK_webinar_registration_id" PRIMARY KEY ("registrationId"),
        CONSTRAINT "UQ_webinar_user" UNIQUE ("webinarId", "userId")
      )
    `);

    // Recreate constraints
    await queryRunner.query(`
      ALTER TABLE "webinars"
      ADD CONSTRAINT "CHK_webinar_status"
      CHECK ("status" IN ('scheduled', 'live', 'completed', 'cancelled'))
    `);

    await queryRunner.query(`
      ALTER TABLE "webinar_registrations"
      ADD CONSTRAINT "CHK_registration_status"
      CHECK ("registrationStatus" IN ('registered', 'attended', 'cancelled', 'no_show'))
    `);

    // Recreate indexes
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_scheduled_date" ON "webinars" ("scheduledDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_status" ON "webinars" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_instructor" ON "webinars" ("instructorId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_registration_webinar" ON "webinar_registrations" ("webinarId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_registration_user" ON "webinar_registrations" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_registration_status" ON "webinar_registrations" ("registrationStatus")`,
    );

    // Recreate foreign keys
    await queryRunner.query(`
      ALTER TABLE "webinars"
      ADD CONSTRAINT "FK_webinar_instructor"
      FOREIGN KEY ("instructorId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "webinar_registrations"
      ADD CONSTRAINT "FK_webinar_registration_webinar"
      FOREIGN KEY ("webinarId") REFERENCES "webinars"("webinarId") ON DELETE CASCADE
    `);

    await queryRunner.query(`
      ALTER TABLE "webinar_registrations"
      ADD CONSTRAINT "FK_webinar_registration_user"
      FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
    `);
  }
}
