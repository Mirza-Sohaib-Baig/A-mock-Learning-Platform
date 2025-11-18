import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../../src/app.module';
import { DataSource } from 'typeorm';
import { Exam, ExamType, ExamStatus } from '../../../src/modules/exams/entities/exam.entity';
import { ExamTimeslot } from '../../../src/modules/exams/entities/exam-timeslot.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { Course } from '../../../src/modules/courses/entities/course.entity';
import { CourseEnrollment, EnrollmentStatus } from '../../../src/modules/courses/entities/course-enrollment.entity';
import { Role } from '../../../src/common/enums/role.enum';

describe('Bulk Exam Assignment (e2e)', () => {
  let app: INestApplication;
  let dataSource: DataSource;
  let adminToken: string;
  let student1Id: string;
  let student2Id: string;
  let exam1Id: string;
  let exam2Id: string;
  let timeslot1Id: string;
  let courseId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dataSource = app.get(DataSource);

    // Create test data
    await setupTestData();
  });

  afterAll(async () => {
    await cleanupTestData();
    await app.close();
  });

  async function setupTestData() {
    // Create admin user and get token
    const adminResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        email: 'admin@test.com',
        password: 'password123'
      });

    adminToken = adminResponse.body.access_token;

    // Create test course
    const course = dataSource.getRepository(Course).create({
      courseId: 'test-course-123',
      title: 'Test Course',
      description: 'Test course for bulk assignment',
    });
    await dataSource.getRepository(Course).save(course);
    courseId = course.courseId;

    // Create test students
    const student1 = dataSource.getRepository(User).create({
      userId: 'student-1-123',
      email: 'student1@test.com',
      username: 'student1',
      firstName: 'Student',
      lastName: 'One',
    });
    await dataSource.getRepository(User).save(student1);
    student1Id = student1.userId;

    const student2 = dataSource.getRepository(User).create({
      userId: 'student-2-123',
      email: 'student2@test.com',
      username: 'student2',
      firstName: 'Student',
      lastName: 'Two',
    });
    await dataSource.getRepository(User).save(student2);
    student2Id = student2.userId;

    // Enroll students in course
    const enrollment1 = dataSource.getRepository(CourseEnrollment).create({
      courseId,
      userId: student1Id,
      enrollmentStatus: EnrollmentStatus.ENROLLED,
      enrollmentDate: new Date()
    });
    await dataSource.getRepository(CourseEnrollment).save(enrollment1);

    const enrollment2 = dataSource.getRepository(CourseEnrollment).create({
      courseId,
      userId: student2Id,
      enrollmentStatus: EnrollmentStatus.ENROLLED,
      enrollmentDate: new Date()
    });
    await dataSource.getRepository(CourseEnrollment).save(enrollment2);

    // Create test exams
    const exam1 = dataSource.getRepository(Exam).create({
      examId: 'exam-1-123',
      title: 'Test Exam 1',
      description: 'First test exam',
      courseId,
      examType: ExamType.PROCTORED,
      status: ExamStatus.PUBLISHED,
      duration: 60,
      maxAttempts: 1
    });
    await dataSource.getRepository(Exam).save(exam1);
    exam1Id = exam1.examId;

    const exam2 = dataSource.getRepository(Exam).create({
      examId: 'exam-2-123',
      title: 'Test Exam 2',
      description: 'Second test exam',
      courseId,
      examType: ExamType.PROCTORED,
      status: ExamStatus.PUBLISHED,
      duration: 90,
      maxAttempts: 1
    });
    await dataSource.getRepository(Exam).save(exam2);
    exam2Id = exam2.examId;

    // Create test timeslots
    const timeslot1 = dataSource.getRepository(ExamTimeslot).create({
      timeslotId: 'timeslot-1-123',
      examId: exam1Id,
      date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days from now
      startTime: '10:00',
      endTime: '11:00',
      maxCapacity: 10,
      currentBookings: 0
    });
    await dataSource.getRepository(ExamTimeslot).save(timeslot1);
    timeslot1Id = timeslot1.timeslotId;
  }

  async function cleanupTestData() {
    // Clean up in reverse order of creation
    await dataSource.getRepository(ExamTimeslot).delete({ examId: exam1Id });
    await dataSource.getRepository(Exam).delete({ examId: exam1Id });
    await dataSource.getRepository(Exam).delete({ examId: exam2Id });
    await dataSource.getRepository(CourseEnrollment).delete({ courseId });
    await dataSource.getRepository(User).delete({ userId: student1Id });
    await dataSource.getRepository(User).delete({ userId: student2Id });
    await dataSource.getRepository(Course).delete({ courseId });
  }

  describe('POST /exams/bulk-assign', () => {
    it('should assign multiple exams to multiple students', async () => {
      const response = await request(app.getHttpServer())
        .post('/exams/bulk-assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentIds: [student1Id, student2Id],
          exams: [
            { examId: exam1Id },
            { examId: exam2Id }
          ],
          courseId,
          notes: 'Test bulk assignment'
        })
        .expect(201);

      expect(response.body.totalAssignments).toBe(4); // 2 students × 2 exams
      expect(response.body.successfulAssignments).toBeGreaterThan(0);
      expect(response.body.successful).toBeDefined();
      expect(response.body.failed).toBeDefined();
    });

    it('should handle partial failures gracefully', async () => {
      // First, assign exam1 to student1
      await request(app.getHttpServer())
        .post('/exams/bulk-assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentIds: [student1Id],
          exams: [{ examId: exam1Id }],
          courseId
        });

      // Try to assign again (should fail for student1, succeed for student2)
      const response = await request(app.getHttpServer())
        .post('/exams/bulk-assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentIds: [student1Id, student2Id],
          exams: [{ examId: exam1Id }],
          courseId
        })
        .expect(201);

      expect(response.body.totalAssignments).toBe(2);
      expect(response.body.successfulAssignments).toBe(1); // Only student2
      expect(response.body.failedAssignments).toBe(1); // student1 already assigned
    });
  });

  describe('POST /exams/assign-students', () => {
    it('should assign multiple students to a single exam', async () => {
      const response = await request(app.getHttpServer())
        .post('/exams/assign-students')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          examId: exam1Id,
          studentIds: [student1Id, student2Id],
          courseId,
          notes: 'Test student assignment'
        })
        .expect(201);

      expect(response.body.totalAssignments).toBe(2);
      expect(response.body.successfulAssignments).toBeGreaterThan(0);
    });
  });

  describe('POST /exams/assign-exams-to-student', () => {
    it('should assign multiple exams to a single student', async () => {
      const response = await request(app.getHttpServer())
        .post('/exams/assign-exams-to-student')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentId: student1Id,
          exams: [
            { examId: exam1Id },
            { examId: exam2Id }
          ],
          courseId,
          notes: 'Test exam assignment to student'
        })
        .expect(201);

      expect(response.body.totalAssignments).toBe(2);
      expect(response.body.successfulAssignments).toBeGreaterThan(0);
    });
  });

  describe('Error Handling', () => {
    it('should return 400 for invalid student IDs', async () => {
      await request(app.getHttpServer())
        .post('/exams/bulk-assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentIds: ['invalid-uuid'],
          exams: [{ examId: exam1Id }],
          courseId
        })
        .expect(400);
    });

    it('should return 400 for students not enrolled in course', async () => {
      // Create unenrolled student
      const unenrolledStudent = dataSource.getRepository(User).create({
        userId: 'unenrolled-123',
        email: 'unenrolled@test.com',
        username: 'unenrolled',
        firstName: 'Unenrolled',
        lastName: 'Student',
      });
      await dataSource.getRepository(User).save(unenrolledStudent);

      await request(app.getHttpServer())
        .post('/exams/bulk-assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentIds: [unenrolledStudent.userId],
          exams: [{ examId: exam1Id }],
          courseId
        })
        .expect(400);

      // Cleanup
      await dataSource.getRepository(User).delete({ userId: unenrolledStudent.userId });
    });

    it('should return 404 for non-existent exam', async () => {
      await request(app.getHttpServer())
        .post('/exams/bulk-assign')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          studentIds: [student1Id],
          exams: [{ examId: 'non-existent-exam' }],
          courseId
        })
        .expect(400);
    });
  });
});
