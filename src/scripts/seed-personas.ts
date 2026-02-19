/**
 * Persona Seeding Script
 * 
 * This script creates or updates the base system personas (roles):
 * - superadmin: System-wide unrestricted access
 * - admin: Organization administrator
 * - instructor: Course instructor
 * - coach: Learner support and progress tracking
 * - learner: Basic learner access
 * 
 * IMPORTANT: This script is SAFE to run on existing databases.
 * - If roles exist, it will UPDATE their permissions (not destroy them)
 * - Existing user-role assignments are preserved
 * - For each base role: existing permission assignments are DELETED, then only the
 *   hardcoded permissions defined below are INSERTED (no leftover/stale permissions)
 * 
 * Run with: npm run seed:personas
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { DataSource, IsNull } from 'typeorm';
import { Role } from '../modules/roles/entities/role.entity';
import { Permission } from '../modules/permissions/entities/permission.entity';
import {
  SYSTEM_PERMISSIONS,
  USER_PERMISSIONS,
  COURSE_PERMISSIONS,
  ASSESSMENT_PERMISSIONS,
  ORGANIZATION_PERMISSIONS,
  RESOURCE_PERMISSIONS,
  EXAM_PERMISSIONS,
  DASHBOARD_PERMISSIONS,
  MY_LEARNER_PERMISSIONS,
  REPORT_PERMISSIONS,
  RRI_PERMISSIONS,
  EVENT_PERMISSIONS,
  CASE_PERMISSIONS,
} from '../common/constants/permissions.constants';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER,
  password: String(process.env.DB_PASSWORD || ''),
  database: process.env.DB_NAME,
  entities: ['src/modules/**/entities/*.entity.ts'],
  synchronize: false,
  logging: false,
});

async function seedPersonas() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    const roleRepository = AppDataSource.getRepository(Role);
    const permissionRepository = AppDataSource.getRepository(Permission);

    console.log('🚀 Starting persona seeding...');

    // Remove old "My Learner" permissions from Dashboard module (moved to My Learner module)
    const oldMyLearnerNames = [
      'dashboard.myLearner.view',
      'dashboard.myLearner.delete',
    ];
    const oldPerms = await permissionRepository.find({
      where: oldMyLearnerNames.map((name) => ({ name })),
    });
    if (oldPerms.length > 0) {
      const oldIds = oldPerms.map((p) => p.id);
      const placeholders = oldIds.map((_, i) => `$${i + 1}`).join(',');
      await AppDataSource.query(
        `DELETE FROM "role_permissions" WHERE permission_id IN (${placeholders})`,
        oldIds,
      );
      await AppDataSource.query(
        `DELETE FROM "user_permissions" WHERE permission_id IN (${placeholders})`,
        oldIds,
      );
      await permissionRepository.remove(oldPerms);
      console.log(
        `  🗑️  Removed ${oldPerms.length} old Dashboard > My Learner permission(s) to avoid confusion`,
      );
    }

    // Get all permissions from database
    const allPermissions = await permissionRepository.find({
      where: { isActive: true },
    });

    const permissionMap = new Map<string, Permission>();
    allPermissions.forEach((perm) => {
      permissionMap.set(perm.name, perm);
    });

    // Helper function to parse permission name and get module, function, action
    const parsePermissionName = (permissionName: string): {
      module: string;
      function: string;
      action: string;
    } => {
      const parts = permissionName.split('.');

      // Handle system permissions
      if (permissionName.startsWith('system.')) {
        if (permissionName === SYSTEM_PERMISSIONS.SUPERADMIN) {
          return { module: 'System', function: 'Superadmin', action: 'Manage' };
        }
        const systemPart = parts[1];
        return {
          module: 'System',
          function: systemPart.charAt(0).toUpperCase() + systemPart.slice(1),
          action: 'Manage',
        };
      }

      // Handle 3-part permissions (e.g., "users.account.create", "courses.course.view")
      if (parts.length === 3) {
        const [module, functionPart, action] = parts;
        
        // Map module names (handle plural parent modules)
        const moduleMap: Record<string, string> = {
          user: 'Users',
          users: 'Users',
          course: 'Courses',
          courses: 'Courses',
          assessment: 'Assessments',
          assessments: 'Assessments',
          case: 'Cases',
          cases: 'Cases',
          event: 'Events',
          events: 'Events',
          resource: 'Resources',
          resources: 'Resources',
          report: 'Reports',
          reports: 'Reports',
          dashboard: 'Dashboard',
          organization: 'Organization',
          learner: 'Learner',
          myLearner: 'My Learner',
          coaching: 'Coaching',
          question: 'Question',
          ai: 'AI',
        };
        const moduleName = moduleMap[module] || module.charAt(0).toUpperCase() + module.slice(1);
        
        // Map function names (singular sub-modules)
        const functionMap: Record<string, string> = {
          account: 'Account',
          role: 'Roles',
          roles: 'Roles',
          profile: 'Profile',
          course: 'Course',
          content: 'Content',
          resource: 'Resource',
          assessment: 'Assessment',
          assignment: 'Assignment',
          quiz: 'Quiz',
          practicum: 'Practicum',
          rri: 'RRI',
          case: 'Case',
          learners: 'Learners',
          coaches: 'Coaches',
          event: 'Event',
          report: 'Report',
          dashboard: 'Dashboard',
          grading: 'Grading',
          pricing: 'Pricing',
        };
        const functionName = functionMap[functionPart] || functionPart.charAt(0).toUpperCase() + functionPart.slice(1);
        
        // Map action names (edit -> update for consistency)
        const actionMap: Record<string, string> = {
          create: 'Create',
          view: 'View',
          edit: 'Update',
          update: 'Update',
          delete: 'Delete',
          take: 'Take',
          submit: 'Submit',
          grade: 'Grade',
          enroll: 'Enroll',
          publish: 'Publish',
          assign: 'Assign',
          register: 'Register',
        };
        const actionName = actionMap[action] || action.charAt(0).toUpperCase() + action.slice(1);
        
        return {
          module: moduleName,
          function: functionName,
          action: actionName,
        };
      }

      // Handle 4-part permissions (e.g., "users.profile.view.others")
      if (parts.length === 4) {
        const [module, functionPart, action, modifier] = parts;
        
        // Map module names
        const moduleMap: Record<string, string> = {
          user: 'Users',
          users: 'Users',
        };
        const moduleName = moduleMap[module] || module.charAt(0).toUpperCase() + module.slice(1);
        
        // Map function names
        const functionMap: Record<string, string> = {
          account: 'Account',
          profile: 'Profile',
        };
        const functionName = functionMap[functionPart] || functionPart.charAt(0).toUpperCase() + functionPart.slice(1);
        
        // Map action names (edit -> update)
        const actionMap: Record<string, string> = {
          view: 'View',
          edit: 'Update',
          update: 'Update',
        };
        const actionName = actionMap[action] || action.charAt(0).toUpperCase() + action.slice(1);
        
        return {
          module: moduleName,
          function: functionName,
          action: actionName,
        };
      }

      // Handle 2-part permissions (e.g., legacy "course.create", "rri.take")
      if (parts.length === 2) {
        const [module, action] = parts;
        let moduleName = module.charAt(0).toUpperCase() + module.slice(1);
        let functionName = 'Information';
        let actionName = action.charAt(0).toUpperCase() + action.slice(1);

        const moduleMap: Record<string, { module: string; function: string }> = {
          course: { module: 'Courses', function: 'Course' },
          courses: { module: 'Courses', function: 'Course' },
          event: { module: 'Events', function: 'Event' },
          events: { module: 'Events', function: 'Event' },
          coaching: { module: 'Coaching', function: 'Coaching' },
          organization: { module: 'Organization', function: 'Organization' },
          resource: { module: 'Resources', function: 'Resource' },
          resources: { module: 'Resources', function: 'Resource' },
          question: { module: 'Question', function: 'QuestionLibrary' },
          assessment: { module: 'Assessments', function: 'Assessment' },
          assessments: { module: 'Assessments', function: 'Assessment' },
          learner: { module: 'Learner', function: 'Information' },
          report: { module: 'Reports', function: 'Report' },
          reports: { module: 'Reports', function: 'Report' },
          rri: { module: 'Assessments', function: 'RRI' },
          dashboard: { module: 'Dashboard', function: 'Dashboard' },
          case: { module: 'Cases', function: 'Case' },
          cases: { module: 'Cases', function: 'Case' },
        };

        if (moduleMap[module]) {
          moduleName = moduleMap[module].module;
          functionName = moduleMap[module].function;
        }

        const actionMap: Record<string, string> = {
          create: 'Create',
          view: 'View',
          edit: 'Update',
          update: 'Update',
          delete: 'Delete',
          take: 'Take',
          submit: 'Submit',
          grade: 'Grade',
          enroll: 'Enroll',
          publish: 'Publish',
          assign: 'Assign',
          register: 'Register',
        };
        actionName = actionMap[action] || actionName;

        return { module: moduleName, function: functionName, action: actionName };
      }

      // Fallback
      return {
        module: 'System',
        function: 'General',
        action: 'Manage',
      };
    };

    // Helper to get or create permissions by names
    const getPermissions = async (names: string[]): Promise<Permission[]> => {
      const permissions: Permission[] = [];
      
      for (const name of names) {
        let permission = permissionMap.get(name);
        
        if (!permission) {
          // Permission doesn't exist, create it
          const { module, function: functionName, action } = parsePermissionName(name);
          permission = permissionRepository.create({
            name,
            module,
            function: functionName,
            action,
            isActive: true,
          });
          permission = await permissionRepository.save(permission);
          permissionMap.set(name, permission);
          console.log(`  ✨ Created missing permission: ${name} (${module}.${functionName}.${action})`);
        }
        
        permissions.push(permission);
      }
      
      return permissions;
    };

    // 1. Create Superadmin Role (Global, System Role)
    console.log('👑 Creating Superadmin role...');
    let superadminRole = await roleRepository.findOne({
      where: { name: 'superadmin', organizationId: IsNull() },
      relations: ['permissions'],
    });

    if (!superadminRole) {
      superadminRole = roleRepository.create({
        name: 'superadmin',
        description: 'System superadmin with full access to all resources',
        status: true,
        organizationId: null, // Global role
        persona: null, // Not a persona, special system role
        isSystemRole: true,
      });
      await roleRepository.save(superadminRole);
      console.log('  ✅ Superadmin role created');
    } else {
      console.log('  🔄 Superadmin role already exists - updating permissions...');
      superadminRole.isSystemRole = true;
      superadminRole.organizationId = null;
      await roleRepository.save(superadminRole);
    }

    // Clear all existing permissions for this base role, then assign only the hardcoded set
    superadminRole.permissions = [];
    await roleRepository.save(superadminRole);

    // Assign all permissions to superadmin role (god mode - no restrictions)
    const superadminPermissions = await getPermissions([
      // System permissions
      SYSTEM_PERMISSIONS.SUPERADMIN,
      // User management (all admin permissions)
      USER_PERMISSIONS.ACCOUNT_CREATE,
      USER_PERMISSIONS.ACCOUNT_VIEW,
      USER_PERMISSIONS.ACCOUNT_EDIT,
      USER_PERMISSIONS.ACCOUNT_DELETE,
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      USER_PERMISSIONS.PROFILE_VIEW_OTHERS,
      USER_PERMISSIONS.PROFILE_EDIT_OTHERS,
      // Role management
      USER_PERMISSIONS.ROLE_CREATE,
      USER_PERMISSIONS.ROLE_VIEW,
      USER_PERMISSIONS.ROLE_EDIT,
      USER_PERMISSIONS.ROLE_DELETE,
      // Course management (all)
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      // COURSE_PERMISSIONS.COURSE_ENROLL, // Learner-specific
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      // Organization permissions (all)
      ORGANIZATION_PERMISSIONS.ORGANIZATION_VIEW,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_CREATE,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_EDIT,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_DELETE,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_SETTINGS_VIEW,
      ORGANIZATION_PERMISSIONS.ORGANIZATION_SETTINGS_EDIT,
      // Resources (all)
      RESOURCE_PERMISSIONS.RESOURCE_CREATE,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_EDIT,
      RESOURCE_PERMISSIONS.RESOURCE_DELETE,
      // Assessments (all)
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_UPDATE,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // EXAM_PERMISSIONS.EXAM_TAKE, // Learner-specific
      // Assignments (grading only)
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      // ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT, // Learner-specific
      // Reports (all)
      REPORT_PERMISSIONS.REPORT_VIEW,
      REPORT_PERMISSIONS.REPORT_CREATE,
      REPORT_PERMISSIONS.REPORT_DELETE,
      // RRI (all permissions except take - create, view, list, assign, update)
      RRI_PERMISSIONS.RRI_ASSIGN,
      RRI_PERMISSIONS.RRI_UPDATE,
      RRI_PERMISSIONS.RRI_VIEW,
      // RRI_PERMISSIONS.RRI_TAKE, // Learner-specific
      // Events (all)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      // EVENT_PERMISSIONS.EVENT_REGISTER, // Learner-specific
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW,
    ] as string[]);

    superadminRole.permissions = superadminPermissions;
    await roleRepository.save(superadminRole);
    console.log(
      `  ✅ Superadmin permissions updated (${superadminPermissions.length} permissions)`,
    );

    // 2. Create Admin Persona (Global, System Role)
    console.log('👔 Creating Admin persona...');
    let adminRole = await roleRepository.findOne({
      where: { name: 'admin', organizationId: IsNull() },
      relations: ['permissions'],
    });

    if (!adminRole) {
      adminRole = roleRepository.create({
        name: 'admin',
        description:
          'Organizational administrator with full access within organization',
        status: true,
        organizationId: null, // Global base persona
        persona: 'admin',
        isSystemRole: true,
      });
      await roleRepository.save(adminRole);
      console.log('  ✅ Admin role created');
    } else {
      console.log('  🔄 Admin role already exists - updating permissions...');
      adminRole.persona = 'admin';
      adminRole.isSystemRole = true;
      adminRole.organizationId = null;
      await roleRepository.save(adminRole);
    }

    // Clear all existing permissions for this base role, then assign only the hardcoded set
    adminRole.permissions = [];
    await roleRepository.save(adminRole);

    // Assign admin permissions
    const adminPermissions = await getPermissions([
      // User management - Account
      USER_PERMISSIONS.ACCOUNT_CREATE,
      USER_PERMISSIONS.ACCOUNT_VIEW,
      USER_PERMISSIONS.ACCOUNT_EDIT,
      USER_PERMISSIONS.ACCOUNT_DELETE,
      // User management - Roles
      USER_PERMISSIONS.ROLE_CREATE,
      USER_PERMISSIONS.ROLE_VIEW,
      USER_PERMISSIONS.ROLE_EDIT,
      USER_PERMISSIONS.ROLE_DELETE,
      // User management - Profile (view own/others as needed for admin)
      USER_PERMISSIONS.PROFILE_VIEW,
      // Course management
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      // Content management
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      // Resources (parent module)
      RESOURCE_PERMISSIONS.RESOURCE_CREATE,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_EDIT,
      RESOURCE_PERMISSIONS.RESOURCE_DELETE,
      // Assessments - Assessment (parent module)
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_UPDATE,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Assessments - Assignment (grading only)
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      // Reports
      REPORT_PERMISSIONS.REPORT_VIEW,
      REPORT_PERMISSIONS.REPORT_CREATE,
      REPORT_PERMISSIONS.REPORT_DELETE,
      // Events (also used for Sessions/Scheduled Courses)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      EVENT_PERMISSIONS.EVENT_REGISTER,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW,
    ] as string[]);

    adminRole.permissions = adminPermissions;
    await roleRepository.save(adminRole);
    console.log(
      `  ✅ Admin permissions updated (${adminPermissions.length} permissions)`,
    );

    // 3. Create Instructor Persona (Global, System Role)
    console.log('📚 Creating Instructor persona...');
    let instructorRole = await roleRepository.findOne({
      where: { name: 'instructor', organizationId: IsNull() },
      relations: ['permissions'],
    });

    if (!instructorRole) {
      instructorRole = roleRepository.create({
        name: 'instructor',
        description:
          'Course instructor with content and assessment management permissions',
        status: true,
        organizationId: null,
        persona: 'instructor',
        isSystemRole: true,
      });
      await roleRepository.save(instructorRole);
      console.log('  ✅ Instructor role created');
    } else {
      console.log('  🔄 Instructor role already exists - updating permissions...');
      instructorRole.persona = 'instructor';
      instructorRole.isSystemRole = true;
      instructorRole.organizationId = null;
      await roleRepository.save(instructorRole);
    }

    // Clear all existing permissions for this base role, then assign only the hardcoded set
    instructorRole.permissions = [];
    await roleRepository.save(instructorRole);

    // Assign instructor permissions
    const instructorPermissions = await getPermissions([
      // Profile (own only)
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Course management
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      // Content management
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      // Resources (parent module)
      RESOURCE_PERMISSIONS.RESOURCE_CREATE,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_EDIT,
      RESOURCE_PERMISSIONS.RESOURCE_DELETE,
      // Assessments - Assessment (parent module)
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_UPDATE,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Assessments - Assignment (grading only)
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      // Events (view, list, create, edit for instructors - also used for Sessions)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      EVENT_PERMISSIONS.EVENT_REGISTER,
      // Case Management
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
      // My Learner module (view and delete)
      MY_LEARNER_PERMISSIONS.MY_LEARNER_VIEW,
      MY_LEARNER_PERMISSIONS.MY_LEARNER_DELETE,
    ] as string[]);

    instructorRole.permissions = instructorPermissions;
    await roleRepository.save(instructorRole);
    console.log(
      `  ✅ Instructor permissions updated (${instructorPermissions.length} permissions)`,
    );

    // 4. Create Coach Persona (Global, System Role)
    console.log('🎯 Creating Coach persona...');
    let coachRole = await roleRepository.findOne({
      where: { name: 'coach', organizationId: IsNull() },
      relations: ['permissions'],
    });

    if (!coachRole) {
      coachRole = roleRepository.create({
        name: 'coach',
        description:
          'Coach with learner support and progress tracking permissions',
        status: true,
        organizationId: null,
        persona: 'coach',
        isSystemRole: true,
      });
      await roleRepository.save(coachRole);
      console.log('  ✅ Coach role created');
    } else {
      console.log('  🔄 Coach role already exists - updating permissions...');
      coachRole.persona = 'coach';
      coachRole.isSystemRole = true;
      coachRole.organizationId = null;
      await roleRepository.save(coachRole);
    }

    // Clear all existing permissions for this base role, then assign only the hardcoded set
    coachRole.permissions = [];
    await roleRepository.save(coachRole);

    // Assign coach permissions
    const coachPermissions = await getPermissions([
      // Profile (own only)
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Course view (read-only)
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      // Resources (view only)
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      // Assessments - Assessment (view and grade)
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Assessments - Assignment (view and grade)
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      // Events (create, view, edit, list for coaches - also used for Sessions)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW,
      // My Learner module (view and delete)
      MY_LEARNER_PERMISSIONS.MY_LEARNER_VIEW,
      MY_LEARNER_PERMISSIONS.MY_LEARNER_DELETE,
    ] as string[]);

    coachRole.permissions = coachPermissions;
    await roleRepository.save(coachRole);
    console.log(
      `  ✅ Coach permissions updated (${coachPermissions.length} permissions)`,
    );

    // 5. Create Learner Persona (Global, System Role)
    console.log('🎓 Creating Learner persona...');
    let learnerRole = await roleRepository.findOne({
      where: { name: 'learner', organizationId: IsNull() },
      relations: ['permissions'],
    });

    if (!learnerRole) {
      learnerRole = roleRepository.create({
        name: 'learner',
        description: 'Learner with access to courses, content, and assessments',
        status: true,
        organizationId: null,
        persona: 'learner',
        isSystemRole: true,
      });
      await roleRepository.save(learnerRole);
      console.log('  ✅ Learner role created');
    } else {
      console.log('  🔄 Learner role already exists - updating permissions...');
      learnerRole.persona = 'learner';
      learnerRole.isSystemRole = true;
      learnerRole.organizationId = null;
      await roleRepository.save(learnerRole);
    }

    // Clear all existing permissions for this base role, then assign only the hardcoded set
    learnerRole.permissions = [];
    await roleRepository.save(learnerRole);

    // Assign learner permissions
    const learnerPermissions = await getPermissions([
      // Profile (own only)
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Course access
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_ENROLL,
      // Content access
      COURSE_PERMISSIONS.CONTENT_VIEW,
      // Resources (parent module - view only)
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      // Assessments - Assessment (parent module)
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_TAKE,
      // Assessments - Assignment
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT,
      // RRI (Take only)
      RRI_PERMISSIONS.RRI_TAKE,
      // Events (view, list, and register for learners - also used for Sessions)
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_REGISTER,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_LEARNER_VIEW,
    ] as string[]);

    learnerRole.permissions = learnerPermissions;
    await roleRepository.save(learnerRole);
    console.log(
      `  ✅ Learner permissions updated (${learnerPermissions.length} permissions)`,
    );

    console.log('🎉 Persona seeding completed successfully!');
    console.log('\n📊 Summary:');
    console.log('  - Superadmin: 1 permission (system.superadmin)');
    console.log(`  - Admin: ${adminPermissions.length} permissions`);
    console.log(`  - Instructor: ${instructorPermissions.length} permissions`);
    console.log(`  - Coach: ${coachPermissions.length} permissions`);
    console.log(`  - Learner: ${learnerPermissions.length} permissions`);
  } catch (err) {
    console.error('❌ Error during persona seeding:', err);
    throw err;
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('🔌 Data Source connection closed');
    }
  }
}

// Run the seeding
seedPersonas().catch((error) => {
  console.error('💥 Seed error:', error);
  process.exit(1);
});
