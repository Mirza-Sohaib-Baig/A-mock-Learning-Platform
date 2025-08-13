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

import { UserRepository } from "../modules/users/repositories/user.repository";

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
    ProfileQuestionAnswer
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
    console.log("Data Source has been initialized!");

    // Get the custom repository
    const userRepository = AppDataSource.getRepository(User).extend(
      UserRepository.prototype
    );

    const adminEmail = "superadmin@nebula.com";
    const existingAdmin = await userRepository.findOne({
      where: { email: adminEmail },
    });

    if (existingAdmin) {
      console.log("Admin user already exists");
      await AppDataSource.destroy();
      return;
    }

    // Create admin with correct snake_case properties
    const newAdmin = userRepository.create({
      firstName: 'Super',
      lastName: 'Admin',
      email: 'superadmin@nebula.com',
      username: 'superadmin',
      password: "test12345", // Plain text password - will be hashed by @BeforeInsert()
      subscriptionIds: ['123e4567-e89b-12d3-a456-426614174100'],
    });

    await userRepository.save(newAdmin);
    console.log("Admin user created successfully!");
  } catch (err) {
    console.error("Error during seed operation:", err);
  } finally {
    // Close the connection
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log("Data Source connection closed");
    }
  }
}

seedAdmin().catch((error) => {
  console.error("Seed error:", error);
  process.exit(1);
});