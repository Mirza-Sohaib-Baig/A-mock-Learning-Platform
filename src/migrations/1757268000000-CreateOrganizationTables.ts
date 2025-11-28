import { MigrationInterface, QueryRunner } from 'typeorm';

export class CreateOrganizationTables1757268000000
  implements MigrationInterface
{
  name = 'CreateOrganizationTables1757268000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create organization table if it doesn't exist
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "organization" (
        "organization_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "name" character varying(255) NOT NULL,
        "address" character varying(255),
        "email" character varying(255),
        "logo_url" text,
        "config" jsonb,
        "created_at" timestamp without time zone DEFAULT now(),
        "updated_at" timestamp without time zone DEFAULT now(),
        CONSTRAINT "organization_pkey" PRIMARY KEY ("organization_id"),
        CONSTRAINT "organization_name_key" UNIQUE ("name")
      )
    `);

    // Add missing columns to existing organization table
    await queryRunner.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization' AND column_name = 'status') THEN
          ALTER TABLE "organization" ADD COLUMN "status" character varying(50) DEFAULT 'active';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization' AND column_name = 'description') THEN
          ALTER TABLE "organization" ADD COLUMN "description" text;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization' AND column_name = 'phone_number') THEN
          ALTER TABLE "organization" ADD COLUMN "phone_number" character varying(20);
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'organization' AND column_name = 'website') THEN
          ALTER TABLE "organization" ADD COLUMN "website" character varying(100);
        END IF;
      END $$;
    `);

    // Create user_org table if it doesn't exist
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_org" (
        "user_org_id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "user_id" uuid,
        "organization_id" uuid,
        "is_admin" boolean DEFAULT false,
        "role" character varying,
        "updated_at" timestamp without time zone DEFAULT now(),
        CONSTRAINT "user_org_pkey" PRIMARY KEY ("user_org_id")
      )
    `);

    // Add missing columns to existing user_org table
    await queryRunner.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_org' AND column_name = 'status') THEN
          ALTER TABLE "user_org" ADD COLUMN "status" character varying(50) DEFAULT 'active';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_org' AND column_name = 'joined_at') THEN
          ALTER TABLE "user_org" ADD COLUMN "joined_at" timestamp without time zone;
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'user_org' AND column_name = 'created_at') THEN
          ALTER TABLE "user_org" ADD COLUMN "created_at" timestamp without time zone DEFAULT now();
        END IF;
        -- Add unique constraint if it doesn't exist
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints 
          WHERE constraint_name = 'user_org_user_id_organization_id_key' 
          AND table_name = 'user_org'
        ) THEN
          ALTER TABLE "user_org" ADD CONSTRAINT "user_org_user_id_organization_id_key" UNIQUE ("user_id", "organization_id");
        END IF;
      END $$;
    `);

    // Create indexes if they don't exist
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "organization_name_idx" ON "organization" ("name")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "organization_status_idx" ON "organization" ("status")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "organization_created_at_idx" ON "organization" ("created_at")`,
    );

    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "user_org_user_id_idx" ON "user_org" ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "user_org_organization_id_idx" ON "user_org" ("organization_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "user_org_is_admin_idx" ON "user_org" ("is_admin")`,
    );
    await queryRunner.query(
      `CREATE INDEX IF NOT EXISTS "user_org_status_idx" ON "user_org" ("status")`,
    );

    // Create foreign keys if they don't exist
    await queryRunner.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints 
          WHERE constraint_name = 'user_org_user_id_fkey' 
          AND table_name = 'user_org'
        ) THEN
          ALTER TABLE "user_org" 
          ADD CONSTRAINT "user_org_user_id_fkey" 
          FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
        END IF;
      END $$;
    `);

    await queryRunner.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM information_schema.table_constraints 
          WHERE constraint_name = 'user_org_organization_id_fkey' 
          AND table_name = 'user_org'
        ) THEN
          ALTER TABLE "user_org" 
          ADD CONSTRAINT "user_org_organization_id_fkey" 
          FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
        END IF;
      END $$;
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys if they exist
    await queryRunner.query(
      `ALTER TABLE "user_org" DROP CONSTRAINT IF EXISTS "user_org_user_id_fkey"`,
    );
    await queryRunner.query(
      `ALTER TABLE "user_org" DROP CONSTRAINT IF EXISTS "user_org_organization_id_fkey"`,
    );

    // Drop indexes if they exist
    await queryRunner.query(`DROP INDEX IF EXISTS "user_org_status_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "user_org_is_admin_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "user_org_organization_id_idx"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "user_org_user_id_idx"`);
    await queryRunner.query(
      `DROP INDEX IF EXISTS "organization_created_at_idx"`,
    );
    await queryRunner.query(`DROP INDEX IF EXISTS "organization_status_idx"`);
    await queryRunner.query(`DROP INDEX IF EXISTS "organization_name_idx"`);

    // Drop tables if they exist
    await queryRunner.query(`DROP TABLE IF EXISTS "user_org"`);
    await queryRunner.query(`DROP TABLE IF EXISTS "organization"`);
  }
}
