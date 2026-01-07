/**
 * Migration: Remove Irrelevant Permission Actions
 * 
 * This migration removes irrelevant actions from the permission structure:
 * - Delete permission records for assessments.assignment.create, update, delete
 * - Update role_permissions to remove assignments for deleted permissions
 * - Add events.event.register to Admin and Instructor roles if not already present
 * - Remove assessments.assignment.list from Learner role if present
 * 
 * Run with: npm run migration:run
 */

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveIrrelevantActions1767789959713
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('🔄 Starting removal of irrelevant permission actions...');

    // Step 1: Delete irrelevant Assignment permission records
    console.log('🗑️  Step 1: Deleting irrelevant Assignment permissions...');
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name IN (
        'assessments.assignment.create',
        'assessments.assignment.update',
        'assessments.assignment.delete'
      );
    `);
    console.log('✅ Irrelevant Assignment permissions deleted');

    // Step 2: Clean up role_permissions for deleted permissions
    console.log('🔗 Step 2: Cleaning up role_permissions...');
    await queryRunner.query(`
      DELETE FROM "role_permissions"
      WHERE permission_id NOT IN (SELECT id FROM "permission");
    `);
    console.log('✅ role_permissions cleaned up');

    // Step 3: Add EVENT_REGISTER to Admin role if not present
    console.log('➕ Step 3: Adding EVENT_REGISTER to Admin role...');
    await queryRunner.query(`
      INSERT INTO "role_permissions" (role_id, permission_id)
      SELECT r.id, p.id
      FROM "role" r
      CROSS JOIN "permission" p
      WHERE r.name = 'admin' 
        AND r."organization_id" IS NULL
        AND p.name = 'events.event.register'
        AND NOT EXISTS (
          SELECT 1 FROM "role_permissions" rp
          WHERE rp.role_id = r.id AND rp.permission_id = p.id
        );
    `);
    console.log('✅ EVENT_REGISTER added to Admin role (if not already present)');

    // Step 4: Add EVENT_REGISTER to Instructor role if not present
    console.log('➕ Step 4: Adding EVENT_REGISTER to Instructor role...');
    await queryRunner.query(`
      INSERT INTO "role_permissions" (role_id, permission_id)
      SELECT r.id, p.id
      FROM "role" r
      CROSS JOIN "permission" p
      WHERE r.name = 'instructor' 
        AND r."organization_id" IS NULL
        AND p.name = 'events.event.register'
        AND NOT EXISTS (
          SELECT 1 FROM "role_permissions" rp
          WHERE rp.role_id = r.id AND rp.permission_id = p.id
        );
    `);
    console.log('✅ EVENT_REGISTER added to Instructor role (if not already present)');

    // Step 5: Remove ASSIGNMENT_LIST from Learner role if present
    console.log('➖ Step 5: Removing ASSIGNMENT_LIST from Learner role...');
    await queryRunner.query(`
      DELETE FROM "role_permissions" rp
      USING "role" r, "permission" p
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
        AND r.name = 'learner'
        AND r."organization_id" IS NULL
        AND p.name = 'assessments.assignment.list';
    `);
    console.log('✅ ASSIGNMENT_LIST removed from Learner role (if present)');

    console.log('✅ Irrelevant actions removal migration completed!');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log('⏪ Reverting irrelevant actions removal migration...');

    // Note: This is a destructive migration, so we can't fully revert
    // We'll restore what we can, but deleted permissions cannot be restored
    
    // Remove EVENT_REGISTER from Admin and Instructor
    await queryRunner.query(`
      DELETE FROM "role_permissions" rp
      USING "role" r, "permission" p
      WHERE rp.role_id = r.id
        AND rp.permission_id = p.id
        AND r.name IN ('admin', 'instructor')
        AND r."organization_id" IS NULL
        AND p.name = 'events.event.register';
    `);

    // Add ASSIGNMENT_LIST back to Learner (if permission still exists)
    await queryRunner.query(`
      INSERT INTO "role_permissions" (role_id, permission_id)
      SELECT r.id, p.id
      FROM "role" r
      CROSS JOIN "permission" p
      WHERE r.name = 'learner' 
        AND r."organization_id" IS NULL
        AND p.name = 'assessments.assignment.list'
        AND NOT EXISTS (
          SELECT 1 FROM "role_permissions" rp
          WHERE rp.role_id = r.id AND rp.permission_id = p.id
        );
    `);

    console.log('⚠️  Migration reverted (deleted permissions cannot be restored)');
  }
}

