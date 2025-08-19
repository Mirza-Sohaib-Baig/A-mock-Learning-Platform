import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMissingRolePermissionTables1755092000000 implements MigrationInterface {
    name = 'CreateMissingRolePermissionTables1755092000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        console.log('🚀 Starting migration: CreateMissingRolePermissionTables');
        
        // Check if UUID extension exists, if not create it
        const uuidExtensionExists = await queryRunner.query(`
            SELECT 1 FROM pg_extension WHERE extname = 'uuid-ossp'
        `);
        
        if (uuidExtensionExists.length === 0) {
            console.log('📦 Creating UUID extension...');
            await queryRunner.query(`CREATE EXTENSION IF NOT EXISTS "uuid-ossp"`);
            console.log('✅ UUID extension created');
        } else {
            console.log('ℹ️ UUID extension already exists');
        }

        // Check if role table exists
        const roleTableExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'role'
        `);

        if (roleTableExists.length === 0) {
            console.log('👥 Creating role table...');
            await queryRunner.query(`
                CREATE TABLE "role" (
                    "name" character varying NOT NULL,
                    "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                    "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                    "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                    "status" boolean NOT NULL DEFAULT true,
                    "description" text,
                    CONSTRAINT "PK_role_id" PRIMARY KEY ("id")
                )
            `);
            console.log('✅ Role table created');
        } else {
            console.log('ℹ️ Role table already exists');
        }

        // Check if permission table exists
        const permissionTableExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'permission'
        `);

        if (permissionTableExists.length === 0) {
            console.log('🔐 Creating permission table...');
            await queryRunner.query(`
                CREATE TABLE "permission" (
                    "name" character varying NOT NULL,
                    "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                    "module" character varying NOT NULL,
                    "function" character varying NOT NULL,
                    "action" character varying NOT NULL,
                    "isActive" boolean NOT NULL DEFAULT true,
                    CONSTRAINT "PK_permission_id" PRIMARY KEY ("id")
                )
            `);
            console.log('✅ Permission table created');
        } else {
            console.log('ℹ️ Permission table already exists');
        }

        // Check if role_permissions junction table exists
        const rolePermissionsTableExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'role_permissions'
        `);

        if (rolePermissionsTableExists.length === 0) {
            console.log('🔗 Creating role_permissions junction table...');
            await queryRunner.query(`
                CREATE TABLE "role_permissions" (
                    "role_id" uuid NOT NULL,
                    "permission_id" uuid NOT NULL,
                    CONSTRAINT "PK_role_permissions" PRIMARY KEY ("role_id", "permission_id")
                )
            `);
            console.log('✅ Role_permissions table created');
        } else {
            console.log('ℹ️ Role_permissions table already exists');
        }

        // Check if user_roles junction table exists
        const userRolesTableExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'user_roles'
        `);

        if (userRolesTableExists.length === 0) {
            console.log('👤 Creating user_roles junction table...');
            await queryRunner.query(`
                CREATE TABLE "user_roles" (
                    "user_id" uuid NOT NULL,
                    "role_id" uuid NOT NULL,
                    CONSTRAINT "PK_user_roles" PRIMARY KEY ("user_id", "role_id")
                )
            `);
            console.log('✅ User_roles table created');
        } else {
            console.log('ℹ️ User_roles table already exists');
        }

        // Check if user_permissions junction table exists
        const userPermissionsTableExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'user_permissions'
        `);

        if (userPermissionsTableExists.length === 0) {
            console.log('🔑 Creating user_permissions junction table...');
            await queryRunner.query(`
                CREATE TABLE "user_permissions" (
                    "user_id" uuid NOT NULL,
                    "permission_id" uuid NOT NULL,
                    CONSTRAINT "PK_user_permissions" PRIMARY KEY ("user_id", "permission_id")
                )
            `);
            console.log('✅ User_permissions table created');
        } else {
            console.log('ℹ️ User_permissions table already exists');
        }

        // Add foreign key constraints only if they don't exist
        console.log('🔗 Adding foreign key constraints...');
        
        // First, clean up any orphaned data in role_permissions table
        console.log('🧹 Cleaning up orphaned data in role_permissions...');
        const orphanedRolePermissions = await queryRunner.query(`
            SELECT rp.role_id, rp.permission_id 
            FROM "role_permissions" rp 
            LEFT JOIN "role" r ON rp.role_id = r.id 
            WHERE r.id IS NULL
        `);
        
        if (orphanedRolePermissions.length > 0) {
            console.log(`🗑️ Found ${orphanedRolePermissions.length} orphaned role_permissions records, removing...`);
            await queryRunner.query(`
                DELETE FROM "role_permissions" 
                WHERE role_id NOT IN (SELECT id FROM "role")
            `);
            console.log('✅ Orphaned role_permissions cleaned up');
        } else {
            console.log('ℹ️ No orphaned role_permissions found');
        }
        
        // Check and add role_permissions foreign keys
        const rolePermissionsFKExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'FK_role_permissions_role_id' AND table_name = 'role_permissions'
        `);
        
        if (rolePermissionsFKExists.length === 0) {
            await queryRunner.query(`
                ALTER TABLE "role_permissions" 
                ADD CONSTRAINT "FK_role_permissions_role_id" 
                FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE
            `);
            console.log('✅ FK_role_permissions_role_id constraint added');
        } else {
            console.log('ℹ️ FK_role_permissions_role_id constraint already exists');
        }

        // Clean up orphaned permission references
        const orphanedPermissionRefs = await queryRunner.query(`
            SELECT rp.role_id, rp.permission_id 
            FROM "role_permissions" rp 
            LEFT JOIN "permission" p ON rp.permission_id = p.id 
            WHERE p.id IS NULL
        `);
        
        if (orphanedPermissionRefs.length > 0) {
            console.log(`🗑️ Found ${orphanedPermissionRefs.length} orphaned permission references, removing...`);
            await queryRunner.query(`
                DELETE FROM "role_permissions" 
                WHERE permission_id NOT IN (SELECT id FROM "permission")
            `);
            console.log('✅ Orphaned permission references cleaned up');
        } else {
            console.log('ℹ️ No orphaned permission references found');
        }
        
        const rolePermissionsPermissionFKExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = 'FK_role_permissions_permission_id' AND table_name = 'role_permissions'
        `);
        
        if (rolePermissionsPermissionFKExists.length === 0) {
            await queryRunner.query(`
                ALTER TABLE "role_permissions" 
                ADD CONSTRAINT "FK_role_permissions_permission_id" 
                FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE CASCADE ON UPDATE CASCADE
            `);
            console.log('✅ FK_role_permissions_permission_id constraint added');
        } else {
            console.log('ℹ️ FK_role_permissions_permission_id constraint already exists');
        }

        // Clean up orphaned user references in user_roles
        console.log('🧹 Cleaning up orphaned data in user_roles...');
        const orphanedUserRoles = await queryRunner.query(`
            SELECT ur.user_id, ur.role_id 
            FROM "user_roles" ur 
            LEFT JOIN "lms_user" u ON ur.user_id = u.user_id 
            WHERE u.user_id IS NULL
        `);
        
        if (orphanedUserRoles.length > 0) {
            console.log(`🗑️ Found ${orphanedUserRoles.length} orphaned user_roles records, removing...`);
            await queryRunner.query(`
                DELETE FROM "user_roles" 
                WHERE user_id NOT IN (SELECT user_id FROM "lms_user")
            `);
            console.log('✅ Orphaned user_roles cleaned up');
        } else {
            console.log('ℹ️ No orphaned user_roles found');
        }
        
        // Clean up orphaned role references in user_roles
        const orphanedUserRoleRefs = await queryRunner.query(`
            SELECT ur.user_id, ur.role_id 
            FROM "user_roles" ur 
            LEFT JOIN "role" r ON ur.role_id = r.id 
            WHERE r.id IS NULL
        `);
        
        if (orphanedUserRoleRefs.length > 0) {
            console.log(`🗑️ Found ${orphanedUserRoleRefs.length} orphaned role references, removing...`);
            await queryRunner.query(`
                DELETE FROM "user_roles" 
                WHERE role_id NOT IN (SELECT id FROM "role")
            `);
            console.log('✅ Orphaned role references cleaned up');
        } else {
            console.log('ℹ️ No orphaned role references found');
        }
        
        // Check if lms_user table exists before adding foreign key constraints
        const lmsUserTableExists = await queryRunner.query(`
            SELECT 1 FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = 'lms_user'
        `);
        
        if (lmsUserTableExists.length === 0) {
            console.log('⚠️ lms_user table does not exist, skipping user-related foreign key constraints');
        } else {
            // Check and add user_roles foreign keys
            const userRolesUserFKExists = await queryRunner.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_user_roles_user_id' AND table_name = 'user_roles'
            `);
            
            if (userRolesUserFKExists.length === 0) {
                await queryRunner.query(`
                    ALTER TABLE "user_roles" 
                    ADD CONSTRAINT "FK_user_roles_user_id" 
                    FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
                `);
                console.log('✅ FK_user_roles_user_id constraint added');
            } else {
                console.log('ℹ️ FK_user_roles_user_id constraint already exists');
            }
        }

            const userRolesRoleFKExists = await queryRunner.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_user_roles_role_id' AND table_name = 'user_roles'
            `);
            
            if (userRolesRoleFKExists.length === 0) {
                await queryRunner.query(`
                    ALTER TABLE "user_roles" 
                    ADD CONSTRAINT "FK_user_roles_role_id" 
                    FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE
                `);
                console.log('✅ FK_user_roles_role_id constraint added');
            } else {
                console.log('ℹ️ FK_user_roles_role_id constraint already exists');
            }
        }

        // Check and add user_permissions foreign keys
        if (lmsUserTableExists.length > 0) {
            const userPermissionsUserFKExists = await queryRunner.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_user_permissions_user_id' AND table_name = 'user_permissions'
            `);
            
            if (userPermissionsUserFKExists.length === 0) {
                await queryRunner.query(`
                    ALTER TABLE "user_permissions" 
                    ADD CONSTRAINT "FK_user_permissions_user_id" 
                    FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
                `);
                console.log('✅ FK_user_permissions_user_id constraint added');
            } else {
                console.log('ℹ️ FK_user_permissions_user_id constraint already exists');
            }
        }

        // Clean up orphaned data in user_permissions
        console.log('🧹 Cleaning up orphaned data in user_permissions...');
        const orphanedUserPermissions = await queryRunner.query(`
            SELECT up.user_id, up.permission_id 
            FROM "user_permissions" up 
            LEFT JOIN "lms_user" u ON up.user_id = u.user_id 
            WHERE u.user_id IS NULL
        `);
        
        if (orphanedUserPermissions.length > 0) {
            console.log(`🗑️ Found ${orphanedUserPermissions.length} orphaned user_permissions records, removing...`);
            await queryRunner.query(`
                DELETE FROM "user_permissions" 
                WHERE user_id NOT IN (SELECT user_id FROM "lms_user")
            `);
            console.log('✅ Orphaned user_permissions cleaned up');
        } else {
            console.log('ℹ️ No orphaned user_permissions found');
        }
        
        const orphanedUserPermissionRefs = await queryRunner.query(`
            SELECT up.user_id, up.permission_id 
            FROM "user_permissions" up 
            LEFT JOIN "permission" p ON up.permission_id = p.id 
            WHERE p.id IS NULL
        `);
        
        if (orphanedUserPermissionRefs.length > 0) {
            console.log(`🗑️ Found ${orphanedUserPermissionRefs.length} orphaned permission references, removing...`);
            await queryRunner.query(`
                DELETE FROM "user_permissions" 
                WHERE permission_id NOT IN (SELECT id FROM "permission")
            `);
            console.log('✅ Orphaned permission references cleaned up');
        } else {
            console.log('ℹ️ No orphaned permission references found');
        }
        
            const userPermissionsPermissionFKExists = await queryRunner.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_user_permissions_permission_id' AND table_name = 'user_permissions'
            `);
            
            if (userPermissionsPermissionFKExists.length === 0) {
                await queryRunner.query(`
                    ALTER TABLE "user_permissions" 
                    ADD CONSTRAINT "FK_user_permissions_permission_id" 
                    FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE CASCADE ON UPDATE CASCADE
                `);
                console.log('✅ FK_user_permissions_permission_id constraint added');
            } else {
                console.log('ℹ️ FK_user_permissions_permission_id constraint already exists');
            }
        }

        // Create indexes only if they don't exist
        console.log('📊 Creating indexes...');
        
        const indexes = [
            { name: 'IDX_role_name', table: 'role', column: 'name' },
            { name: 'IDX_role_status', table: 'role', column: 'status' },
            { name: 'IDX_permission_name', table: 'permission', column: 'name' },
            { name: 'IDX_permission_module', table: 'permission', column: 'module' },
            { name: 'IDX_role_permissions_role', table: 'role_permissions', column: 'role_id' },
            { name: 'IDX_role_permissions_permission', table: 'role_permissions', column: 'permission_id' },
            { name: 'IDX_user_roles_user', table: 'user_roles', column: 'user_id' },
            { name: 'IDX_user_roles_role', table: 'user_roles', column: 'role_id' },
            { name: 'IDX_user_permissions_user', table: 'user_permissions', column: 'user_id' },
            { name: 'IDX_user_permissions_permission', table: 'user_permissions', column: 'permission_id' }
        ];

        for (const index of indexes) {
            const indexExists = await queryRunner.query(`
                SELECT 1 FROM pg_indexes WHERE indexname = '${index.name}'
            `);
            
            if (indexExists.length === 0) {
                await queryRunner.query(`
                    CREATE INDEX "${index.name}" ON "${index.table}" ("${index.column}")
                `);
                console.log(`✅ Index ${index.name} created`);
            } else {
                console.log(`ℹ️ Index ${index.name} already exists`);
            }
        }

        // Insert default admin role if it doesn't exist
        console.log('👑 Creating default admin role...');
        const adminRoleExists = await queryRunner.query(`
            SELECT 1 FROM "role" WHERE "name" = 'admin'
        `);
        
        if (adminRoleExists.length === 0) {
            await queryRunner.query(`
                INSERT INTO "role" ("name", "description", "status") 
                VALUES ('admin', 'Administrator role with full system access', true)
            `);
            console.log('✅ Default admin role created');
        } else {
            console.log('ℹ️ Default admin role already exists');
        }

        // Insert basic permissions if they don't exist
        console.log('🔐 Creating basic permissions...');
        const permissions = [
            { name: 'user.account.create', module: 'User', function: 'Account', action: 'Create' },
            { name: 'user.account.view', module: 'User', function: 'Account', action: 'View' },
            { name: 'user.account.edit', module: 'User', function: 'Account', action: 'Edit' },
            { name: 'user.account.delete', module: 'User', function: 'Account', action: 'Delete' },
            { name: 'user.roles.create', module: 'User', function: 'Roles', action: 'Create' },
            { name: 'user.roles.view', module: 'User', function: 'Roles', action: 'View' },
            { name: 'user.roles.edit', module: 'User', function: 'Roles', action: 'Edit' },
            { name: 'user.roles.delete', module: 'User', function: 'Roles', action: 'Delete' },
            { name: 'user.profile.create', module: 'User', function: 'Profile', action: 'Create' },
            { name: 'user.profile.view', module: 'User', function: 'Profile', action: 'View' },
            { name: 'user.profile.edit', module: 'User', function: 'Profile', action: 'Edit' },
            { name: 'user.profile.delete', module: 'User', function: 'Profile', action: 'Delete' },
            { name: 'user.courses.create', module: 'User', function: 'Courses', action: 'Create' },
            { name: 'user.courses.view', module: 'User', function: 'Courses', action: 'View' },
            { name: 'user.courses.edit', module: 'User', function: 'Courses', action: 'Edit' },
            { name: 'user.courses.delete', module: 'User', function: 'Courses', action: 'Delete' },
            { name: 'course.content.create', module: 'Course', function: 'Content', action: 'Create' },
            { name: 'course.content.view', module: 'Course', function: 'Content', action: 'View' },
            { name: 'course.content.edit', module: 'Course', function: 'Content', action: 'Edit' },
            { name: 'course.content.delete', module: 'Course', function: 'Content', action: 'Delete' },
            { name: 'course.resources.create', module: 'Course', function: 'Resources', action: 'Create' },
            { name: 'course.resources.view', module: 'Course', function: 'Resources', action: 'View' },
            { name: 'course.resources.edit', module: 'Course', function: 'Resources', action: 'Edit' },
            { name: 'course.resources.delete', module: 'Course', function: 'Resources', action: 'Delete' },
            { name: 'course.assessment.create', module: 'Course', function: 'Assessment', action: 'Create' },
            { name: 'course.assessment.view', module: 'Course', function: 'Assessment', action: 'View' },
            { name: 'course.assessment.edit', module: 'Course', function: 'Assessment', action: 'Edit' },
            { name: 'course.assessment.delete', module: 'Course', function: 'Assessment', action: 'Delete' },
            { name: 'course.grading.create', module: 'Course', function: 'Grading', action: 'Create' },
            { name: 'course.grading.view', module: 'Course', function: 'Grading', action: 'View' },
            { name: 'course.grading.edit', module: 'Course', function: 'Grading', action: 'Edit' },
            { name: 'course.grading.delete', module: 'Course', function: 'Grading', action: 'Delete' },
            { name: 'course.pricing.create', module: 'Course', function: 'Pricing', action: 'Create' },
            { name: 'course.pricing.view', module: 'Course', function: 'Pricing', action: 'View' },
            { name: 'course.pricing.edit', module: 'Course', function: 'Pricing', action: 'Edit' },
            { name: 'course.pricing.delete', module: 'Course', function: 'Pricing', action: 'Delete' },
            { name: 'assessment.quizzes.create', module: 'Assessment', function: 'Quizzes', action: 'Create' },
            { name: 'assessment.quizzes.view', module: 'Assessment', function: 'Quizzes', action: 'View' },
            { name: 'assessment.quizzes.edit', module: 'Assessment', function: 'Quizzes', action: 'Edit' },
            { name: 'assessment.quizzes.delete', module: 'Assessment', function: 'Quizzes', action: 'Delete' },
            { name: 'assessment.assignments.create', module: 'Assessment', function: 'Assignments', action: 'Create' },
            { name: 'assessment.assignments.view', module: 'Assessment', function: 'Assignments', action: 'View' },
            { name: 'assessment.assignments.edit', module: 'Assessment', function: 'Assignments', action: 'Edit' },
            { name: 'assessment.assignments.delete', module: 'Assessment', function: 'Assignments', action: 'Delete' },
            { name: 'assessment.practicum.create', module: 'Assessment', function: 'Practicum', action: 'Create' },
            { name: 'assessment.practicum.view', module: 'Assessment', function: 'Practicum', action: 'View' },
            { name: 'assessment.practicum.edit', module: 'Assessment', function: 'Practicum', action: 'Edit' },
            { name: 'assessment.practicum.delete', module: 'Assessment', function: 'Practicum', action: 'Delete' },
            { name: 'system.settings.manage', module: 'System', function: 'Settings', action: 'Manage' },
            { name: 'system.settings.view', module: 'System', function: 'Settings', action: 'View' },
            { name: 'system.logs.view', module: 'System', function: 'Logs', action: 'View' },
            { name: 'system.logs.manage', module: 'System', function: 'Logs', action: 'Manage' },
            { name: 'system.backup.manage', module: 'System', function: 'Backup', action: 'Manage' },
            { name: 'system.backup.view', module: 'System', function: 'Backup', action: 'View' },
            { name: 'organization.manage', module: 'Organization', function: 'Management', action: 'Manage' },
            { name: 'organization.view', module: 'Organization', function: 'Management', action: 'View' },
            { name: 'subscription.manage', module: 'Subscription', function: 'Management', action: 'Manage' },
            { name: 'subscription.view', module: 'Subscription', function: 'Management', action: 'View' },
            { name: 'exam.manage', module: 'Exam', function: 'Management', action: 'Manage' },
            { name: 'exam.view', module: 'Exam', function: 'Management', action: 'View' },
            { name: 'question.library.manage', module: 'Question', function: 'Library', action: 'Manage' },
            { name: 'question.library.view', module: 'Question', function: 'Library', action: 'View' },
            { name: 'ai.manage', module: 'AI', function: 'Management', action: 'Manage' },
            { name: 'ai.view', module: 'AI', function: 'Management', action: 'View' }
        ];

        let permissionsCreated = 0;
        for (const perm of permissions) {
            const permExists = await queryRunner.query(`
                SELECT 1 FROM "permission" WHERE "name" = '${perm.name}'
            `);
            
            if (permExists.length === 0) {
                await queryRunner.query(`
                    INSERT INTO "permission" ("name", "module", "function", "action") 
                    VALUES ('${perm.name}', '${perm.module}', '${perm.function}', '${perm.action}')
                `);
                permissionsCreated++;
            }
        }
        
        if (permissionsCreated > 0) {
            console.log(`✅ ${permissionsCreated} new permissions created`);
        } else {
            console.log('ℹ️ All permissions already exist');
        }

        // Assign all permissions to admin role
        console.log('🔗 Assigning permissions to admin role...');
        const adminRole = await queryRunner.query(`
            SELECT "id" FROM "role" WHERE "name" = 'admin'
        `);
        
        if (adminRole.length > 0) {
            const adminRoleId = adminRole[0].id;
            const allPermissions = await queryRunner.query(`
                SELECT "id" FROM "permission"
            `);
            
            let rolePermissionsCreated = 0;
            for (const perm of allPermissions) {
                const rolePermExists = await queryRunner.query(`
                    SELECT 1 FROM "role_permissions" 
                    WHERE "role_id" = '${adminRoleId}' AND "permission_id" = '${perm.id}'
                `);
                
                if (rolePermExists.length === 0) {
                    await queryRunner.query(`
                        INSERT INTO "role_permissions" ("role_id", "permission_id") 
                        VALUES ('${adminRoleId}', '${perm.id}')
                    `);
                    rolePermissionsCreated++;
                }
            }
            
            if (rolePermissionsCreated > 0) {
                console.log(`✅ ${rolePermissionsCreated} role-permission assignments created`);
            } else {
                console.log('ℹ️ All role-permission assignments already exist');
            }
        }

        console.log('🎉 Migration CreateMissingRolePermissionTables completed successfully!');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        console.log('🔄 Rolling back migration: CreateMissingRolePermissionTables');
        
        // Drop foreign key constraints first
        const constraints = [
            'FK_role_permissions_role_id',
            'FK_role_permissions_permission_id',
            'FK_user_roles_user_id',
            'FK_user_roles_role_id',
            'FK_user_permissions_user_id',
            'FK_user_permissions_permission_id'
        ];

        for (const constraint of constraints) {
            try {
                await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT IF EXISTS "${constraint}"`);
                await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT IF EXISTS "${constraint}"`);
                await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT IF EXISTS "${constraint}"`);
            } catch (error) {
                console.log(`ℹ️ Constraint ${constraint} not found or already dropped`);
            }
        }

        // Drop indexes
        const indexes = [
            'IDX_role_name',
            'IDX_role_status',
            'IDX_permission_name',
            'IDX_permission_module',
            'IDX_role_permissions_role',
            'IDX_role_permissions_permission',
            'IDX_user_roles_user',
            'IDX_user_roles_role',
            'IDX_user_permissions_user',
            'IDX_user_permissions_permission'
        ];

        for (const index of indexes) {
            try {
                await queryRunner.query(`DROP INDEX IF EXISTS "${index}"`);
            } catch (error) {
                console.log(`ℹ️ Index ${index} not found or already dropped`);
            }
        }

        // Drop tables in reverse order
        const tables = [
            'user_permissions',
            'user_roles',
            'role_permissions',
            'permission',
            'role'
        ];

        for (const table of tables) {
            try {
                await queryRunner.query(`DROP TABLE IF EXISTS "${table}" CASCADE`);
                console.log(`✅ Table ${table} dropped`);
            } catch (error) {
                console.log(`ℹ️ Table ${table} not found or already dropped`);
            }
        }

        console.log('🔄 Rollback completed');
    }
}
