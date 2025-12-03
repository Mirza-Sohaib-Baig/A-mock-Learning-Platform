import * as dotenv from 'dotenv';
dotenv.config();

import AppDataSource from '../../data-source';
import { Role } from '../modules/roles/entities/role.entity';

/**
 * Comprehensive role seeder script
 * Creates all roles that are hardcoded in the API endpoints
 * Based on the Role enum: user, admin, superadmin, editor, instructor, viewer, learner, student
 */
async function seedRoles() {
  try {
    console.log('🚀 Starting role seeding...');

    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Database connection established');

    const roleRepository = AppDataSource.getRepository(Role);

    // Define all roles based on Role enum and API usage
    const rolesToCreate = [
      {
        name: 'superadmin',
        description:
          'Super Administrator with unrestricted access to all data across all organizations. Bypasses all filters and has full system access.',
        status: true,
      },
      {
        name: 'admin',
        description:
          'Administrator role with full system access within their organization. Can manage users, roles, permissions, courses, exams, and resources.',
        status: true,
      },
      {
        name: 'editor',
        description:
          'Editor role with content management permissions. Can create, edit, and delete courses, resources, questions, and exams.',
        status: true,
      },
      {
        name: 'instructor',
        description:
          'Instructor role for teaching and course management. Can create and manage courses, exams, and resources. Can view and grade student work.',
        status: true,
      },
      {
        name: 'viewer',
        description:
          'Viewer role with read-only access. Can view courses, resources, exams, and reports but cannot modify any content.',
        status: true,
      },
      {
        name: 'learner',
        description:
          'Learner role with basic access to courses and resources. Can enroll in courses, take exams, and view learning materials.',
        status: true,
      },
      {
        name: 'student',
        description:
          'Student role (alias for learner). Can enroll in courses, take exams, and view learning materials. Same permissions as learner.',
        status: true,
      },
      {
        name: 'user',
        description:
          'Basic user role with minimal permissions. Can access basic features and take assessments.',
        status: true,
      },
    ];

    console.log(`📋 Creating ${rolesToCreate.length} roles...\n`);

    const createdRoles: Role[] = [];
    const existingRoles: Role[] = [];

    for (const roleData of rolesToCreate) {
      // Check if role already exists
      let role = await roleRepository.findOne({
        where: { name: roleData.name },
      });

      if (!role) {
        console.log(`📝 Creating role: ${roleData.name}...`);
        role = roleRepository.create({
          name: roleData.name,
          description: roleData.description,
          status: roleData.status,
          permissions: [], // Permissions are optional - can be assigned later
        });
        await roleRepository.save(role);
        console.log(`✅ Role created: ${roleData.name}`);
        createdRoles.push(role);
      } else {
        console.log(`ℹ️  Role already exists: ${roleData.name}`);
        // Update description if it's different (optional - uncomment if you want to update)
        // if (role.description !== roleData.description) {
        //   role.description = roleData.description;
        //   role.status = roleData.status;
        //   await roleRepository.save(role);
        //   console.log(`🔄 Updated role: ${roleData.name}`);
        // }
        existingRoles.push(role);
      }
    }

    console.log('\n📊 Summary:');
    console.log(`  ✅ Created: ${createdRoles.length} roles`);
    console.log(`  ℹ️  Existing: ${existingRoles.length} roles`);
    console.log(`  📋 Total: ${rolesToCreate.length} roles\n`);

    // List all created roles
    if (createdRoles.length > 0) {
      console.log('📝 Newly created roles:');
      createdRoles.forEach((role) => {
        console.log(`  - ${role.name}: ${role.description}`);
      });
      console.log('');
    }

    // List all existing roles
    if (existingRoles.length > 0) {
      console.log('ℹ️  Existing roles (not modified):');
      existingRoles.forEach((role) => {
        console.log(`  - ${role.name}`);
      });
      console.log('');
    }

    console.log('🎉 Role seeding completed successfully!');
    console.log('\n💡 Note: Permissions are not assigned in this script.');
    console.log(
      '   Use the permissions system to assign specific permissions to each role.',
    );
  } catch (error) {
    console.error('❌ Error seeding roles:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
    console.log('🔌 Database connection closed');
  }
}

// Run the script
seedRoles()
  .then(() => {
    console.log('✅ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });
