import * as dotenv from 'dotenv';
dotenv.config();

import AppDataSource from '../../data-source';
import { Organization } from '../modules/organizations/entities/organization.entity';
import { User } from '../modules/users/entities/user.entity';
import { UserOrganization } from '../modules/organizations/entities/user-organization.entity';
import { Course } from '../modules/courses/entities/course.entity';
import { Category, CategoryType } from '../modules/categories/entities/category.entity';
import { Resource, ResourceFormat } from '../modules/resources/entities/resource.entity';
import { Exam, ExamCategory, ExamSubtype, ExamStatus } from '../modules/exams/entities/exam.entity';
import { RQResilienceAssessment } from '../modules/rq-resilience/entities/rq-resilience-assessment.entity';
import { RQAssessmentStatus } from '../modules/rq-resilience/enums/assessment-status.enum';
import { v4 as uuidv4 } from 'uuid';
import * as bcrypt from 'bcrypt';

// Mock data arrays
const organizationNames = [
  'Acme Corporation',
  'TechStart Inc',
  'Global Education Group',
  'Innovation Labs',
  'Digital Solutions Ltd',
];

const firstNames = ['John', 'Jane', 'Michael', 'Sarah', 'David', 'Emily', 'Robert', 'Lisa'];
const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis'];
const courseTitles = [
  'Introduction to Web Development',
  'Advanced JavaScript',
  'Python for Data Science',
  'Machine Learning Fundamentals',
  'Full Stack Development',
  'Cloud Computing Basics',
  'DevOps Essentials',
  'Mobile App Development',
];

const resourceTitles = [
  'Getting Started Guide',
  'Best Practices Document',
  'API Reference Manual',
  'Troubleshooting Guide',
  'Quick Start Tutorial',
  'Advanced Techniques',
  'Code Examples Library',
  'Design Patterns Guide',
];

const examTitles = [
  'Midterm Assessment',
  'Final Exam',
  'Quiz 1: Basics',
  'Quiz 2: Advanced Concepts',
  'Practice Assignment',
  'Comprehensive Test',
];

async function seedMockData() {
  try {
    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    // Get repositories
    const orgRepository = AppDataSource.getRepository(Organization);
    const userRepository = AppDataSource.getRepository(User);
    const userOrgRepository = AppDataSource.getRepository(UserOrganization);
    const courseRepository = AppDataSource.getRepository(Course);
    const categoryRepository = AppDataSource.getRepository(Category);
    const resourceRepository = AppDataSource.getRepository(Resource);
    const examRepository = AppDataSource.getRepository(Exam);
    const assessmentRepository = AppDataSource.getRepository(RQResilienceAssessment);

    console.log('🚀 Starting mock data seeding...\n');

    // Step 1: Create Organizations
    console.log('📋 Step 1: Creating Organizations...');
    const organizations: Organization[] = [];
    for (let i = 0; i < organizationNames.length; i++) {
      const existingOrg = await orgRepository.findOne({
        where: { name: organizationNames[i] },
      });

      if (existingOrg) {
        console.log(`  ⏭️  Organization "${organizationNames[i]}" already exists`);
        organizations.push(existingOrg);
        continue;
      }

      const org = orgRepository.create({
        name: organizationNames[i],
        email: `contact@${organizationNames[i].toLowerCase().replace(/\s+/g, '')}.com`,
        address: `${100 + i} Main Street, City ${i + 1}`,
        phoneNumber: `+1-555-${1000 + i}`,
        website: `https://${organizationNames[i].toLowerCase().replace(/\s+/g, '')}.com`,
        description: `Mock organization ${i + 1} for testing purposes`,
        status: 'active',
      });

      const savedOrg = await orgRepository.save(org);
      organizations.push(savedOrg);
      console.log(`  ✅ Created organization: ${savedOrg.name} (${savedOrg.organizationId})`);
    }
    console.log(`✅ Created ${organizations.length} organizations\n`);

    // Step 2: Create Users (including super admin)
    console.log('👥 Step 2: Creating Users...');
    const users: User[] = [];

    // Create super admin
    const superAdminEmail = 'superadmin@test.com';
    let superAdmin = await userRepository.findOne({
      where: [{ email: superAdminEmail }, { username: 'superadmin' }],
    });

    if (!superAdmin) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      superAdmin = userRepository.create({
        firstName: 'Super',
        lastName: 'Admin',
        email: superAdminEmail,
        username: 'superadmin',
        password: hashedPassword,
        status: 1,
      });
      superAdmin = await userRepository.save(superAdmin);
      console.log(`  ✅ Created super admin: ${superAdmin.email}`);
    } else {
      console.log(`  ⏭️  Super admin already exists: ${superAdmin.email}`);
    }
    users.push(superAdmin);

    // Create regular users
    for (let i = 0; i < 10; i++) {
      const firstName = firstNames[i % firstNames.length];
      const lastName = lastNames[i % lastNames.length];
      const email = `user${i + 1}@test.com`;
      const username = `user${i + 1}`;

      const existingUser = await userRepository.findOne({
        where: [{ email }, { username }],
      });

      if (existingUser) {
        console.log(`  ⏭️  User "${email}" already exists`);
        users.push(existingUser);
        continue;
      }

      const hashedPassword = await bcrypt.hash('password123', 10);
      const user = userRepository.create({
        firstName,
        lastName,
        email,
        username,
        password: hashedPassword,
        status: 1,
      });

      const savedUser = await userRepository.save(user);
      users.push(savedUser);
      console.log(`  ✅ Created user: ${savedUser.email}`);
    }
    console.log(`✅ Created ${users.length} users\n`);

    // Step 3: Create User-Organization relationships
    console.log('🔗 Step 3: Creating User-Organization relationships...');
    let userOrgCount = 0;
    for (let i = 1; i < users.length; i++) {
      // Assign each user to an organization (round-robin)
      const orgIndex = (i - 1) % organizations.length;
      const org = organizations[orgIndex];
      const user = users[i];

      const existingUserOrg = await userOrgRepository.findOne({
        where: {
          userId: user.userId,
          organizationId: org.organizationId,
        },
      });

      if (existingUserOrg) {
        continue;
      }

      const userOrg = userOrgRepository.create({
        userId: user.userId,
        organizationId: org.organizationId,
        isAdmin: i % 3 === 0, // Every 3rd user is an org admin
        role: i % 3 === 0 ? 'admin' : 'learner',
        status: 'active',
      });

      await userOrgRepository.save(userOrg);
      userOrgCount++;
      console.log(`  ✅ Assigned ${user.firstName} ${user.lastName} to ${org.name}`);
    }
    console.log(`✅ Created ${userOrgCount} user-organization relationships\n`);

    // Step 4: Create Categories
    console.log('📁 Step 4: Creating Categories...');
    const categories: Category[] = [];
    const categoryNames = ['General', 'Tutorials', 'Documentation', 'Examples', 'Guides'];

    for (let i = 0; i < categoryNames.length; i++) {
      const existingCategory = await categoryRepository.findOne({
        where: {
          name: categoryNames[i],
          type: CategoryType.RESOURCE,
        },
      });

      if (existingCategory) {
        categories.push(existingCategory);
        continue;
      }

      const category = categoryRepository.create({
        name: categoryNames[i],
        description: `Category for ${categoryNames[i]} resources`,
        type: CategoryType.RESOURCE,
        color: `#${Math.floor(Math.random() * 16777215).toString(16)}`,
        icon: 'folder',
        sortOrder: i,
        isActive: true,
      });

      const savedCategory = await categoryRepository.save(category);
      categories.push(savedCategory);
      console.log(`  ✅ Created category: ${savedCategory.name}`);
    }
    console.log(`✅ Created ${categories.length} categories\n`);

    // Step 5: Create Courses
    console.log('📚 Step 5: Creating Courses...');
    const courses: Course[] = [];
    for (let i = 0; i < courseTitles.length; i++) {
      const orgIndex = i % organizations.length;
      const org = organizations[orgIndex];
      const instructor = users[1 + (i % (users.length - 1))]; // Skip super admin

      const existingCourse = await courseRepository.findOne({
        where: { title: courseTitles[i] },
      });

      if (existingCourse) {
        courses.push(existingCourse);
        continue;
      }

      const course = courseRepository.create({
        title: courseTitles[i],
        description: `Mock course description for ${courseTitles[i]}`,
        organizationId: org.organizationId,
        createdBy: instructor.userId,
        duration: 60 + i * 10,
        level: ['beginner', 'intermediate', 'advanced'][i % 3],
        language: 'English',
        deliveryMode: 'online',
        isInstructorLed: i % 2 === 0,
      });

      // Set instructor relation (TypeORM will handle the foreign key)
      course.instructor = instructor;

      const savedCourse = await courseRepository.save(course);
      courses.push(savedCourse);
      console.log(`  ✅ Created course: ${savedCourse.title} (Org: ${org.name})`);
    }
    console.log(`✅ Created ${courses.length} courses\n`);

    // Step 6: Create Resources (with organizationId)
    console.log('📄 Step 6: Creating Resources (with organizationId)...');
    let resourceCount = 0;
    for (let i = 0; i < resourceTitles.length * 2; i++) {
      const orgIndex = i % organizations.length;
      const org = organizations[orgIndex];
      const category = categories[i % categories.length];
      const uploader = users[1 + (i % (users.length - 1))];
      const course = i % 2 === 0 ? courses[i % courses.length] : null; // Some linked, some not

      const resource = resourceRepository.create({
        title: `${resourceTitles[i % resourceTitles.length]} ${Math.floor(i / resourceTitles.length) + 1}`,
        categoryId: category.categoryId,
        format: Object.values(ResourceFormat)[i % Object.values(ResourceFormat).length] as ResourceFormat,
        courseId: course ? course.courseId : null,
        uploadedById: uploader.userId,
        organizationId: org.organizationId, // NEW: Set organizationId
        content: `Mock content for ${resourceTitles[i % resourceTitles.length]}`,
        isActive: true,
        downloadCount: Math.floor(Math.random() * 100),
        viewCount: Math.floor(Math.random() * 500),
      });

      await resourceRepository.save(resource);
      resourceCount++;
      console.log(`  ✅ Created resource: ${resource.title} (Org: ${org.name}, Course: ${course ? course.title : 'None'})`);
    }
    console.log(`✅ Created ${resourceCount} resources\n`);

    // Step 7: Create Exams (with organizationId)
    console.log('📝 Step 7: Creating Exams (with organizationId)...');
    let examCount = 0;
    for (let i = 0; i < examTitles.length * 2; i++) {
      const course = courses[i % courses.length];
      const org = organizations.find((o) => o.organizationId === course.organizationId);
      const creator = users[1 + (i % (users.length - 1))];

      const examCategory = i % 2 === 0 ? ExamCategory.PROCTORED : ExamCategory.PRACTICUM;
      const examSubtype = examCategory === ExamCategory.PROCTORED 
        ? ExamSubtype.QUIZ 
        : ExamSubtype.FINAL;

      const examData: any = {
        title: `${examTitles[i % examTitles.length]} ${Math.floor(i / examTitles.length) + 1}`,
        description: `Mock exam description for ${examTitles[i % examTitles.length]}`,
        courseId: course.courseId,
        organizationId: org?.organizationId || null, // NEW: Set organizationId from course
        createdBy: creator.userId,
        instructorId: creator.userId,
        examCategory,
        examSubtype,
        duration: 60 + (i % 3) * 30,
        maxAttempts: i % 2 === 0 ? 1 : 3,
        passingScore: 70.0,
        examDate: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000), // Future dates
        instructions: 'Please read all questions carefully before answering.',
        status: i % 3 === 0 ? ExamStatus.PUBLISHED : ExamStatus.DRAFT,
        isActive: true,
      };

      // Only set examScore for practicum exams
      if (examCategory === ExamCategory.PRACTICUM) {
        examData.examScore = 100;
      }

      const exam = examRepository.create(examData);

      const savedExam = await examRepository.save(exam);
      // Handle case where save returns an array (shouldn't happen with single entity)
      const examEntity = Array.isArray(savedExam) ? savedExam[0] : savedExam;
      examCount++;
      console.log(`  ✅ Created exam: ${examEntity.title} (Org: ${org?.name || 'None'}, Category: ${examCategory})`);
    }
    console.log(`✅ Created ${examCount} exams\n`);

    // Step 8: Create RQ Resilience Assessments (with organizationId)
    console.log('🧠 Step 8: Creating RQ Resilience Assessments (with organizationId)...');
    let assessmentCount = 0;
    for (let i = 0; i < 5; i++) {
      const orgIndex = i % organizations.length;
      const org = organizations[orgIndex];
      const creator = users[1 + (i % (users.length - 1))];
      const course = i % 2 === 0 ? courses[i % courses.length] : null;

      const assessmentData: any = {
        title: `RQ Resilience Assessment ${i + 1}`,
        description: `Mock RQ resilience assessment ${i + 1} for testing`,
        instructions: 'Please answer all questions honestly and thoughtfully.',
        overview: 'This assessment measures your resilience across 8 key domains.',
        organizationId: org.organizationId, // NEW: Set organizationId
        createdBy: creator.userId,
        status: i % 2 === 0 ? RQAssessmentStatus.PUBLISHED : RQAssessmentStatus.DRAFT,
        isActive: true,
      };

      // Set courseId if course exists
      if (course) {
        assessmentData.courseId = course.courseId;
      }

      // Set publishedAt if published
      if (i % 2 === 0) {
        assessmentData.publishedAt = new Date();
      }

      const assessment = assessmentRepository.create(assessmentData);

      const savedAssessment = await assessmentRepository.save(assessment);
      // Handle case where save returns an array (shouldn't happen with single entity)
      const assessmentEntity = Array.isArray(savedAssessment) ? savedAssessment[0] : savedAssessment;
      assessmentCount++;
      console.log(`  ✅ Created assessment: ${assessmentEntity.title} (Org: ${org.name})`);
    }
    console.log(`✅ Created ${assessmentCount} RQ resilience assessments\n`);

    // Summary
    console.log('📊 Seeding Summary:');
    console.log(`   - Organizations: ${organizations.length}`);
    console.log(`   - Users: ${users.length} (1 super admin, ${users.length - 1} regular)`);
    console.log(`   - User-Organization relationships: ${userOrgCount}`);
    console.log(`   - Categories: ${categories.length}`);
    console.log(`   - Courses: ${courses.length}`);
    console.log(`   - Resources: ${resourceCount} (all with organizationId)`);
    console.log(`   - Exams: ${examCount} (all with organizationId)`);
    console.log(`   - RQ Assessments: ${assessmentCount} (all with organizationId)`);
    console.log('\n✅ Mock data seeding completed successfully!');

    await AppDataSource.destroy();
    console.log('✅ Data Source has been closed!');
  } catch (error) {
    console.error('❌ Error seeding mock data:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

// Run the seed function
seedMockData();

