import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateLearnerDashboardTables1757000000000
  implements MigrationInterface
{
  name = 'CreateLearnerDashboardTables1757000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create webinars table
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
                "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
                "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_webinar_id" PRIMARY KEY ("webinarId")
            )
        `);

    // Create webinar_registrations table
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

    // Create learner_activities table
    await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "learner_activities" (
                "activityId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "userId" uuid NOT NULL,
                "courseId" uuid,
                "activityType" character varying NOT NULL,
                "activityDescription" character varying(255),
                "durationMinutes" integer NOT NULL DEFAULT 0,
                "metadata" jsonb,
                "activityDate" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_learner_activity_id" PRIMARY KEY ("activityId")
            )
        `);

    // Add webinar status enum constraint
    await queryRunner.query(`
            ALTER TABLE "webinars" ADD CONSTRAINT "CHK_webinar_status" 
            CHECK ("status" IN ('scheduled', 'live', 'completed', 'cancelled'))
        `);

    // Add registration status enum constraint
    await queryRunner.query(`
            ALTER TABLE "webinar_registrations" ADD CONSTRAINT "CHK_registration_status" 
            CHECK ("registrationStatus" IN ('registered', 'attended', 'cancelled', 'no_show'))
        `);

    // Add activity type enum constraint
    await queryRunner.query(`
            ALTER TABLE "learner_activities" ADD CONSTRAINT "CHK_activity_type" 
            CHECK ("activityType" IN ('course_access', 'lesson_completion', 'quiz_attempt', 'assignment_submission', 'resource_download', 'video_watch', 'discussion_post', 'exam_attempt'))
        `);

    // Create indexes for webinars
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_scheduled_date" ON "webinars" ("scheduledDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_status" ON "webinars" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_instructor" ON "webinars" ("instructorId")`,
    );

    // Create indexes for webinar_registrations
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_registration_webinar" ON "webinar_registrations" ("webinarId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_registration_user" ON "webinar_registrations" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_webinar_registration_status" ON "webinar_registrations" ("registrationStatus")`,
    );

    // Create indexes for learner_activities
    await queryRunner.query(
      `CREATE INDEX "IDX_learner_activity_user" ON "learner_activities" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_learner_activity_course" ON "learner_activities" ("courseId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_learner_activity_type" ON "learner_activities" ("activityType")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_learner_activity_date" ON "learner_activities" ("activityDate")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_learner_activity_user_date" ON "learner_activities" ("userId", "activityDate")`,
    );

    // Add foreign key constraints
    await queryRunner.query(`
            ALTER TABLE "webinars" ADD CONSTRAINT "FK_webinar_instructor" 
            FOREIGN KEY ("instructorId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "webinar_registrations" ADD CONSTRAINT "FK_webinar_registration_webinar" 
            FOREIGN KEY ("webinarId") REFERENCES "webinars"("webinarId") ON DELETE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "webinar_registrations" ADD CONSTRAINT "FK_webinar_registration_user" 
            FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "learner_activities" ADD CONSTRAINT "FK_learner_activity_user" 
            FOREIGN KEY ("userId") REFERENCES "lms_user"("user_id") ON DELETE CASCADE
        `);

    await queryRunner.query(`
            ALTER TABLE "learner_activities" ADD CONSTRAINT "FK_learner_activity_course" 
            FOREIGN KEY ("courseId") REFERENCES "course"("course_id") ON DELETE SET NULL
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key constraints
    await queryRunner.query(
      `ALTER TABLE "learner_activities" DROP CONSTRAINT "FK_learner_activity_course"`,
    );
    await queryRunner.query(
      `ALTER TABLE "learner_activities" DROP CONSTRAINT "FK_learner_activity_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "webinar_registrations" DROP CONSTRAINT "FK_webinar_registration_user"`,
    );
    await queryRunner.query(
      `ALTER TABLE "webinar_registrations" DROP CONSTRAINT "FK_webinar_registration_webinar"`,
    );
    await queryRunner.query(
      `ALTER TABLE "webinars" DROP CONSTRAINT "FK_webinar_instructor"`,
    );

    // Drop indexes
    await queryRunner.query(`DROP INDEX "IDX_learner_activity_user_date"`);
    await queryRunner.query(`DROP INDEX "IDX_learner_activity_date"`);
    await queryRunner.query(`DROP INDEX "IDX_learner_activity_type"`);
    await queryRunner.query(`DROP INDEX "IDX_learner_activity_course"`);
    await queryRunner.query(`DROP INDEX "IDX_learner_activity_user"`);
    await queryRunner.query(`DROP INDEX "IDX_webinar_registration_status"`);
    await queryRunner.query(`DROP INDEX "IDX_webinar_registration_user"`);
    await queryRunner.query(`DROP INDEX "IDX_webinar_registration_webinar"`);
    await queryRunner.query(`DROP INDEX "IDX_webinar_instructor"`);
    await queryRunner.query(`DROP INDEX "IDX_webinar_status"`);
    await queryRunner.query(`DROP INDEX "IDX_webinar_scheduled_date"`);

    // Drop tables
    await queryRunner.query(`DROP TABLE "learner_activities"`);
    await queryRunner.query(`DROP TABLE "webinar_registrations"`);
    await queryRunner.query(`DROP TABLE "webinars"`);
  }
}

