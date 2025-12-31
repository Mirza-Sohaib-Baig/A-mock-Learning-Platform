/**
 * Flag Type Seeding Script
 * 
 * This script seeds the flag_type table with all available flag types.
 * Run with: npm run seed:flag-types
 */

import * as dotenv from 'dotenv';
dotenv.config();

import { DataSource } from 'typeorm';
import { FlagType } from '../modules/case-management/entities/flag-type.entity';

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

const flagTypes = [
  {
    name: 'content_issue',
    label: 'Content',
    description: 'Difficulty understanding or accessing course content and materials',
    isActive: true,
  },
  {
    name: 'assessment_issue',
    label: 'Assessment',
    description: 'Problems with assessments, quizzes, exams, or grading',
    isActive: true,
  },
  {
    name: 'assignment_issue',
    label: 'Assignment',
    description: 'Issues with submitting, completing, or understanding assignments',
    isActive: true,
  },
  {
    name: 'technical_issue',
    label: 'Technical',
    description: 'Platform, system, or technical problems affecting learning',
    isActive: true,
  },
  {
    name: 'workload_issue',
    label: 'Workload',
    description: 'Concerns about course pacing, workload, deadlines, or time management',
    isActive: true,
  },
  {
    name: 'attendance_issue',
    label: 'Attendance',
    description: 'Issues related to class attendance, participation, or engagement',
    isActive: true,
  },
  {
    name: 'feedback_request',
    label: 'Feedback',
    description: 'Request for feedback, clarification, guidance, or support',
    isActive: true,
  },
  {
    name: 'wellbeing_issue',
    label: 'Wellbeing',
    description: 'Personal, health, or wellbeing-related concerns requiring support',
    isActive: true,
  },
];

async function seedFlagTypes() {
  try {
    console.log('🚀 Starting flag type seeding...');

    await AppDataSource.initialize();
    console.log('✅ Database connection established');

    const flagTypeRepository = AppDataSource.getRepository(FlagType);

    console.log(`📋 Seeding ${flagTypes.length} flag types...\n`);

    let createdCount = 0;
    let updatedCount = 0;

    for (const flagTypeData of flagTypes) {
      let flagType = await flagTypeRepository.findOne({
        where: { name: flagTypeData.name },
      });

      if (!flagType) {
        flagType = flagTypeRepository.create(flagTypeData);
        await flagTypeRepository.save(flagType);
        console.log(`  ✅ Created: ${flagTypeData.label}`);
        createdCount++;
      } else {
        // Update existing flag type
        flagType.label = flagTypeData.label;
        flagType.description = flagTypeData.description;
        flagType.isActive = flagTypeData.isActive;
        await flagTypeRepository.save(flagType);
        console.log(`  🔄 Updated: ${flagTypeData.label}`);
        updatedCount++;
      }
    }

    console.log('\n📊 Summary:');
    console.log(`  ✅ Created: ${createdCount} flag types`);
    console.log(`  🔄 Updated: ${updatedCount} flag types`);
    console.log(`  📋 Total: ${flagTypes.length} flag types\n`);

    console.log('🎉 Flag type seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error seeding flag types:', error);
    throw error;
  } finally {
    await AppDataSource.destroy();
    console.log('🔌 Database connection closed');
  }
}

// Run the script
seedFlagTypes()
  .then(() => {
    console.log('✅ Script completed successfully');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Script failed:', error);
    process.exit(1);
  });

