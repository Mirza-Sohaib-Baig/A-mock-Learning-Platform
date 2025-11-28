import * as dotenv from 'dotenv';
dotenv.config();

import AppDataSource from '../../data-source';
import { RQResilienceAssessment } from '../modules/rq-resilience/entities/rq-resilience-assessment.entity';
import { Course } from '../modules/courses/entities/course.entity';

async function linkAssessmentToCourse() {
  try {
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    const assessmentRepository = AppDataSource.getRepository(
      RQResilienceAssessment,
    );
    const courseRepository = AppDataSource.getRepository(Course);

    // Find the assessment
    const assessmentId = '23805a2a-2ec2-46ea-9a11-5ce2b6057c2f';
    const assessment = await assessmentRepository.findOne({
      where: { assessmentId },
    });

    if (!assessment) {
      console.error(`❌ Assessment ${assessmentId} not found`);
      await AppDataSource.destroy();
      return;
    }

    console.log(`📋 Found assessment: ${assessment.title}`);

    // Find the course "Mastering JavaScript" or any course with "javascript" in the name
    let course = await courseRepository.findOne({
      where: { title: 'Mastering JavaScript' },
    });

    // If not found, try case-insensitive search for "javascript"
    if (!course) {
      const courses = await courseRepository
        .createQueryBuilder('course')
        .where('LOWER(course.title) LIKE LOWER(:search)', {
          search: '%javascript%',
        })
        .getMany();

      if (courses.length > 0) {
        console.log(
          `📚 Found ${courses.length} course(s) with "javascript" in the name:`,
        );
        courses.forEach((c, index) => {
          console.log(`  ${index + 1}. ${c.title} (${c.courseId})`);
        });

        // Prefer "mastering javascript" if it exists, otherwise use the first match
        const masteringCourse = courses.find(
          (c) => c.title && c.title.toLowerCase().includes('mastering'),
        );
        course = masteringCourse || courses[0];
        console.log(`✅ Using: ${course.title}`);
      }
    }

    if (!course) {
      console.error("❌ Course with 'javascript' in the name not found");
      console.log('Available courses:');
      const allCourses = await courseRepository.find({
        select: ['courseId', 'title'],
        take: 20,
      });
      allCourses.forEach((c) => {
        console.log(`  - ${c.title} (${c.courseId})`);
      });
      await AppDataSource.destroy();
      return;
    }

    console.log(`📚 Found course: ${course.title} (${course.courseId})`);

    // Update the assessment to link it to the course
    assessment.courseId = course.courseId;
    await assessmentRepository.save(assessment);

    console.log(`✅ Successfully linked assessment to course!`);
    console.log(`   Assessment: ${assessment.title}`);
    console.log(`   Course: ${course.title}`);

    await AppDataSource.destroy();
    console.log('✅ Data Source has been closed!');
  } catch (error) {
    console.error('❌ Error linking assessment to course:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

linkAssessmentToCourse();
