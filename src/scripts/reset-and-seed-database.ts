import * as dotenv from 'dotenv';
dotenv.config();

import { DataSource } from 'typeorm';
import { Role } from '../modules/roles/entities/role.entity';
import { Permission } from '../modules/permissions/entities/permission.entity';
import { User } from '../modules/users/entities/user.entity';
import { Organization } from '../modules/organizations/entities/organization.entity';
import { UserOrganization } from '../modules/organizations/entities/user-organization.entity';
import {
  SYSTEM_PERMISSIONS,
  USER_PERMISSIONS,
  COURSE_PERMISSIONS,
  ASSESSMENT_PERMISSIONS,
  LEARNER_PERMISSIONS,
  COACHING_PERMISSIONS,
  ORGANIZATION_PERMISSIONS,
  RESOURCE_PERMISSIONS,
  QUESTION_PERMISSIONS,
  AI_PERMISSIONS,
  EXAM_PERMISSIONS,
  DASHBOARD_PERMISSIONS,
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

/**
 * Parse permission name to extract module, function, and action
 * Examples:
 * - "user.account.create" -> { module: "User", function: "Account", action: "Create" }
 * - "course.content.view" -> { module: "Course", function: "Content", action: "View" }
 * - "assessment.quiz.create" -> { module: "Assessment", function: "Quizzes", action: "Create" }
 * - "system.superadmin" -> { module: "System", function: "Superadmin", action: "Manage" }
 */
function parsePermissionName(permissionName: string): {
  module: string;
  function: string;
  action: string;
} {
  const parts = permissionName.split('.');

  // Handle special cases
  if (permissionName === SYSTEM_PERMISSIONS.SUPERADMIN) {
    return { module: 'System', function: 'Superadmin', action: 'Manage' };
  }

  if (permissionName.startsWith('system.')) {
    const systemPart = parts[1];
    return {
      module: 'System',
      function: systemPart.charAt(0).toUpperCase() + systemPart.slice(1),
      action: 'Manage',
    };
  }

  // Standard format: module.function.action
  if (parts.length === 3) {
    const [module, functionPart, action] = parts;

    // Special handling for dashboard permissions (e.g., "dashboard.learner.view" -> Dashboard.Learner.View)
    if (module === 'dashboard') {
      const dashboardMap: Record<string, string> = {
        superadmin: 'Superadmin',
        admin: 'Admin',
        instructor: 'Instructor',
        coach: 'Coach',
        learner: 'Learner',
      };
      return {
        module: 'Dashboard',
        function: dashboardMap[functionPart] || 'Dashboard',
        action: 'View',
      };
    }

    // Map module names
    const moduleName = module.charAt(0).toUpperCase() + module.slice(1);

    // Map function names (pluralize where needed)
    let functionName =
      functionPart.charAt(0).toUpperCase() + functionPart.slice(1);
    const functionMap: Record<string, string> = {
      account: 'Account',
      role: 'Roles',
      roles: 'Roles',
      profile: 'Profile',
      courses: 'Courses',
      course: 'Courses',
      content: 'Content',
      resource: 'Resources',
      resources: 'Resources',
      assessment: 'Assessment',
      grading: 'Grading',
      pricing: 'Pricing',
      quiz: 'Quizzes',
      quizzes: 'Quizzes',
      assignment: 'Assignments',
      assignments: 'Assignments',
      practicum: 'Practicum',
      exam: 'Exams',
      exams: 'Exams',
      question: 'QuestionLibrary',
      learner: 'Information',
      progress: 'Progress',
      coaching: 'Coaching',
      organization: 'Organization',
      settings: 'Settings',
      ai: 'AI',
      dashboard: 'Dashboard',
      admin: 'Admin',
      instructor: 'Instructor',
      coach: 'Coach',
    };
    functionName = functionMap[functionPart] || functionName;

    // Map action names
    let actionName = action.charAt(0).toUpperCase() + action.slice(1);
    const actionMap: Record<string, string> = {
      create: 'Create',
      view: 'View',
      edit: 'Edit',
      delete: 'Delete',
      list: 'List',
      take: 'Take',
      submit: 'Submit',
      grade: 'Grade',
      enroll: 'Enroll',
      publish: 'Publish',
      generate: 'Generate',
    };
    actionName = actionMap[action] || actionName;

    return { module: moduleName, function: functionName, action: actionName };
  }

  // Handle 2-part permissions (e.g., "course.create", "learner.view")
  if (parts.length === 2) {
    const [module, action] = parts;
    let moduleName = module.charAt(0).toUpperCase() + module.slice(1);
    let functionName = 'Information';
    let actionName = action.charAt(0).toUpperCase() + action.slice(1);

    // Special handling for course.* permissions (e.g., "course.create" -> Course.Courses.Create)
    if (module === 'course') {
      moduleName = 'Course';
      functionName = 'Courses';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Edit',
        delete: 'Delete',
        list: 'List',
        enroll: 'Enroll',
        publish: 'Publish',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'learner') {
      moduleName = 'Learner';
      if (action === 'view') {
        functionName = 'Information';
      } else if (action === 'progress') {
        // This won't match, but keeping for structure
        functionName = 'Progress';
      }
    } else if (module === 'coaching') {
      moduleName = 'Coaching';
      functionName = 'Coaching';
    } else if (module === 'organization') {
      moduleName = 'Organization';
      functionName = 'Organization';
    } else if (module === 'resource') {
      moduleName = 'Resource';
      functionName = 'Resources';
    } else if (module === 'question') {
      moduleName = 'Question';
      functionName = 'QuestionLibrary';
    } else if (module === 'ai') {
      moduleName = 'AI';
      functionName = 'AI';
    } else if (module === 'assessment') {
      moduleName = 'Assessment';
      functionName = 'Assessments';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Edit',
        delete: 'Delete',
        list: 'List',
        take: 'Take',
        grade: 'Grade',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'dashboard') {
      moduleName = 'Dashboard';
      const dashboardMap: Record<string, string> = {
        superadmin: 'Superadmin',
        admin: 'Admin',
        instructor: 'Instructor',
        coach: 'Coach',
        learner: 'Learner',
      };
      functionName = dashboardMap[action] || 'Dashboard';
      actionName = 'View';
    } else if (module === 'report') {
      moduleName = 'Report';
      functionName = 'Reports';
      const actionMap: Record<string, string> = {
        view: 'View',
        create: 'Create',
        delete: 'Delete',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'rri') {
      moduleName = 'RRI';
      functionName = 'RRI';
      const actionMap: Record<string, string> = {
        assign: 'Assign',
        update: 'Update',
        view: 'View',
        take: 'Take',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'event') {
      moduleName = 'Event';
      functionName = 'Events';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Edit',
        delete: 'Delete',
        list: 'List',
        register: 'Register',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'case') {
      moduleName = 'Case';
      functionName = 'CaseManagement';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Edit',
        delete: 'Delete',
      };
      actionName = actionMap[action] || actionName;
    }

    return { module: moduleName, function: functionName, action: actionName };
  }

  // Handle 4-part permissions (e.g., "user.profile.view.others")
  if (parts.length === 4) {
    const [module, functionPart, action, modifier] = parts;
    const moduleName = module.charAt(0).toUpperCase() + module.slice(1);
    const functionName =
      functionPart.charAt(0).toUpperCase() + functionPart.slice(1);

    // For "user.profile.view.others" -> User.Profile.View
    if (
      module === 'user' &&
      functionPart === 'profile' &&
      modifier === 'others'
    ) {
      return { module: 'User', function: 'Profile', action: 'View' };
    }

    // Default action mapping
    const actionMap: Record<string, string> = {
      create: 'Create',
      view: 'View',
      edit: 'Edit',
      delete: 'Delete',
    };
    const actionName =
      actionMap[action] || action.charAt(0).toUpperCase() + action.slice(1);

    return { module: moduleName, function: functionName, action: actionName };
  }

  // Ultimate fallback
  return {
    module: 'System',
    function: 'General',
    action: 'Manage',
  };
}

async function resetAndSeedDatabase() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    const roleRepository = AppDataSource.getRepository(Role);
    const permissionRepository = AppDataSource.getRepository(Permission);
    const userRepository = AppDataSource.getRepository(User);
    const organizationRepository = AppDataSource.getRepository(Organization);
    const userOrganizationRepository =
      AppDataSource.getRepository(UserOrganization);

    console.log('\n🧹 Starting database cleanup...');

    // Use TRUNCATE CASCADE to delete all data and handle foreign key constraints
    console.log('  🗑️  Truncating all tables with CASCADE...');

    // Disable foreign key checks temporarily for a clean reset
    await AppDataSource.query('SET session_replication_role = replica;');

    // Delete in order to respect foreign key constraints
    const tablesToDelete = [
      'user_roles',
      'user_permissions',
      'role_permissions',
      'user_org',
      'lms_user',
      'role',
      'permission',
      'organization',
    ];

    for (const table of tablesToDelete) {
      try {
        await AppDataSource.query(`TRUNCATE TABLE "${table}" CASCADE`);
        console.log(`  ✅ Truncated ${table}`);
      } catch (error) {
        // If table doesn't exist or has no data, continue
        console.log(`  ℹ️  Skipped ${table} (may not exist or already empty)`);
      }
    }

    // Re-enable foreign key checks
    await AppDataSource.query('SET session_replication_role = DEFAULT;');

    console.log('✅ Database cleanup completed!\n');

    // Step 6: Seed all permissions from constants
    console.log('🌱 Seeding permissions from constants...');
    const permissionMap = new Map<string, Permission>();

    // Collect all unique permission values from all permission constant objects
    // This ensures we get all permissions even if there are duplicate keys in the spread
    const allPermissionNames = new Set<string>();

    // Add permissions from each constant object individually to avoid key conflicts
    Object.values(SYSTEM_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(USER_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(COURSE_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(ASSESSMENT_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(LEARNER_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(COACHING_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(ORGANIZATION_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(RESOURCE_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(QUESTION_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(AI_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(EXAM_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(DASHBOARD_PERMISSIONS).forEach((p) =>
      allPermissionNames.add(p),
    );
    Object.values(REPORT_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(RRI_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(EVENT_PERMISSIONS).forEach((p) => allPermissionNames.add(p));
    Object.values(CASE_PERMISSIONS).forEach((p) => allPermissionNames.add(p));

    const uniquePermissionNames = Array.from(allPermissionNames).sort();
    console.log(
      `  📋 Found ${uniquePermissionNames.length} unique permissions in constants`,
    );

    for (const permissionName of uniquePermissionNames) {
      const {
        module,
        function: functionName,
        action,
      } = parsePermissionName(permissionName);

      // Check if permission already exists (shouldn't after truncate, but just in case)
      let permission = await permissionRepository.findOne({
        where: { name: permissionName },
      });

      if (!permission) {
        permission = permissionRepository.create({
          name: permissionName,
          module,
          function: functionName,
          action,
          isActive: true,
        });
        permission = await permissionRepository.save(permission);
      } else {
        // Update existing permission to ensure correct structure
        permission.module = module;
        permission.function = functionName;
        permission.action = action;
        permission.isActive = true;
        permission = await permissionRepository.save(permission);
      }

      permissionMap.set(permissionName, permission);
      console.log(
        `  ✅ Created/Updated permission: ${permissionName} (${module}.${functionName}.${action})`,
      );
    }

    // Verify all permissions were created
    const createdCount = await permissionRepository.count();
    console.log(
      `\n✅ ${permissionMap.size} permissions processed, ${createdCount} total permissions in database!\n`,
    );

    if (permissionMap.size !== createdCount) {
      console.warn(
        `  ⚠️  Warning: Expected ${permissionMap.size} permissions but found ${createdCount} in database`,
      );
    }

    // Step 7: Create global system roles
    console.log('👥 Creating global system roles...');

    // 7.1 Superadmin Role
    // NOTE: Superadmin has ALL permissions (god mode - no restrictions)
    console.log('  👑 Creating Superadmin role...');
    const superadminRole = roleRepository.create({
      name: 'superadmin',
      description:
        'System superadmin with full access to all resources across all organizations',
      status: true,
      organizationId: null,
      persona: null,
      isSystemRole: true,
    });
    await roleRepository.save(superadminRole);

    const superadminPermissions = [
      // System permissions
      SYSTEM_PERMISSIONS.SUPERADMIN,
      SYSTEM_PERMISSIONS.ORGANIZATIONS_ALL,
      SYSTEM_PERMISSIONS.USERS_ALL,
      SYSTEM_PERMISSIONS.ROLES_ALL,
      SYSTEM_PERMISSIONS.SETTINGS_ALL,
      // User management (all admin permissions)
      USER_PERMISSIONS.ACCOUNT_CREATE,
      USER_PERMISSIONS.ACCOUNT_VIEW,
      USER_PERMISSIONS.ACCOUNT_EDIT,
      USER_PERMISSIONS.ACCOUNT_DELETE,
      USER_PERMISSIONS.ACCOUNT_LIST,
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      USER_PERMISSIONS.PROFILE_VIEW_OTHERS,
      USER_PERMISSIONS.PROFILE_EDIT_OTHERS,
      // Role management
      USER_PERMISSIONS.ROLE_CREATE,
      USER_PERMISSIONS.ROLE_VIEW,
      USER_PERMISSIONS.ROLE_EDIT,
      USER_PERMISSIONS.ROLE_DELETE,
      USER_PERMISSIONS.ROLE_LIST,
      // Course management (all)
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      // COURSE_PERMISSIONS.COURSE_ENROLL, // Learner-specific
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      COURSE_PERMISSIONS.RESOURCE_CREATE,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      COURSE_PERMISSIONS.RESOURCE_EDIT,
      COURSE_PERMISSIONS.RESOURCE_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      // COURSE_PERMISSIONS.ASSESSMENT_TAKE, // Learner-specific
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      COURSE_PERMISSIONS.PRICING_VIEW,
      COURSE_PERMISSIONS.PRICING_EDIT,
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
      RESOURCE_PERMISSIONS.RESOURCE_LIST,
      // Exams (all)
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_EDIT,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // EXAM_PERMISSIONS.EXAM_TAKE, // Learner-specific
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Reports (all)
      REPORT_PERMISSIONS.REPORT_VIEW,
      REPORT_PERMISSIONS.REPORT_CREATE,
      REPORT_PERMISSIONS.REPORT_DELETE,
      // Assessments (all)
      ASSESSMENT_PERMISSIONS.QUIZ_CREATE,
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.QUIZ_EDIT,
      ASSESSMENT_PERMISSIONS.QUIZ_DELETE,
      // ASSESSMENT_PERMISSIONS.QUIZ_TAKE, // Learner-specific
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_CREATE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_DELETE,
      // ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT, // Learner-specific
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_CREATE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      ASSESSMENT_PERMISSIONS.PRACTICUM_EDIT,
      ASSESSMENT_PERMISSIONS.PRACTICUM_DELETE,
      // RRI (all permissions except take - create, view, list, assign, update)
      RRI_PERMISSIONS.RRI_ASSIGN,
      RRI_PERMISSIONS.RRI_UPDATE,
      RRI_PERMISSIONS.RRI_VIEW,
      // RRI_PERMISSIONS.RRI_TAKE, // Learner-specific
      RRI_PERMISSIONS.RRI_LIST,
      // Events (all)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      EVENT_PERMISSIONS.EVENT_LIST,
      // EVENT_PERMISSIONS.EVENT_REGISTER, // Learner-specific
      // Learner management (all)
      LEARNER_PERMISSIONS.LEARNER_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_EDIT,
      // Coaching (all)
      COACHING_PERMISSIONS.COACHING_VIEW,
      COACHING_PERMISSIONS.COACHING_CREATE,
      COACHING_PERMISSIONS.COACHING_EDIT,
      COACHING_PERMISSIONS.COACHING_DELETE,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_SUPERADMIN_VIEW,
    ]
      .map((name) => permissionMap.get(name))
      .filter((p): p is Permission => p !== undefined);

    superadminRole.permissions = superadminPermissions;
    await roleRepository.save(superadminRole);
    console.log(
      `  ✅ Superadmin role created with ${superadminPermissions.length} permissions (god mode - all permissions)`,
    );

    // 7.2 Admin Role
    // NOTE: Each role should have exactly ONE dashboard permission for frontend routing
    console.log('  👔 Creating Admin role...');
    const adminRole = roleRepository.create({
      name: 'admin',
      description:
        'Organizational administrator with full access within organization',
      status: true,
      organizationId: null,
      persona: 'admin',
      isSystemRole: true,
    });
    await roleRepository.save(adminRole);

    const adminPermissions = [
      // User management
      USER_PERMISSIONS.ACCOUNT_CREATE,
      USER_PERMISSIONS.ACCOUNT_VIEW,
      USER_PERMISSIONS.ACCOUNT_EDIT,
      USER_PERMISSIONS.ACCOUNT_DELETE,
      USER_PERMISSIONS.ACCOUNT_LIST,
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      USER_PERMISSIONS.PROFILE_VIEW_OTHERS,
      USER_PERMISSIONS.PROFILE_EDIT_OTHERS,
      // Role management
      USER_PERMISSIONS.ROLE_CREATE,
      USER_PERMISSIONS.ROLE_VIEW,
      USER_PERMISSIONS.ROLE_EDIT,
      USER_PERMISSIONS.ROLE_LIST,
      // Course management
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_DELETE,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.COURSE_PUBLISH,
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      COURSE_PERMISSIONS.RESOURCE_CREATE,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      COURSE_PERMISSIONS.RESOURCE_EDIT,
      COURSE_PERMISSIONS.RESOURCE_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      COURSE_PERMISSIONS.PRICING_VIEW,
      COURSE_PERMISSIONS.PRICING_EDIT,
      // Organization permissions removed - only superadmin can manage organizations
      // Resources
      RESOURCE_PERMISSIONS.RESOURCE_CREATE,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_EDIT,
      RESOURCE_PERMISSIONS.RESOURCE_DELETE,
      RESOURCE_PERMISSIONS.RESOURCE_LIST,
      // Exams
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_EDIT,
      EXAM_PERMISSIONS.EXAM_DELETE,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Reports
      REPORT_PERMISSIONS.REPORT_VIEW,
      REPORT_PERMISSIONS.REPORT_CREATE,
      REPORT_PERMISSIONS.REPORT_DELETE,
      // Events (also used for Sessions/Scheduled Courses)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_DELETE,
      EVENT_PERMISSIONS.EVENT_LIST,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_ADMIN_VIEW,
    ]
      .map((name) => permissionMap.get(name))
      .filter((p): p is Permission => p !== undefined);

    adminRole.permissions = adminPermissions;
    await roleRepository.save(adminRole);
    const adminDashboardPerm = adminPermissions.find((p) =>
      p.name.startsWith('dashboard.'),
    );
    console.log(
      `  ✅ Admin role created with ${adminPermissions.length} permissions (Dashboard: ${adminDashboardPerm?.name || 'NONE'})`,
    );

    // 7.3 Instructor Role
    // NOTE: Each role should have exactly ONE dashboard permission for frontend routing
    console.log('  📚 Creating Instructor role...');
    const instructorRole = roleRepository.create({
      name: 'instructor',
      description:
        'Course instructor with content and assessment management permissions',
      status: true,
      organizationId: null,
      persona: 'instructor',
      isSystemRole: true,
    });
    await roleRepository.save(instructorRole);

    const instructorPermissions = [
      // Course management
      COURSE_PERMISSIONS.COURSE_CREATE,
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_EDIT,
      COURSE_PERMISSIONS.COURSE_LIST,
      // Content management
      COURSE_PERMISSIONS.CONTENT_CREATE,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      COURSE_PERMISSIONS.CONTENT_EDIT,
      COURSE_PERMISSIONS.CONTENT_DELETE,
      // Assessment management
      COURSE_PERMISSIONS.ASSESSMENT_CREATE,
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_EDIT,
      COURSE_PERMISSIONS.ASSESSMENT_DELETE,
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      // Resources
      COURSE_PERMISSIONS.RESOURCE_CREATE,
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      COURSE_PERMISSIONS.RESOURCE_EDIT,
      COURSE_PERMISSIONS.RESOURCE_DELETE,
      // Grading
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      // Assessments
      ASSESSMENT_PERMISSIONS.QUIZ_CREATE,
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.QUIZ_EDIT,
      ASSESSMENT_PERMISSIONS.QUIZ_DELETE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_CREATE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_EDIT,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_DELETE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_CREATE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      ASSESSMENT_PERMISSIONS.PRACTICUM_EDIT,
      ASSESSMENT_PERMISSIONS.PRACTICUM_DELETE,
      // Exams
      EXAM_PERMISSIONS.EXAM_CREATE,
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_EDIT,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Profile
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Events (view, list, create, edit for instructors - also used for Sessions)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_LIST,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_INSTRUCTOR_VIEW,
    ]
      .map((name) => permissionMap.get(name))
      .filter((p): p is Permission => p !== undefined);

    instructorRole.permissions = instructorPermissions;
    await roleRepository.save(instructorRole);
    const instructorDashboardPerm = instructorPermissions.find((p) =>
      p.name.startsWith('dashboard.'),
    );
    console.log(
      `  ✅ Instructor role created with ${instructorPermissions.length} permissions (Dashboard: ${instructorDashboardPerm?.name || 'NONE'})`,
    );

    // 7.4 Coach Role
    // NOTE: Each role should have exactly ONE dashboard permission for frontend routing
    console.log('  🎯 Creating Coach role...');
    const coachRole = roleRepository.create({
      name: 'coach',
      description:
        'Coach with learner support and progress tracking permissions',
      status: true,
      organizationId: null,
      persona: 'coach',
      isSystemRole: true,
    });
    await roleRepository.save(coachRole);

    const coachPermissions = [
      // Learner management
      LEARNER_PERMISSIONS.LEARNER_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_VIEW,
      LEARNER_PERMISSIONS.LEARNER_PROGRESS_EDIT,
      // Course view (read-only)
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_LIST,
      COURSE_PERMISSIONS.CONTENT_VIEW,
      // Assessment viewing and grading
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_GRADE,
      COURSE_PERMISSIONS.GRADING_VIEW,
      COURSE_PERMISSIONS.GRADING_EDIT,
      // Coaching
      COACHING_PERMISSIONS.COACHING_VIEW,
      COACHING_PERMISSIONS.COACHING_CREATE,
      COACHING_PERMISSIONS.COACHING_EDIT,
      COACHING_PERMISSIONS.COACHING_DELETE,
      // Assessments
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_GRADE,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      // Exams
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_GRADE,
      // Profile
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // Events (create, view, edit, list for coaches - also used for Sessions)
      EVENT_PERMISSIONS.EVENT_CREATE,
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_EDIT,
      EVENT_PERMISSIONS.EVENT_LIST,
      // Case Management (all)
      CASE_PERMISSIONS.CASE_VIEW,
      CASE_PERMISSIONS.CASE_CREATE,
      CASE_PERMISSIONS.CASE_EDIT,
      CASE_PERMISSIONS.CASE_DELETE,
      CASE_PERMISSIONS.CASE_LEARNERS_VIEW,
      CASE_PERMISSIONS.CASE_COACHES_VIEW,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_COACH_VIEW,
    ]
      .map((name) => permissionMap.get(name))
      .filter((p): p is Permission => p !== undefined);

    coachRole.permissions = coachPermissions;
    await roleRepository.save(coachRole);
    const coachDashboardPerm = coachPermissions.find((p) =>
      p.name.startsWith('dashboard.'),
    );
    console.log(
      `  ✅ Coach role created with ${coachPermissions.length} permissions (Dashboard: ${coachDashboardPerm?.name || 'NONE'})`,
    );

    // 7.5 Learner Role
    // NOTE: Each role should have exactly ONE dashboard permission for frontend routing
    console.log('  🎓 Creating Learner role...');
    const learnerRole = roleRepository.create({
      name: 'learner',
      description: 'Learner with access to courses, content, and assessments',
      status: true,
      organizationId: null,
      persona: 'learner',
      isSystemRole: true,
    });
    await roleRepository.save(learnerRole);

    const learnerPermissions = [
      // Course access
      COURSE_PERMISSIONS.COURSE_VIEW,
      COURSE_PERMISSIONS.COURSE_ENROLL,
      COURSE_PERMISSIONS.COURSE_LIST,
      // Content access
      COURSE_PERMISSIONS.CONTENT_VIEW,
      // Assessment access
      COURSE_PERMISSIONS.ASSESSMENT_VIEW,
      COURSE_PERMISSIONS.ASSESSMENT_TAKE,
      // Resources
      COURSE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_VIEW,
      RESOURCE_PERMISSIONS.RESOURCE_LIST,
      // Assessments
      ASSESSMENT_PERMISSIONS.QUIZ_VIEW,
      ASSESSMENT_PERMISSIONS.QUIZ_TAKE,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_VIEW,
      ASSESSMENT_PERMISSIONS.ASSIGNMENT_SUBMIT,
      ASSESSMENT_PERMISSIONS.PRACTICUM_VIEW,
      // Exams
      EXAM_PERMISSIONS.EXAM_VIEW,
      EXAM_PERMISSIONS.EXAM_LIST,
      EXAM_PERMISSIONS.EXAM_TAKE,
      // Profile (own profile only)
      USER_PERMISSIONS.PROFILE_VIEW,
      USER_PERMISSIONS.PROFILE_EDIT,
      // RRI (take only - learners can take RRI assessments)
      RRI_PERMISSIONS.RRI_TAKE,
      RRI_PERMISSIONS.RRI_VIEW,
      // Events (view, list, and register for learners - also used for Sessions)
      EVENT_PERMISSIONS.EVENT_VIEW,
      EVENT_PERMISSIONS.EVENT_LIST,
      EVENT_PERMISSIONS.EVENT_REGISTER,
      // Dashboard
      DASHBOARD_PERMISSIONS.DASHBOARD_LEARNER_VIEW,
    ]
      .map((name) => permissionMap.get(name))
      .filter((p): p is Permission => p !== undefined);

    learnerRole.permissions = learnerPermissions;
    await roleRepository.save(learnerRole);
    const learnerDashboardPerm = learnerPermissions.find((p) =>
      p.name.startsWith('dashboard.'),
    );
    console.log(
      `  ✅ Learner role created with ${learnerPermissions.length} permissions (Dashboard: ${learnerDashboardPerm?.name || 'NONE'})`,
    );

    console.log('✅ All global roles created!\n');

    // Step 8: Create Organization
    console.log('🏢 Creating organization...');
    const organization = organizationRepository.create({
      name: 'Nebula Learning',
      description: 'Main organization for Nebula LMS',
      email: 'contact@nebula.com',
      address: '123 Learning Street, Education City',
      phoneNumber: '+1-555-0123',
      website: 'https://nebula.com',
      status: 'active',
      config: {},
    });
    const savedOrganization = await organizationRepository.save(organization);
    console.log(`  ✅ Organization created: ${savedOrganization.name}\n`);

    // Step 9: Create Users
    console.log('👤 Creating users...');

    // 9.1 Super Admin User
    console.log('  👑 Creating Super Admin user...');
    const superAdminUser = userRepository.create({
      firstName: 'Super',
      lastName: 'Admin',
      username: 'superadmin',
      email: 'superadmin@nebula.com',
      password: 'superadmin123', // Will be hashed by @BeforeInsert
      status: 1,
      subscriptionIds: [],
    });
    await userRepository.save(superAdminUser);
    superAdminUser.roles = [superadminRole];
    await userRepository.save(superAdminUser);
    console.log('  ✅ Super Admin user created');

    // 9.2 Organization Admin User
    console.log('  👔 Creating Organization Admin user...');
    const orgAdminUser = userRepository.create({
      firstName: 'Organization',
      lastName: 'Admin',
      username: 'orgadmin',
      email: 'orgadmin@nebula.com',
      password: 'orgadmin123', // Will be hashed by @BeforeInsert
      status: 1,
      subscriptionIds: [],
    });
    await userRepository.save(orgAdminUser);
    orgAdminUser.roles = [adminRole];
    await userRepository.save(orgAdminUser);

    // Link org admin to organization
    const orgAdminUserOrg = userOrganizationRepository.create({
      userId: orgAdminUser.userId,
      organizationId: savedOrganization.organizationId,
      isAdmin: true,
      role: 'admin',
      status: 'active',
    });
    await userOrganizationRepository.save(orgAdminUserOrg);
    console.log('  ✅ Organization Admin user created');

    // 9.3 Instructor User
    console.log('  📚 Creating Instructor user...');
    const instructorUser = userRepository.create({
      firstName: 'John',
      lastName: 'Instructor',
      username: 'instructor',
      email: 'instructor@nebula.com',
      password: 'instructor123', // Will be hashed by @BeforeInsert
      status: 1,
      subscriptionIds: [],
    });
    await userRepository.save(instructorUser);
    instructorUser.roles = [instructorRole];
    await userRepository.save(instructorUser);

    // Link instructor to organization
    const instructorUserOrg = userOrganizationRepository.create({
      userId: instructorUser.userId,
      organizationId: savedOrganization.organizationId,
      isAdmin: false,
      role: 'instructor',
      status: 'active',
    });
    await userOrganizationRepository.save(instructorUserOrg);
    console.log('  ✅ Instructor user created');

    // 9.4 Coach User
    console.log('  🎯 Creating Coach user...');
    const coachUser = userRepository.create({
      firstName: 'Sarah',
      lastName: 'Coach',
      username: 'coach',
      email: 'coach@nebula.com',
      password: 'coach123', // Will be hashed by @BeforeInsert
      status: 1,
      subscriptionIds: [],
    });
    await userRepository.save(coachUser);
    coachUser.roles = [coachRole];
    await userRepository.save(coachUser);

    // Link coach to organization
    const coachUserOrg = userOrganizationRepository.create({
      userId: coachUser.userId,
      organizationId: savedOrganization.organizationId,
      isAdmin: false,
      role: 'coach',
      status: 'active',
    });
    await userOrganizationRepository.save(coachUserOrg);
    console.log('  ✅ Coach user created');

    // 9.5 Learner User
    console.log('  🎓 Creating Learner user...');
    const learnerUser = userRepository.create({
      firstName: 'Jane',
      lastName: 'Learner',
      username: 'learner',
      email: 'learner@nebula.com',
      password: 'learner123', // Will be hashed by @BeforeInsert
      status: 1,
      subscriptionIds: [],
    });
    await userRepository.save(learnerUser);
    learnerUser.roles = [learnerRole];
    await userRepository.save(learnerUser);

    // Link learner to organization
    const learnerUserOrg = userOrganizationRepository.create({
      userId: learnerUser.userId,
      organizationId: savedOrganization.organizationId,
      isAdmin: false,
      role: 'learner',
      status: 'active',
    });
    await userOrganizationRepository.save(learnerUserOrg);
    console.log('  ✅ Learner user created');

    console.log('✅ All users created!\n');

    // Summary
    console.log('🎉 Database reset and seeding completed successfully!\n');
    console.log('📊 Summary:');
    console.log(`  - Permissions: ${permissionMap.size}`);
    console.log(
      '  - Global Roles: 5 (superadmin, admin, instructor, coach, learner)',
    );
    console.log('  - Organization: 1 (Nebula Learning)');
    console.log('  - Users: 5');
    console.log('    • superadmin@nebula.com (password: superadmin123)');
    console.log('    • orgadmin@nebula.com (password: orgadmin123)');
    console.log('    • instructor@nebula.com (password: instructor123)');
    console.log('    • coach@nebula.com (password: coach123)');
    console.log('    • learner@nebula.com (password: learner123)');
    console.log('\n✨ You can now use these credentials to log in!');
  } catch (err) {
    console.error('❌ Error during database reset and seeding:', err);
    throw err;
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('\n🔌 Data Source connection closed');
    }
  }
}

// Run the script
resetAndSeedDatabase().catch((error) => {
  console.error('💥 Script error:', error);
  process.exit(1);
});
