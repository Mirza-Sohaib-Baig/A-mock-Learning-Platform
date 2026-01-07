/**
 * Utility to parse permission names and convert them to nested module/function/action structure
 * Used for formatting permissions in API responses to match the whoami API format
 */

import { SYSTEM_PERMISSIONS } from '../constants/permissions.constants';

/**
 * Parse permission name to extract module, function, and action
 * Examples:
 * - "users.account.create" -> { module: "Users", function: "Account", action: "Create" }
 * - "courses.content.view" -> { module: "Courses", function: "Content", action: "View" }
 * - "dashboard.admin.view" -> { module: "Dashboard", function: "Admin", action: "View" }
 * - "assessments.rri.take" -> { module: "Assessments", function: "RRI", action: "Take" }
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
      coaching: 'Coaching',
      question: 'Question',
      ai: 'AI',
    };
    const moduleName = moduleMap[module] || module.charAt(0).toUpperCase() + module.slice(1);

    // Map function names (singular sub-modules)
    let functionName =
      functionPart.charAt(0).toUpperCase() + functionPart.slice(1);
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
      rri: 'RRI',
      case: 'Case',
      learners: 'Learners',
      coaches: 'Coaches',
      event: 'Event',
      report: 'Report',
      dashboard: 'Dashboard',
      organization: 'Organization',
      settings: 'Settings',
      admin: 'Admin',
      instructor: 'Instructor',
      coach: 'Coach',
    };
    functionName = functionMap[functionPart] || functionName;

    // Map action names (edit -> update for consistency)
    let actionName = action.charAt(0).toUpperCase() + action.slice(1);
    const actionMap: Record<string, string> = {
      create: 'Create',
      view: 'View',
      edit: 'Update',
      update: 'Update',
      delete: 'Delete',
      list: 'List',
      take: 'Take',
      submit: 'Submit',
      grade: 'Grade',
      enroll: 'Enroll',
      publish: 'Publish',
      generate: 'Generate',
      register: 'Register',
      assign: 'Assign',
    };
    actionName = actionMap[action] || actionName;

    return { module: moduleName, function: functionName, action: actionName };
  }

  // Handle 2-part permissions (e.g., legacy "course.create", "rri.take" - should be rare with new structure)
  if (parts.length === 2) {
    const [module, action] = parts;
    let moduleName = module.charAt(0).toUpperCase() + module.slice(1);
    let functionName = 'Information';
    let actionName = action.charAt(0).toUpperCase() + action.slice(1);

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
      organization: 'Organizations',
      organizations: 'Organizations',
    };
    moduleName = moduleMap[module] || moduleName;

    // Special handling for legacy 2-part permissions
    if (module === 'course' || module === 'courses') {
      functionName = 'Course';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Update',
        update: 'Update',
        delete: 'Delete',
        list: 'List',
        enroll: 'Enroll',
        publish: 'Publish',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'organization' || module === 'organizations') {
      functionName = 'Organization';
    } else if (module === 'resource' || module === 'resources') {
      functionName = 'Resource';
    } else if (module === 'assessment' || module === 'assessments') {
      functionName = 'Assessment';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Update',
        update: 'Update',
        delete: 'Delete',
        list: 'List',
        take: 'Take',
        grade: 'Grade',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'dashboard') {
      const dashboardMap: Record<string, string> = {
        superadmin: 'Superadmin',
        admin: 'Admin',
        instructor: 'Instructor',
        coach: 'Coach',
        learner: 'Learner',
      };
      functionName = dashboardMap[action] || 'Dashboard';
      actionName = 'View';
    } else if (module === 'report' || module === 'reports') {
      functionName = 'Report';
      const actionMap: Record<string, string> = {
        view: 'View',
        create: 'Create',
        delete: 'Delete',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'rri') {
      // RRI is now under assessments, but handle legacy format
      moduleName = 'Assessments';
      functionName = 'RRI';
      const actionMap: Record<string, string> = {
        assign: 'Assign',
        update: 'Update',
        view: 'View',
        take: 'Take',
        list: 'List',
      };
      actionName = actionMap[action] || actionName;
    } else if (module === 'event' || module === 'events') {
      functionName = 'Event';
      const actionMap: Record<string, string> = {
        create: 'Create',
        view: 'View',
        edit: 'Update',
        update: 'Update',
        delete: 'Delete',
        list: 'List',
        register: 'Register',
      };
      actionName = actionMap[action] || actionName;
    }

    return { module: moduleName, function: functionName, action: actionName };
  }

  // Handle 4-part permissions (e.g., "users.profile.view.others", "users.profile.update.others")
  if (parts.length === 4) {
    const [module, functionPart, action, modifier] = parts;
    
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
      organization: 'Organizations',
      organizations: 'Organizations',
    };
    const moduleName = moduleMap[module] || module.charAt(0).toUpperCase() + module.slice(1);
    
    // Map function names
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
      case: 'Case',
      event: 'Event',
      report: 'Report',
    };
    const functionName = functionMap[functionPart] || functionPart.charAt(0).toUpperCase() + functionPart.slice(1);

    // For "users.profile.view.others" -> Users.Profile.View
    // For "users.profile.update.others" -> Users.Profile.Update
    if (
      (module === 'user' || module === 'users') &&
      functionPart === 'profile' &&
      modifier === 'others'
    ) {
      const actionMap: Record<string, string> = {
        view: 'View',
        edit: 'Update',
        update: 'Update',
      };
      return { 
        module: 'Users', 
        function: 'Profile', 
        action: actionMap[action] || action.charAt(0).toUpperCase() + action.slice(1)
      };
    }

    // For "organizations.organization.settings.view" -> Organizations.Settings.View
    // For "organizations.organization.settings.update" -> Organizations.Settings.Update
    if (
      (module === 'organization' || module === 'organizations') &&
      functionPart === 'organization' &&
      action === 'settings'
    ) {
      const actionMap: Record<string, string> = {
        view: 'View',
        edit: 'Update',
        update: 'Update',
        create: 'Create',
        delete: 'Delete',
      };
      return {
        module: 'Organizations',
        function: 'Settings',
        action: actionMap[modifier] || modifier.charAt(0).toUpperCase() + modifier.slice(1),
      };
    }

    // Default action mapping (edit -> update)
    const actionMap: Record<string, string> = {
      create: 'Create',
      view: 'View',
      edit: 'Update',
      update: 'Update',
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
