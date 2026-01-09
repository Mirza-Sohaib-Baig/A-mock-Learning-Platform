/**
 * Migration: Remove List Permissions
 * 
 * This migration removes all deprecated 'list' action permissions from the system:
 * - Remove all 'list' permissions from role_permissions junction table
 * - Delete all permission records with action='List' from permission table
 * - Clean up any orphaned references
 * 
 * Affected permissions:
 * - users.account.list
 * - users.roles.list
 * - courses.course.list
 * - resources.resource.list
 * - assessments.assessment.list
 * - assessments.assignment.list
 * - assessments.rri.list
 * - events.event.list
 * 
 * Run with: npm run migration:run
 */

import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveListPermissions1770000000005
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('🔄 Starting removal of list permissions...');

    // Step 1: Remove all list permissions from role_permissions junction table
    console.log('🔗 Step 1: Removing list permissions from role_permissions...');
    await queryRunner.query(`
      DELETE FROM "role_permissions" rp
      USING "permission" p
      WHERE rp.permission_id = p.id
        AND p.action = 'List';
    `);
    console.log('✅ List permissions removed from role_permissions');

    // Step 2: Remove all list permissions from user_permissions junction table (if exists)
    console.log('🔗 Step 2: Removing list permissions from user_permissions...');
    await queryRunner.query(`
      DELETE FROM "user_permissions" up
      USING "permission" p
      WHERE up.permission_id = p.id
        AND p.action = 'List';
    `);
    console.log('✅ List permissions removed from user_permissions');

    // Step 3: Delete all permission records with action='List'
    console.log('🗑️  Step 3: Deleting list permission records...');
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE action = 'List';
    `);
    console.log('✅ List permission records deleted');

    console.log('✅ List permissions removal migration completed!');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log('⏪ Reverting list permissions removal migration...');

    // Note: This is a destructive migration - we cannot restore deleted permissions
    // The permissions would need to be recreated through seed scripts if rollback is needed
    
    console.log('⚠️  Migration reverted (deleted permissions cannot be automatically restored)');
    console.log('⚠️  To restore list permissions, run seed scripts: npm run seed:personas');
  }
}
