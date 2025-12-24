/**
 * Utility to parse permission names and convert them to nested module/function/action structure
 * Used for formatting permissions in API responses to match the whoami API format
 */

import { SYSTEM_PERMISSIONS } from '../constants/permissions.constants';

/**
 * Parse permission name to extract module, function, and action
 * Examples:
 * - "user.account.create" -> { module: "User", function: "Account", action: "Create" }
 * - "course.content.view" -> { module: "Course", function: "Content", action: "View" }
 * - "dashboard.admin.view" -> { module: "Dashboard", function: "Admin", action: "View" }
 * - "rri.take" -> { module: "RRI", function: "RRI", action: "Take" }
 */
export function parsePermissionName(permissionName: string): {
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

    // Special handling for organization.settings.* permissions (e.g., "organization.settings.view" -> Organization.Settings.View)
    if (module === 'organization' && functionPart === 'settings') {
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Edit',
        delete: 'Delete',
      };
      return {
        module: 'Organization',
        function: 'Settings',
        action:
          actionMap[action] || action.charAt(0).toUpperCase() + action.slice(1),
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

  // Handle 2-part permissions (e.g., "course.create", "rri.take")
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
        list: 'List',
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

/**
 * Convert an array of permission names to nested module/function/action structure
 * Similar to groupPermissionsByModule but works with permission name strings
 */
export function convertPermissionsToNestedStructure(
  permissionNames: string[],
): {
  [moduleName: string]: {
    [functionName: string]: {
      [action: string]: boolean;
    };
  };
} {
  const grouped: {
    [moduleName: string]: {
      [functionName: string]: {
        [action: string]: boolean;
      };
    };
  } = {};

  permissionNames.forEach((permissionName) => {
    const {
      module,
      function: functionName,
      action,
    } = parsePermissionName(permissionName);

    if (!grouped[module]) {
      grouped[module] = {};
    }

    if (!grouped[module][functionName]) {
      grouped[module][functionName] = {};
    }

    grouped[module][functionName][action] = true;
  });

  return grouped;
}
