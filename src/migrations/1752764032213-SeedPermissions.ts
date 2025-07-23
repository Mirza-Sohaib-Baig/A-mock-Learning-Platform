import { MigrationInterface, QueryRunner } from "typeorm";

export class SeedPermissions1752764032213 implements MigrationInterface {
    name = 'SeedPermissions1752764032213'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if permissions already exist
        const existingPermissions = await queryRunner.query(`SELECT COUNT(*) as count FROM "permission"`);
        if (parseInt(existingPermissions[0].count) > 0) {
            console.log('Permissions already exist, skipping seed');
            return;
        }

        const permissionsToInsert = [
            // User Module - Account
            { name: 'create_users', module: 'User', function: 'Account', action: 'Create', isActive: true },
            { name: 'view_users', module: 'User', function: 'Account', action: 'View', isActive: true },
            { name: 'edit_users', module: 'User', function: 'Account', action: 'Edit', isActive: true },
            
            // User Module - Roles
            { name: 'create_roles', module: 'User', function: 'Roles', action: 'Create', isActive: true },
            { name: 'view_roles', module: 'User', function: 'Roles', action: 'View', isActive: true },
            { name: 'edit_roles', module: 'User', function: 'Roles', action: 'Edit', isActive: true },
            
            // User Module - Profile
            { name: 'create_profile', module: 'User', function: 'Profile', action: 'Create', isActive: true },
            { name: 'view_profile', module: 'User', function: 'Profile', action: 'View', isActive: true },
            { name: 'edit_profile', module: 'User', function: 'Profile', action: 'Edit', isActive: true },
            
            // User Module - Courses
            { name: 'create_courses', module: 'User', function: 'Courses', action: 'Create', isActive: true },
            { name: 'view_courses', module: 'User', function: 'Courses', action: 'View', isActive: true },
            { name: 'edit_courses', module: 'User', function: 'Courses', action: 'Edit', isActive: true },
            
            // Course Module - Content
            { name: 'create_content', module: 'Course', function: 'Content', action: 'Create', isActive: true },
            { name: 'view_content', module: 'Course', function: 'Content', action: 'View', isActive: true },
            { name: 'edit_content', module: 'Course', function: 'Content', action: 'Edit', isActive: true },
            
            // Course Module - Resources
            { name: 'create_resources', module: 'Course', function: 'Resources', action: 'Create', isActive: true },
            { name: 'view_resources', module: 'Course', function: 'Resources', action: 'View', isActive: true },
            { name: 'edit_resources', module: 'Course', function: 'Resources', action: 'Edit', isActive: true },
            
            // Course Module - Assessment
            { name: 'create_assessment', module: 'Course', function: 'Assessment', action: 'Create', isActive: true },
            { name: 'view_assessment', module: 'Course', function: 'Assessment', action: 'View', isActive: true },
            { name: 'edit_assessment', module: 'Course', function: 'Assessment', action: 'Edit', isActive: true },
            
            // Course Module - Grading
            { name: 'create_grading', module: 'Course', function: 'Grading', action: 'Create', isActive: true },
            { name: 'view_grading', module: 'Course', function: 'Grading', action: 'View', isActive: true },
            { name: 'edit_grading', module: 'Course', function: 'Grading', action: 'Edit', isActive: true },
            
            // Course Module - Pricing
            { name: 'create_pricing', module: 'Course', function: 'Pricing', action: 'Create', isActive: true },
            { name: 'view_pricing', module: 'Course', function: 'Pricing', action: 'View', isActive: true },
            { name: 'edit_pricing', module: 'Course', function: 'Pricing', action: 'Edit', isActive: true },
            
            // Assessment Module - Quizzes
            { name: 'create_quizzes', module: 'Assessment', function: 'Quizzes', action: 'Create', isActive: true },
            { name: 'view_quizzes', module: 'Assessment', function: 'Quizzes', action: 'View', isActive: true },
            { name: 'edit_quizzes', module: 'Assessment', function: 'Quizzes', action: 'Edit', isActive: true },
            
            // Assessment Module - Assignments
            { name: 'create_assignments', module: 'Assessment', function: 'Assignments', action: 'Create', isActive: true },
            { name: 'view_assignments', module: 'Assessment', function: 'Assignments', action: 'View', isActive: true },
            { name: 'edit_assignments', module: 'Assessment', function: 'Assignments', action: 'Edit', isActive: true },
            
            // Assessment Module - Practicum
            { name: 'create_practicum', module: 'Assessment', function: 'Practicum', action: 'Create', isActive: true },
            { name: 'view_practicum', module: 'Assessment', function: 'Practicum', action: 'View', isActive: true },
            { name: 'edit_practicum', module: 'Assessment', function: 'Practicum', action: 'Edit', isActive: true }
        ];

        // Insert permissions
        for (const permission of permissionsToInsert) {
            await queryRunner.query(`
                INSERT INTO "permission" ("id", "name", "module", "function", "action", "isActive") 
                VALUES (gen_random_uuid(), $1, $2, $3, $4, $5)
            `, [permission.name, permission.module, permission.function, permission.action, permission.isActive]);
        }

        console.log(`Successfully seeded ${permissionsToInsert.length} permissions`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove all seeded permissions
        await queryRunner.query(`DELETE FROM "permission" WHERE "module" IN ('User', 'Course', 'Assessment')`);
    }
} 