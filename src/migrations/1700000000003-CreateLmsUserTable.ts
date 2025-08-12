import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateLmsUserTable1754301749657 implements MigrationInterface {
    name = 'CreateLmsUserTable1754301749657'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create lms_user table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "lms_user" (
                "user_id" uuid NOT NULL DEFAULT gen_random_uuid(),
                "first_name" character varying,
                "last_name" character varying,
                "image_url" text,
                "username" character varying NOT NULL,
                "password" character varying,
                "email" character varying NOT NULL,
                "custom_fields" jsonb NOT NULL DEFAULT '{}',
                "config" jsonb NOT NULL DEFAULT '{}',
                "auth0_user_id" character varying,
                "subscription_ids" text[] DEFAULT '{}',
                "stripe_sub_id" text,
                "stripe_sub_expiration_date" timestamp without time zone,
                "stripe_customer_id" text,
                "subscription_product_names" text[] NOT NULL DEFAULT '{}',
                "subscription_last_webhook_timestamp" bigint,
                "date_created" timestamp without time zone NOT NULL DEFAULT now(),
                "last_active" timestamp without time zone,
                "phone_number" character varying,
                "department" character varying,
                "join_date" timestamp without time zone,
                "status" integer NOT NULL DEFAULT 1,
                CONSTRAINT "PK_lms_user_id" PRIMARY KEY ("user_id")
            )
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_lms_user_username" ON "lms_user" ("username")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_lms_user_email" ON "lms_user" ("email")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_lms_user_auth0" ON "lms_user" ("auth0_user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_lms_user_stripe_customer" ON "lms_user" ("stripe_customer_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_lms_user_status" ON "lms_user" ("status")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_lms_user_created" ON "lms_user" ("date_created")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lms_user_created"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lms_user_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lms_user_stripe_customer"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lms_user_auth0"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lms_user_email"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_lms_user_username"`);

        // Drop table
        await queryRunner.query(`DROP TABLE IF EXISTS "lms_user"`);
    }
}
