import * as dotenv from 'dotenv';
dotenv.config();

import { DataSource } from 'typeorm';
import { User } from '../modules/users/entities/user.entity';
import { Role } from '../modules/roles/entities/role.entity';
import { Permission } from '../modules/permissions/entities/permission.entity';
import { UserProfile } from '../modules/users/entities/user-profile.entity';
import { CareerObjective } from '../modules/users/entities/career-objective.entity';
import { LearningGoal } from '../modules/users/entities/learning-goal.entity';
import { EmploymentHistory } from '../modules/users/entities/employment-history.entity';
import { ProfileQuestion } from '../modules/users/entities/profile-question.entity';
import { ProfileQuestionAnswer } from '../modules/users/entities/profile-question-answer.entity';

import { UserRepository } from '../modules/users/repositories/user.repository';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER,
  password: String(process.env.DB_PASSWORD || ''),
  database: process.env.DB_NAME,
  entities: [
    User,
    Role,
    Permission,
    UserProfile,
    CareerObjective,
    LearningGoal,
    EmploymentHistory,
    ProfileQuestion,
    ProfileQuestionAnswer,
  ],
  synchronize: false,
  logging: false,
});

console.log('ENV values:', {
  DB_HOST: process.env.DB_HOST,
  DB_PORT: process.env.DB_PORT,
  DB_USER: process.env.DB_USER,
  password: String(process.env.DB_PASSWORD || ''),
  DB_NAME: process.env.DB_NAME,
});

async function seedSystem() {
  try {
    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    // Get repositories
    const userRepository = AppDataSource.getRepository(User).extend(
      UserRepository.prototype,
    );
    const roleRepository = AppDataSource.getRepository(Role);
    const permissionRepository = AppDataSource.getRepository(Permission);

    console.log('🚀 Starting system seeding...');

    // Step 1: Create all system permissions
    console.log('📋 Creating system permissions...');
    const systemPermissions = [
      // User Management
      {
        name: 'user.create',
        module: 'User',
        function: 'Account',
        action: 'Create',
      },
      {
        name: 'user.view',
        module: 'User',
        function: 'Account',
        action: 'View',
      },
      {
        name: 'user.edit',
        module: 'User',
        function: 'Account',
        action: 'Edit',
      },
      {
        name: 'user.delete',
        module: 'User',
        function: 'Account',
        action: 'Delete',
      },
      {
        name: 'user.list',
        module: 'User',
        function: 'Account',
        action: 'List',
      },

      // Role Management
      {
        name: 'role.create',
        module: 'Role',
        function: 'Roles',
        action: 'Create',
      },
      { name: 'role.view', module: 'Role', function: 'Roles', action: 'View' },
      { name: 'role.edit', module: 'Role', function: 'Roles', action: 'Edit' },
      {
        name: 'role.delete',
        module: 'Role',
        function: 'Roles',
        action: 'Delete',
      },
      { name: 'role.list', module: 'Role', function: 'Roles', action: 'List' },

      // Permission Management
      {
        name: 'permission.create',
        module: 'Permission',
        function: 'Permissions',
        action: 'Create',
      },
      {
        name: 'permission.view',
        module: 'Permission',
        function: 'Permissions',
        action: 'View',
      },
      {
        name: 'permission.edit',
        module: 'Permission',
        function: 'Permissions',
        action: 'Edit',
      },
      {
        name: 'permission.delete',
        module: 'Permission',
        function: 'Permissions',
        action: 'Delete',
      },
      {
        name: 'permission.list',
        module: 'Permission',
        function: 'Permissions',
        action: 'List',
      },

      // Course Management
      {
        name: 'course.create',
        module: 'Course',
        function: 'Courses',
        action: 'Create',
      },
      {
        name: 'course.view',
        module: 'Course',
        function: 'Courses',
        action: 'View',
      },
      {
        name: 'course.edit',
        module: 'Course',
        function: 'Courses',
        action: 'Edit',
      },
      {
        name: 'course.delete',
        module: 'Course',
        function: 'Courses',
        action: 'Delete',
      },
      {
        name: 'course.list',
        module: 'Course',
        function: 'Courses',
        action: 'List',
      },

      // Assessment Management (formerly Exam)
      {
        name: 'assessment.create',
        module: 'Assessment',
        function: 'Assessments',
        action: 'Create',
      },
      {
        name: 'assessment.view',
        module: 'Assessment',
        function: 'Assessments',
        action: 'View',
      },
      {
        name: 'assessment.edit',
        module: 'Assessment',
        function: 'Assessments',
        action: 'Edit',
      },
      {
        name: 'assessment.delete',
        module: 'Assessment',
        function: 'Assessments',
        action: 'Delete',
      },
      {
        name: 'assessment.list',
        module: 'Assessment',
        function: 'Assessments',
        action: 'List',
      },

      // Resource Management
      {
        name: 'resource.create',
        module: 'Resource',
        function: 'Resources',
        action: 'Create',
      },
      {
        name: 'resource.view',
        module: 'Resource',
        function: 'Resources',
        action: 'View',
      },
      {
        name: 'resource.edit',
        module: 'Resource',
        function: 'Resources',
        action: 'Edit',
      },
      {
        name: 'resource.delete',
        module: 'Resource',
        function: 'Resources',
        action: 'Delete',
      },
      {
        name: 'resource.list',
        module: 'Resource',
        function: 'Resources',
        action: 'List',
      },

      // Question Library Management
      {
        name: 'question.create',
        module: 'Question',
        function: 'QuestionLibrary',
        action: 'Create',
      },
      {
        name: 'question.view',
        module: 'Question',
        function: 'QuestionLibrary',
        action: 'View',
      },
      {
        name: 'question.edit',
        module: 'Question',
        function: 'QuestionLibrary',
        action: 'Edit',
      },
      {
        name: 'question.delete',
        module: 'Question',
        function: 'QuestionLibrary',
        action: 'Delete',
      },
      {
        name: 'question.list',
        module: 'Question',
        function: 'QuestionLibrary',
        action: 'List',
      },

      // AI Module
      { name: 'ai.generate', module: 'AI', function: 'AI', action: 'Generate' },
      { name: 'ai.view', module: 'AI', function: 'AI', action: 'View' },
      { name: 'ai.list', module: 'AI', function: 'AI', action: 'List' },

      // Dashboard Module
      {
        name: 'dashboard.admin.view',
        module: 'Dashboard',
        function: 'Admin',
        action: 'View',
      },
      {
        name: 'dashboard.instructor.view',
        module: 'Dashboard',
        function: 'Instructor',
        action: 'View',
      },
      {
        name: 'dashboard.coach.view',
        module: 'Dashboard',
        function: 'Coach',
        action: 'View',
      },
      {
        name: 'dashboard.learner.view',
        module: 'Dashboard',
        function: 'Learner',
        action: 'View',
      },

      // System Administration
      {
        name: 'system.settings',
        module: 'System',
        function: 'Settings',
        action: 'Manage',
      },
      {
        name: 'system.logs',
        module: 'System',
        function: 'Logs',
        action: 'View',
      },
      {
        name: 'system.backup',
        module: 'System',
        function: 'Backup',
        action: 'Manage',
      },
    ];

    const createdPermissions: Permission[] = [];
    for (const permData of systemPermissions) {
      let permission = await permissionRepository.findOne({
        where: { name: permData.name },
      });

      if (!permission) {
        permission = permissionRepository.create(permData);
        await permissionRepository.save(permission);
        console.log(`  ✅ Permission created: ${permData.name}`);
      } else {
        console.log(`  ℹ️  Permission already exists: ${permData.name}`);
      }
      createdPermissions.push(permission);
    }

    // Step 2: Create system roles
    console.log('👥 Creating system roles...');

    // Admin Role
    let adminRole = await roleRepository.findOne({
      where: { name: 'admin' },
      relations: ['permissions'],
    });

    if (!adminRole) {
      adminRole = roleRepository.create({
        name: 'admin',
        description: 'Administrator role with full system access',
        status: true,
      });
      await roleRepository.save(adminRole);
      console.log('  ✅ Admin role created');
    } else {
      console.log('  ℹ️  Admin role already exists');
    }

    // Assign all permissions to admin role
    adminRole.permissions = createdPermissions;
    await roleRepository.save(adminRole);
    console.log('  ✅ All permissions assigned to admin role');

    // Editor Role (limited permissions)
    let editorRole = await roleRepository.findOne({
      where: { name: 'editor' },
      relations: ['permissions'],
    });

    if (!editorRole) {
      editorRole = roleRepository.create({
        name: 'editor',
        description: 'Editor role with content management permissions',
        status: true,
      });
      await roleRepository.save(editorRole);
      console.log('  ✅ Editor role created');
    } else {
      console.log('  ℹ️  Editor role already exists');
    }

    // Assign editor permissions
    const editorPermissions = createdPermissions.filter(
      (p) =>
        p.module === 'Course' ||
        p.module === 'Resource' ||
        p.module === 'Question' ||
        (p.module === 'User' && p.action === 'View'),
    );
    editorRole.permissions = editorPermissions;
    await roleRepository.save(editorRole);
    console.log('  ✅ Editor permissions assigned');

    // Viewer Role (read-only)
    let viewerRole = await roleRepository.findOne({
      where: { name: 'viewer' },
      relations: ['permissions'],
    });

    if (!viewerRole) {
      viewerRole = roleRepository.create({
        name: 'viewer',
        description: 'Viewer role with read-only access',
        status: true,
      });
      await roleRepository.save(viewerRole);
      console.log('  ✅ Viewer role created');
    } else {
      console.log('  ℹ️  Viewer role already exists');
    }

    // Assign viewer permissions (read-only)
    const viewerPermissions = createdPermissions.filter(
      (p) => p.action === 'View' || p.action === 'List',
    );
    viewerRole.permissions = viewerPermissions;
    await roleRepository.save(viewerRole);
    console.log('  ✅ Viewer permissions assigned');

    // Learner Role (basic access)
    let learnerRole = await roleRepository.findOne({
      where: { name: 'learner' },
      relations: ['permissions'],
    });

    if (!learnerRole) {
      learnerRole = roleRepository.create({
        name: 'learner',
        description: 'Learner role with basic access to courses and resources',
        status: true,
      });
      await roleRepository.save(learnerRole);
      console.log('  ✅ Learner role created');
    } else {
      console.log('  ℹ️  Learner role already exists');
    }

    // Assign learner permissions
    const learnerPermissions = createdPermissions.filter(
      (p) =>
        (p.module === 'Course' && p.action === 'View') ||
        (p.module === 'Resource' && p.action === 'View') ||
        (p.module === 'Exam' && p.action === 'View'),
    );
    learnerRole.permissions = learnerPermissions;
    await roleRepository.save(learnerRole);
    console.log('  ✅ Learner permissions assigned');

    // Step 3: Create admin user
    console.log('👤 Creating admin user...');
    const adminEmail = 'superadmin@nebula.com';
    const existingAdmin = await userRepository.findOne({
      where: { email: adminEmail },
      relations: ['roles'],
    });

    if (!existingAdmin) {
      const newAdmin = userRepository.create({
        firstName: 'Super',
        lastName: 'Admin',
        email: 'superadmin@nebula.com',
        username: 'superadmin',
        password: 'test12345', // Plain text password - will be hashed by @BeforeInsert()
        subscriptionIds: ['123e4567-e89b-12d3-a456-426614174100'],
        roles: [adminRole],
      });

      await userRepository.save(newAdmin);
      console.log('  ✅ Admin user created successfully with admin role!');
    } else {
      console.log('  ℹ️  Admin user already exists');
    }

    console.log('🎉 System seeding completed successfully!');
  } catch (err) {
    console.error('❌ Error during system seeding:', err);
    throw err;
  } finally {
    // Close the connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('🔌 Data Source connection closed');
    }
  }
}

// Run the seeding
seedSystem().catch((error) => {
  console.error('💥 Seed error:', error);
  process.exit(1);
});
