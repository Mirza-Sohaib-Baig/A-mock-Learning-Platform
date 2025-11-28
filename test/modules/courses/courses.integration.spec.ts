import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CoursesModule } from '../../../src/modules/courses/courses.module';
import { Course } from '../../../src/modules/courses/entities/course.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { CreateCourseDto } from '../../../src/modules/courses/dto/create-course.dto';
import { UpdateCourseDto } from '../../../src/modules/courses/dto/update-course.dto';

describe('Courses Integration Tests', () => {
  let app: INestApplication;
  let courseRepository: Repository<Course>;
  let userRepository: Repository<User>;

  const testUser: Partial<User> = {
    userId: 'a2d137c5-135d-4aaf-ac78-435ccb446054',
    firstName: 'Test',
    lastName: 'Instructor',
    email: 'test.instructor@example.com',
    username: 'test_instructor',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: 'localhost',
          port: 5432,
          username: 'test',
          password: 'test',
          database: 'test_db',
          entities: [Course, User],
          synchronize: true,
          logging: false,
        }),
        CoursesModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    courseRepository = moduleFixture.get<Repository<Course>>(
      getRepositoryToken(Course),
    );
    userRepository = moduleFixture.get<Repository<User>>(
      getRepositoryToken(User),
    );
  });

  beforeEach(async () => {
    // Clean up database before each test
    await courseRepository.clear();
    await userRepository.clear();

    // Create test user
    await userRepository.save(testUser as User);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Course CRUD Operations', () => {
    it('should create a course without instructor', async () => {
      const createCourseDto: CreateCourseDto = {
        title: 'Test Course',
        description: 'Test Description',
        duration: 120,
        level: 'Beginner',
        language: 'English',
        deliveryMode: 'Online',
      };

      const course = await courseRepository.save(createCourseDto);

      expect(course.courseId).toBeDefined();
      expect(course.title).toBe(createCourseDto.title);
      expect(course.description).toBe(createCourseDto.description);
      expect(course.duration).toBe(createCourseDto.duration);
      expect(course.level).toBe(createCourseDto.level);
      expect(course.language).toBe(createCourseDto.language);
      expect(course.deliveryMode).toBe(createCourseDto.deliveryMode);
      expect(course.instructor).toBeUndefined();
    });

    it('should create a course with instructor', async () => {
      const user = await userRepository.findOne({
        where: { userId: testUser.userId },
      });

      const createCourseDto: CreateCourseDto = {
        title: 'Test Course with Instructor',
        description: 'Test Description',
        instructorId: testUser.userId,
      };

      // Fix: Cast to proper type and handle null user
      const course = await courseRepository.save({
        ...createCourseDto,
        instructor: user!,
      } as any);

      expect(course.courseId).toBeDefined();
      expect(course.title).toBe(createCourseDto.title);
      expect(course.instructor).toBeDefined();
      expect(course.instructor.userId).toBe(testUser.userId);
    });

    it('should find a course by id', async () => {
      const course = await courseRepository.save({
        title: 'Test Course',
        description: 'Test Description',
      } as any);

      const foundCourse = await courseRepository.findOne({
        where: { courseId: course.courseId },
        relations: ['instructor'],
      });

      // Fix: Add null check
      expect(foundCourse).toBeDefined();
      expect(foundCourse!.courseId).toBe(course.courseId);
      expect(foundCourse!.title).toBe(course.title);
    });

    it('should update a course', async () => {
      const course = await courseRepository.save({
        title: 'Original Title',
        description: 'Original Description',
      } as any);

      const updateCourseDto: UpdateCourseDto = {
        title: 'Updated Title',
        description: 'Updated Description',
        level: 'Intermediate',
      };

      await courseRepository.update(course.courseId, updateCourseDto);

      const updatedCourse = await courseRepository.findOne({
        where: { courseId: course.courseId },
      });

      // Fix: Remove extra parentheses
      expect(updatedCourse!.title).toBe(updateCourseDto.title);
      expect(updatedCourse!.description).toBe(updateCourseDto.description);
      expect(updatedCourse!.level).toBe(updateCourseDto.level);
    });

    it('should update course instructor', async () => {
      const course = await courseRepository.save({
        title: 'Test Course',
        description: 'Test Description',
      } as any);

      const user = await userRepository.findOne({
        where: { userId: testUser.userId },
      });

      await courseRepository.update(course.courseId, { instructor: user! });

      const updatedCourse = await courseRepository.findOne({
        where: { courseId: course.courseId },
        relations: ['instructor'],
      });

      // Fix: Remove extra parentheses
      expect(updatedCourse!.instructor).toBeDefined();
      expect(updatedCourse!.instructor.userId).toBe(testUser.userId);
    });

    it('should delete a course', async () => {
      const course = await courseRepository.save({
        title: 'Test Course to Delete',
        description: 'Test Description',
      });

      await courseRepository.remove(course);

      const deletedCourse = await courseRepository.findOne({
        where: { courseId: course.courseId },
      });

      expect(deletedCourse).toBeNull();
    });
  });

  describe('Course Search', () => {
    it('should find courses by title search', async () => {
      await courseRepository.save([
        { title: 'React Course', description: 'Learn React' },
        { title: 'Vue Course', description: 'Learn Vue' },
        { title: 'Angular Course', description: 'Learn Angular' },
      ]);

      const queryBuilder = courseRepository.createQueryBuilder('course');
      queryBuilder.leftJoinAndSelect('course.instructor', 'instructor');
      queryBuilder.where('course.title ILIKE :search', { search: '%React%' });

      const courses = await queryBuilder.getMany();

      expect(courses).toHaveLength(1);
      expect(courses[0].title).toBe('React Course');
    });
  });

  describe('Error Handling', () => {
    it('should handle non-existent course', async () => {
      const nonExistentId = '550e8400-e29b-41d4-a716-446655440999';

      const course = await courseRepository.findOne({
        where: { courseId: nonExistentId },
      });

      expect(course).toBeNull();
    });

    it('should handle non-existent instructor', async () => {
      const nonExistentInstructorId = '550e8400-e29b-41d4-a716-446655440999';

      const user = await userRepository.findOne({
        where: { userId: nonExistentInstructorId },
      });

      expect(user).toBeNull();
    });
  });

  describe('Course Relationships', () => {
    it('should load instructor relationship', async () => {
      const user = await userRepository.findOne({
        where: { userId: testUser.userId },
      });

      const course = await courseRepository.save({
        title: 'Test Course',
        description: 'Test Description',
        instructor: user!,
      } as any);

      const courseWithInstructor = await courseRepository.findOne({
        where: { courseId: course.courseId },
        relations: ['instructor'],
      });

      expect(courseWithInstructor!.instructor).toBeDefined();
      expect(courseWithInstructor!.instructor.userId).toBe(testUser.userId);
      expect(courseWithInstructor!.instructor.firstName).toBe(
        testUser.firstName,
      );
      expect(courseWithInstructor!.instructor.lastName).toBe(testUser.lastName);
    });

    it('should handle course without instructor', async () => {
      const course = await courseRepository.save({
        title: 'Test Course',
        description: 'Test Description',
      } as any);

      const courseWithoutInstructor = await courseRepository.findOne({
        where: { courseId: course.courseId },
        relations: ['instructor'],
      });

      expect(courseWithoutInstructor!.instructor).toBeNull();
    });
  });
});
