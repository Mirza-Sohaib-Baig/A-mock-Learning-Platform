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
import { UserOrganization } from '../modules/organizations/entities/user-organization.entity';
import { Organization } from '../modules/organizations/entities/organization.entity';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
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
    UserOrganization,
    Organization
  ],
  synchronize: false,
  logging: true,
});

async function createSuperadmin() {
  try {
    console.log('🚀 Starting superadmin creation...');
    
    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    // Get repositories
    const userRepository = AppDataSource.getRepository(User);
    const roleRepository = AppDataSource.getRepository(Role);
    const permissionRepository = AppDataSource.getRepository(Permission);

    // Step 1: Create superadmin role
    console.log('👑 Creating superadmin role...');
    
    let superadminRole = await roleRepository.findOne({
      where: { name: 'superadmin' },
      relations: ['permissions'],
    });

    if (!superadminRole) {
      superadminRole = roleRepository.create({
        name: 'superadmin',
        description: 'Super Administrator with unrestricted access to all data',
        status: true,
      });
      
      // Superadmin doesn't need specific permissions - they have unrestricted access
      superadminRole.permissions = [];
      
      await roleRepository.save(superadminRole);
      console.log('✅ Superadmin role created successfully!');
    } else {
      console.log('ℹ️  Superadmin role already exists');
    }

    // Step 2: Find or create the user sohaib1@example.com
    console.log('👤 Finding/creating user sohaib1@example.com...');
    
    let user = await userRepository.findOne({
      where: { email: 'sohaib1@example.com' },
      relations: ['roles'],
    });

    if (!user) {
      // Create the user if it doesn't exist
      user = userRepository.create({
        firstName: 'Sohaib',
        lastName: 'Admin',
        email: 'sohaib1@example.com',
        username: 'sohaib1',
        password: 'password123', // Will be hashed by entity lifecycle hook
        status: 1,
        roles: [superadminRole],
      });
      
      await userRepository.save(user);
      console.log('✅ User sohaib1@example.com created successfully!');
    } else {
      // Update existing user to have superadmin role
      console.log('ℹ️  User already exists, updating roles...');
      
      // Check if user already has superadmin role
      const hasSuperadminRole = user.roles?.some(role => role.name === 'superadmin');
      
      if (!hasSuperadminRole) {
        // Add superadmin role to existing roles
        const existingRoles = user.roles || [];
        user.roles = [...existingRoles, superadminRole];
        await userRepository.save(user);
        console.log('✅ Superadmin role assigned to existing user!');
      } else {
        console.log('ℹ️  User already has superadmin role');
      }
    }

    // Step 3: Verify the setup
    console.log('🔍 Verifying superadmin setup...');
    
    const verifyUser = await userRepository.findOne({
      where: { email: 'sohaib1@example.com' },
      relations: ['roles'],
    });

    if (verifyUser) {
      console.log('✅ Verification successful!');
      console.log('📝 User Details:');
      console.log(`   - Name: ${verifyUser.firstName} ${verifyUser.lastName}`);
      console.log(`   - Email: ${verifyUser.email}`);
      console.log(`   - Username: ${verifyUser.username}`);
      console.log(`   - User ID: ${verifyUser.userId}`);
      console.log(`   - Roles: ${verifyUser.roles?.map(r => r.name).join(', ')}`);
      console.log(`   - Status: ${verifyUser.status === 1 ? 'Active' : 'Inactive'}`);
    }

    console.log('🎉 Superadmin setup completed successfully!');
    console.log('\n📋 Summary:');
    console.log('- Superadmin role created with unrestricted access');
    console.log('- User sohaib1@example.com assigned superadmin role');
    console.log('- Password: password123 (if user was created)');
    console.log('- Superadmin can see all data regardless of userId filters');

  } catch (error) {
    console.error('❌ Error creating superadmin:', error);
    throw error;
  } finally {
    // Close the connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('🔌 Data Source connection closed');
    }
  }
}

// Run the script
createSuperadmin().catch((error) => {
  console.error('💥 Script error:', error);
  process.exit(1);
});
