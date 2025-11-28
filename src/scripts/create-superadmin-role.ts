import { DataSource, In } from 'typeorm';
import AppDataSource from '../../data-source';
import { Role } from '../modules/roles/entities/role.entity';
import { User } from '../modules/users/entities/user.entity';

async function createSuperadminRole() {
  try {
    console.log('🚀 Starting superadmin role creation...');

    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Database connection established');

    const roleRepository = AppDataSource.getRepository(Role);
    const userRepository = AppDataSource.getRepository(User);

    // Create superadmin role if it doesn't exist
    let superadminRole = await roleRepository.findOne({
      where: { name: 'superadmin' },
    });

    if (!superadminRole) {
      console.log('📝 Creating superadmin role...');
      superadminRole = roleRepository.create({
        name: 'superadmin',
        description: 'Super Administrator with full system access',
        status: true,
      });
      await roleRepository.save(superadminRole);
      console.log('✅ Superadmin role created');
    } else {
      console.log('ℹ️  Superadmin role already exists');
    }

    // Check if superadmin user exists
    const superadminEmail = 'superadmin@nebula.com';
    let superadminUser = await userRepository.findOne({
      where: { email: superadminEmail },
      relations: ['roles'],
    });

    const DEFAULT_PASSWORD = 'SuperAdmin123!';

    if (!superadminUser) {
      console.log('👤 Creating superadmin user...');
      superadminUser = userRepository.create({
        email: superadminEmail,
        username: 'superadmin',
        firstName: 'Super',
        lastName: 'Admin',
        password: DEFAULT_PASSWORD,
        status: 1,
      });
      await userRepository.save(superadminUser);
      console.log('✅ Superadmin user created');
    } else {
      console.log(
        'ℹ️  Superadmin user already exists. Resetting credentials...',
      );
      superadminUser.password = DEFAULT_PASSWORD;
      if (!superadminUser.username) {
        superadminUser.username = 'superadmin';
      }
      if (!superadminUser.firstName) {
        superadminUser.firstName = 'Super';
      }
      if (!superadminUser.lastName) {
        superadminUser.lastName = 'Admin';
      }
      superadminUser.status = 1;
      await userRepository.save(superadminUser);
      console.log('✅ Superadmin password reset to default');
    }

    // Assign superadmin role to user if not already assigned
    const hasSuperadminRole = superadminUser.roles?.some(
      (role) => role.name === 'superadmin',
    );

    if (!hasSuperadminRole) {
      console.log('🔗 Assigning superadmin role to user...');
      // Load user with roles
      const userWithRoles = await userRepository.findOne({
        where: { userId: superadminUser.userId },
        relations: ['roles'],
      });

      if (userWithRoles) {
        userWithRoles.roles = [...(userWithRoles.roles || []), superadminRole];
        await userRepository.save(userWithRoles);
        console.log('✅ Superadmin role assigned to user');
      }
    } else {
      console.log('ℹ️  User already has superadmin role');
    }

    console.log('🎉 Superadmin setup completed successfully!');
    console.log('📧 Email: superadmin@nebula.com');
    console.log('🔑 Password: SuperAdmin123!');
    console.log('👤 Username: superadmin');
  } catch (error) {
    console.error('❌ Error creating superadmin role:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
    console.log('🔌 Database connection closed');
  }
}

// Run the script
createSuperadminRole()
  .then(() => {
    console.log('✅ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });
