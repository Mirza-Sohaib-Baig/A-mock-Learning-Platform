import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePermissionAndRoleTables1754301749658 implements MigrationInterface {
    name = 'CreatePermissionAndRoleTables1754301749658'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create permission table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "permission" (
                "name" character varying NOT NULL,
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "module" character varying NOT NULL,
                "function" character varying NOT NULL,
                "action" character varying NOT NULL,
                "isActive" boolean NOT NULL DEFAULT true,
                CONSTRAINT "PK_permission_id" PRIMARY KEY ("id")
            )
        `);

        // Create role table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "role" (
                "name" character varying NOT NULL,
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                "status" boolean NOT NULL DEFAULT true,
                "description" text,
                CONSTRAINT "PK_role_id" PRIMARY KEY ("id")
            )
        `);

        // Create role_permissions junction table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "role_permissions" (
                "role_id" uuid NOT NULL,
                "permission_id" uuid NOT NULL,
                CONSTRAINT "PK_role_permissions" PRIMARY KEY ("role_id", "permission_id")
            )
        `);

        // Create user_roles junction table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_roles" (
                "user_id" uuid NOT NULL,
                "role_id" uuid NOT NULL,
                CONSTRAINT "PK_user_roles" PRIMARY KEY ("user_id", "role_id")
            )
        `);

        // Create user_permissions junction table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "user_permissions" (
                "user_id" uuid NOT NULL,
                "permission_id" uuid NOT NULL,
                CONSTRAINT "PK_user_permissions" PRIMARY KEY ("user_id", "permission_id")
            )
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_permission_module" ON "permission" ("module")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_permission_function" ON "permission" ("function")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_permission_action" ON "permission" ("action")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_permission_active" ON "permission" ("isActive")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_role_name" ON "role" ("name")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_role_status" ON "role" ("status")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_role_created" ON "role" ("createdAt")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_role_permissions_role" ON "role_permissions" ("role_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_role_permissions_permission" ON "role_permissions" ("permission_id")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_roles_user" ON "user_roles" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_roles_role" ON "user_roles" ("role_id")`);
        
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_permissions_user" ON "user_permissions" ("user_id")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_user_permissions_permission" ON "user_permissions" ("permission_id")`);

        // Add foreign key constraints
        await queryRunner.query(`
            ALTER TABLE "role_permissions" 
            ADD CONSTRAINT "FK_role_permissions_role_id" 
            FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "role_permissions" 
            ADD CONSTRAINT "FK_role_permissions_permission_id" 
            FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "user_roles" 
            ADD CONSTRAINT "FK_user_roles_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "user_roles" 
            ADD CONSTRAINT "FK_user_roles_role_id" 
            FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);

        await queryRunner.query(`
            ALTER TABLE "user_permissions" 
            ADD CONSTRAINT "FK_user_permissions_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "user_permissions" 
            ADD CONSTRAINT "FK_user_permissions_permission_id" 
            FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE NO ACTION ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraints
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT IF EXISTS "FK_user_permissions_permission_id"`);
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT IF EXISTS "FK_user_permissions_user_id"`);
        await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT IF EXISTS "FK_user_roles_role_id"`);
        await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT IF EXISTS "FK_user_roles_user_id"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT IF EXISTS "FK_role_permissions_permission_id"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT IF EXISTS "FK_role_permissions_role_id"`);

        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_permissions_permission"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_permissions_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_roles_role"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_user_roles_user"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_role_permissions_permission"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_role_permissions_role"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_role_created"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_role_status"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_role_name"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_permission_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_permission_action"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_permission_function"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_permission_module"`);

        // Drop tables
        await queryRunner.query(`DROP TABLE IF EXISTS "user_permissions"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "user_roles"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "role_permissions"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "role"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permission"`);
    }
}
