/**
 * Migration: Update Permission Names to New Format
 * 
 * This migration updates all existing permission records in the database
 * to use the new naming convention:
 * - Parent modules are plural: users, courses, assessments, cases, events, resources, reports
 * - Sub-modules are singular: account, roles, profile, course, content, assessment, assignment, rri, case, event, resource, report
 * - All "edit" actions are renamed to "update"
 * 
 * Run with: npm run migration:run
 */

import { MigrationInterface, QueryRunner } from 'typeorm';

export class UpdatePermissionNames1767779619799 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('🔄 Starting permission name migration...');

    // Permission name mapping: old -> new
    const permissionMappings: Array<[string, string, string, string]> = [
      // Users module
      ['user.account.create', 'users.account.create', 'Users', 'Account'],
      ['user.account.view', 'users.account.view', 'Users', 'Account'],
      ['user.account.edit', 'users.account.update', 'Users', 'Account'],
      ['user.account.delete', 'users.account.delete', 'Users', 'Account'],
      ['user.account.list', 'users.account.list', 'Users', 'Account'],
      ['user.role.create', 'users.roles.create', 'Users', 'Roles'],
      ['user.role.view', 'users.roles.view', 'Users', 'Roles'],
      ['user.role.edit', 'users.roles.update', 'Users', 'Roles'],
      ['user.role.delete', 'users.roles.delete', 'Users', 'Roles'],
      ['user.role.list', 'users.roles.list', 'Users', 'Roles'],
      ['user.profile.view', 'users.profile.view', 'Users', 'Profile'],
      ['user.profile.edit', 'users.profile.update', 'Users', 'Profile'],
      ['user.profile.view.others', 'users.profile.view.others', 'Users', 'Profile'],
      ['user.profile.edit.others', 'users.profile.update.others', 'Users', 'Profile'],

      // Courses module
      ['course.create', 'courses.course.create', 'Courses', 'Course'],
      ['course.view', 'courses.course.view', 'Courses', 'Course'],
      ['course.edit', 'courses.course.update', 'Courses', 'Course'],
      ['course.delete', 'courses.course.delete', 'Courses', 'Course'],
      ['course.list', 'courses.course.list', 'Courses', 'Course'],
      ['course.enroll', 'courses.course.enroll', 'Courses', 'Course'],
      ['course.publish', 'courses.course.publish', 'Courses', 'Course'],
      ['course.content.create', 'courses.content.create', 'Courses', 'Content'],
      ['course.content.view', 'courses.content.view', 'Courses', 'Content'],
      ['course.content.edit', 'courses.content.update', 'Courses', 'Content'],
      ['course.content.delete', 'courses.content.delete', 'Courses', 'Content'],
      ['course.resource.create', 'courses.resource.create', 'Courses', 'Resource'],
      ['course.resource.view', 'courses.resource.view', 'Courses', 'Resource'],
      ['course.resource.edit', 'courses.resource.update', 'Courses', 'Resource'],
      ['course.resource.delete', 'courses.resource.delete', 'Courses', 'Resource'],
      ['course.assessment.create', 'courses.assessment.create', 'Courses', 'Assessment'],
      ['course.assessment.view', 'courses.assessment.view', 'Courses', 'Assessment'],
      ['course.assessment.edit', 'courses.assessment.update', 'Courses', 'Assessment'],
      ['course.assessment.delete', 'courses.assessment.delete', 'Courses', 'Assessment'],
      ['course.assessment.take', 'courses.assessment.take', 'Courses', 'Assessment'],
      ['course.assessment.grade', 'courses.assessment.grade', 'Courses', 'Assessment'],
      ['course.grading.view', 'courses.grading.view', 'Courses', 'Grading'],
      ['course.grading.edit', 'courses.grading.update', 'Courses', 'Grading'],
      ['course.pricing.view', 'courses.pricing.view', 'Courses', 'Pricing'],
      ['course.pricing.edit', 'courses.pricing.update', 'Courses', 'Pricing'],

      // Assessments module
      ['assessment.create', 'assessments.assessment.create', 'Assessments', 'Assessment'],
      ['assessment.view', 'assessments.assessment.view', 'Assessments', 'Assessment'],
      ['assessment.edit', 'assessments.assessment.update', 'Assessments', 'Assessment'],
      ['assessment.delete', 'assessments.assessment.delete', 'Assessments', 'Assessment'],
      ['assessment.list', 'assessments.assessment.list', 'Assessments', 'Assessment'],
      ['assessment.take', 'assessments.assessment.take', 'Assessments', 'Assessment'],
      ['assessment.grade', 'assessments.assessment.grade', 'Assessments', 'Assessment'],
      ['assessment.quiz.create', 'assessments.quiz.create', 'Assessments', 'Quiz'],
      ['assessment.quiz.view', 'assessments.quiz.view', 'Assessments', 'Quiz'],
      ['assessment.quiz.edit', 'assessments.quiz.update', 'Assessments', 'Quiz'],
      ['assessment.quiz.delete', 'assessments.quiz.delete', 'Assessments', 'Quiz'],
      ['assessment.quiz.take', 'assessments.quiz.take', 'Assessments', 'Quiz'],
      ['assessment.assignment.create', 'assessments.assignment.create', 'Assessments', 'Assignment'],
      ['assessment.assignment.view', 'assessments.assignment.view', 'Assessments', 'Assignment'],
      ['assessment.assignment.edit', 'assessments.assignment.update', 'Assessments', 'Assignment'],
      ['assessment.assignment.delete', 'assessments.assignment.delete', 'Assessments', 'Assignment'],
      ['assessment.assignment.submit', 'assessments.assignment.submit', 'Assessments', 'Assignment'],
      ['assessment.assignment.grade', 'assessments.assignment.grade', 'Assessments', 'Assignment'],
      ['assessment.practicum.create', 'assessments.practicum.create', 'Assessments', 'Practicum'],
      ['assessment.practicum.view', 'assessments.practicum.view', 'Assessments', 'Practicum'],
      ['assessment.practicum.edit', 'assessments.practicum.update', 'Assessments', 'Practicum'],
      ['assessment.practicum.delete', 'assessments.practicum.delete', 'Assessments', 'Practicum'],

      // RRI (under Assessments)
      ['rri.assign', 'assessments.rri.assign', 'Assessments', 'RRI'],
      ['rri.update', 'assessments.rri.update', 'Assessments', 'RRI'],
      ['rri.view', 'assessments.rri.view', 'Assessments', 'RRI'],
      ['rri.take', 'assessments.rri.take', 'Assessments', 'RRI'],
      ['rri.list', 'assessments.rri.list', 'Assessments', 'RRI'],

      // Cases module
      ['case.create', 'cases.case.create', 'Cases', 'Case'],
      ['case.view', 'cases.case.view', 'Cases', 'Case'],
      ['case.edit', 'cases.case.update', 'Cases', 'Case'],
      ['case.delete', 'cases.case.delete', 'Cases', 'Case'],
      ['case.learners.view', 'cases.learners.view', 'Cases', 'Learners'],
      ['case.coaches.view', 'cases.coaches.view', 'Cases', 'Coaches'],

      // Events module
      ['event.create', 'events.event.create', 'Events', 'Event'],
      ['event.view', 'events.event.view', 'Events', 'Event'],
      ['event.edit', 'events.event.update', 'Events', 'Event'],
      ['event.delete', 'events.event.delete', 'Events', 'Event'],
      ['event.list', 'events.event.list', 'Events', 'Event'],
      ['event.register', 'events.event.register', 'Events', 'Event'],

      // Resources module
      ['resource.create', 'resources.resource.create', 'Resources', 'Resource'],
      ['resource.view', 'resources.resource.view', 'Resources', 'Resource'],
      ['resource.edit', 'resources.resource.update', 'Resources', 'Resource'],
      ['resource.delete', 'resources.resource.delete', 'Resources', 'Resource'],
      ['resource.list', 'resources.resource.list', 'Resources', 'Resource'],

      // Reports module
      ['report.create', 'reports.report.create', 'Reports', 'Report'],
      ['report.view', 'reports.report.view', 'Reports', 'Report'],
      ['report.delete', 'reports.report.delete', 'Reports', 'Report'],
    ];

    let updatedCount = 0;
    let skippedCount = 0;

    for (const [oldName, newName, module, functionName] of permissionMappings) {
      try {
        // Check if old permission exists
        const oldPermission = await queryRunner.query(
          `SELECT id, name, module, function, action FROM permission WHERE name = $1`,
          [oldName],
        );

        if (oldPermission.length === 0) {
          console.log(`  ⏭️  Skipping ${oldName} (not found in database)`);
          skippedCount++;
          continue;
        }

        // Check if new permission already exists
        const newPermission = await queryRunner.query(
          `SELECT id FROM permission WHERE name = $1`,
          [newName],
        );

        if (newPermission.length > 0) {
          console.log(`  ⚠️  ${newName} already exists, updating old permission to point to it...`);
          
          // Update role_permissions to point to new permission
          await queryRunner.query(
            `UPDATE role_permissions SET permission_id = $1 WHERE permission_id = $2`,
            [newPermission[0].id, oldPermission[0].id],
          );

          // Update user_permissions to point to new permission
          await queryRunner.query(
            `UPDATE user_permissions SET permission_id = $1 WHERE permission_id = $2`,
            [newPermission[0].id, oldPermission[0].id],
          );

          // Delete old permission
          await queryRunner.query(
            `DELETE FROM permission WHERE id = $1`,
            [oldPermission[0].id],
          );

          console.log(`  ✅ Merged ${oldName} → ${newName}`);
          updatedCount++;
        } else {
          // Extract action from permission name
          const action = newName.split('.').pop() || '';
          const actionCapitalized = action.charAt(0).toUpperCase() + action.slice(1);

          // Update permission name, module, function, and action
          await queryRunner.query(
            `UPDATE permission 
             SET name = $1, module = $2, function = $3, action = $4 
             WHERE id = $5`,
            [newName, module, functionName, actionCapitalized, oldPermission[0].id],
          );

          console.log(`  ✅ Updated ${oldName} → ${newName}`);
          updatedCount++;
        }
      } catch (error) {
        console.error(`  ❌ Error updating ${oldName}:`, error);
      }
    }

    console.log(`\n✅ Migration completed!`);
    console.log(`   Updated: ${updatedCount} permissions`);
    console.log(`   Skipped: ${skippedCount} permissions (not found)`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log('🔄 Reverting permission name migration...');
    console.log('⚠️  Note: This migration does not support rollback. Manual intervention required.');
    // Rollback would require storing original values, which is complex
    // For now, we'll just log a warning
  }
}

