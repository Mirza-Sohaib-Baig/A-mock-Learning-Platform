/**
 * Migration: Update Permission Structure
 * 
 * This migration updates the permission structure according to the new specification:
 * - Move Resources from courses.resource.* to resources.resource.* (parent module)
 * - Move Assessments from courses.assessment.* to assessments.assessment.* (parent module)
 * - Remove deprecated permissions (Coaching, Learner standalone, Pricing, Question Library, AI, System except superadmin)
 * - Update Assessment permissions: change "edit" to "update"
 * - Update role_permissions to remove deprecated permission assignments
 * 
 * Run with: npm run migration:run
 */

import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatePermissionStructure1767784039023
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('🔄 Starting permission structure migration...');

    // Step 1: Update courses.resource.* to resources.resource.*
    console.log('📦 Step 1: Moving Resources from courses.resource.* to resources.resource.*');
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, 'courses.resource.', 'resources.resource.')
      WHERE name LIKE 'courses.resource.%';
    `);
    console.log('✅ Resources moved to parent module');

    // Step 2: Update courses.assessment.* to assessments.assessment.*
    console.log('📝 Step 2: Moving Assessments from courses.assessment.* to assessments.assessment.*');
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, 'courses.assessment.', 'assessments.assessment.')
      WHERE name LIKE 'courses.assessment.%';
    `);
    console.log('✅ Assessments moved to parent module');

    // Step 3: Update Assessment permissions: change "edit" to "update"
    console.log('🔄 Step 3: Updating Assessment permissions: edit -> update');
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, '.edit', '.update')
      WHERE name LIKE 'assessments.%.edit' OR name LIKE 'assessments.%.update';
    `);
    // Also update any that might have been missed
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, 'assessments.assessment.edit', 'assessments.assessment.update')
      WHERE name LIKE 'assessments.assessment.edit';
    `);
    console.log('✅ Assessment permissions updated (edit -> update)');

    // Step 4: Delete deprecated permissions
    console.log('🗑️  Step 4: Deleting deprecated permissions...');
    
    // Delete Coaching permissions
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'coaching.%';
    `);
    
    // Delete Learner standalone permissions (but keep learner.progress.* if needed - actually delete all)
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'learner.%' AND name NOT LIKE 'users.profile.%';
    `);
    
    // Delete Pricing permissions
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'courses.pricing.%' OR name LIKE '%.pricing.%';
    `);
    
    // Delete Grading permissions
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'courses.grading.%' OR name LIKE '%.grading.%';
    `);
    
    // Delete Question Library permissions
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'question.%' OR name LIKE 'questionLibrary.%';
    `);
    
    // Delete AI permissions
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'ai.%';
    `);
    
    // Delete System permissions except superadmin
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'system.%' AND name != 'system.superadmin';
    `);
    
    // Delete Quiz and Practicum permissions (removed from Assessments)
    await queryRunner.query(`
      DELETE FROM "permission"
      WHERE name LIKE 'assessments.quiz.%' OR name LIKE 'assessments.practicum.%';
    `);
    
    console.log('✅ Deprecated permissions deleted');

    // Step 5: Update role_permissions - remove assignments for deleted permissions
    console.log('🔗 Step 5: Cleaning up role_permissions...');
    await queryRunner.query(`
      DELETE FROM "role_permissions"
      WHERE permission_id NOT IN (SELECT id FROM "permission");
    `);
    console.log('✅ role_permissions cleaned up');

    // Step 6: Update permission module, function, and action fields if they exist
    console.log('📊 Step 6: Updating permission metadata...');
    
    // Update Resources permissions metadata
    await queryRunner.query(`
      UPDATE "permission"
      SET module = 'Resources', function = 'Resource'
      WHERE name LIKE 'resources.resource.%';
    `);
    
    // Update Assessments permissions metadata
    await queryRunner.query(`
      UPDATE "permission"
      SET module = 'Assessments', function = 'Assessment'
      WHERE name LIKE 'assessments.assessment.%';
    `);
    
    // Update Assignments permissions metadata
    await queryRunner.query(`
      UPDATE "permission"
      SET module = 'Assessments', function = 'Assignment'
      WHERE name LIKE 'assessments.assignment.%';
    `);
    
    // Update action field for update permissions
    await queryRunner.query(`
      UPDATE "permission"
      SET action = 'Update'
      WHERE name LIKE '%.update' AND action = 'Edit';
    `);
    
    console.log('✅ Permission metadata updated');

    console.log('✅ Permission structure migration completed!');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log('⏪ Reverting permission structure migration...');

    // Note: This is a destructive migration, so we can't fully revert
    // We'll restore what we can, but deleted permissions cannot be restored
    
    // Revert Resources back to courses.resource.*
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, 'resources.resource.', 'courses.resource.')
      WHERE name LIKE 'resources.resource.%';
    `);

    // Revert Assessments back to courses.assessment.*
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, 'assessments.assessment.', 'courses.assessment.')
      WHERE name LIKE 'assessments.assessment.%';
    `);

    // Revert update back to edit
    await queryRunner.query(`
      UPDATE "permission"
      SET name = REPLACE(name, '.update', '.edit')
      WHERE name LIKE 'assessments.%.update';
    `);

    console.log('⚠️  Migration reverted (deprecated permissions cannot be restored)');
  }
}

