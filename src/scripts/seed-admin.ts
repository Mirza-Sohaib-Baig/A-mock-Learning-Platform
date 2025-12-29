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
console.log('Initializing database connection...');
AppDataSource.initialize()
  .then(() => {
    console.log('✅ Database connection established successfully');
    // Call your seeding logic here
  })
  .catch((error) => {
    console.error('❌ Error connecting to the database:', error.message);
    process.exit(1); // exit the script if connection fails
  });

async function seedAdmin() {
  try {
    // Initialize the data source
    await AppDataSource.initialize();
    console.log('Data Source has been initialized!');

    // Get repositories
    const userRepository = AppDataSource.getRepository(User).extend(
      UserRepository.prototype,
    );
    const roleRepository = AppDataSource.getRepository(Role);
    const permissionRepository = AppDataSource.getRepository(Permission);

    const adminEmail = 'superadmin@nebula.com';
    const existingAdmin = await userRepository.findOne({
      where: { email: adminEmail },
      relations: ['roles'],
    });

    if (existingAdmin) {
      console.log('Admin user already exists');
      await AppDataSource.destroy();
      return;
    }

    // Create admin role if it doesn't exist
    let adminRole = await roleRepository.findOne({
      where: { name: 'admin' },
      relations: ['permissions'],
    });

    if (!adminRole) {
      console.log('Creating admin role...');
      adminRole = roleRepository.create({
        name: 'admin',
        description: 'Administrator role with full system access',
        status: true,
      });
      await roleRepository.save(adminRole);
      console.log('Admin role created successfully!');
    }

    // Create comprehensive permissions for admin role
    const adminPermissions = [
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

      // AI Module
      { name: 'ai.generate', module: 'AI', function: 'AI', action: 'Generate' },
      { name: 'ai.view', module: 'AI', function: 'AI', action: 'View' },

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

    // Create permissions if they don't exist
    const createdPermissions: Permission[] = [];
    for (const permData of adminPermissions) {
      let permission = await permissionRepository.findOne({
        where: { name: permData.name },
      });

      if (!permission) {
        permission = permissionRepository.create(permData);
        await permissionRepository.save(permission);
        console.log(`Permission created: ${permData.name}`);
      }
      createdPermissions.push(permission);
    }

    // Assign permissions to admin role
    adminRole.permissions = createdPermissions;
    await roleRepository.save(adminRole);
    console.log('Permissions assigned to admin role successfully!');

    // Create admin user with admin role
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
    console.log('Admin user created successfully with admin role!');
  } catch (err) {
    console.error('Error during seed operation:', err);
  } finally {
    // Close the connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('Data Source connection closed');
    }
  }
}

seedAdmin().catch((error) => {
  console.error('Seed error:', error);
  process.exit(1);
});
