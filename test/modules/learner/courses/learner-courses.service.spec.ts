import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { LearnerCoursesService } from '../../../../src/modules/learner/courses/services/learner-courses.service';
import { Course } from '../../../../src/modules/courses/entities/course.entity';
import { User } from '../../../../src/modules/users/entities/user.entity';
import {
  LearnerCoursesFilterDto,
  CourseLevel,
} from '../../../../src/modules/learner/courses/dto/learner-courses-filter.dto';

describe('LearnerCoursesService', () => {
  let service: LearnerCoursesService;
  let courseRepository: Repository<Course>;
  let userRepository: Repository<User>;

  const mockCourseRepository = {
    createQueryBuilder: jest.fn(),
    count: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    select: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
    getRawMany: jest.fn(),
    getRawOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LearnerCoursesService,
        {
          provide: getRepositoryToken(Course),
          useValue: mockCourseRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    service = module.get<LearnerCoursesService>(LearnerCoursesService);
    courseRepository = module.get<Repository<Course>>(
      getRepositoryToken(Course),
    );
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAllCourses', () => {
    it('should return paginated courses with default filters', async () => {
      const mockCourses = [
        {
          course_courseId: '1',
          course_title: 'Test Course',
          course_description: 'Test Description',
          course_imageUrl: 'test.jpg',
          course_duration: 120,
          course_level: 'Beginner',
          course_language: 'English',
          course_deliveryMode: 'Online',
          course_bucketUrl: 'test-bucket',
          course_githubRepoUrl: 'test-repo',
          course_dateCreated: new Date(),
          course_updatedAt: new Date(),
          course_manifest: {},
          instructor_userId: '1',
          instructor_firstName: 'John',
          instructor_lastName: 'Doe',
          instructor_email: 'john@test.com',
        },
      ];

      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getRawMany.mockResolvedValue(mockCourses);

      const filterDto: LearnerCoursesFilterDto = {};
      const result = await service.findAllCourses(filterDto);

      expect(result.courses).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
      expect(result.hasNextPage).toBe(false);
      expect(result.hasPrevPage).toBe(false);
    });

    it('should apply search filter correctly', async () => {
      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      const filterDto: LearnerCoursesFilterDto = { search: 'programming' };
      await service.findAllCourses(filterDto);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(course.title ILIKE :search OR course.description ILIKE :search)',
        { search: '%programming%' },
      );
    });

    it('should apply level filter correctly', async () => {
      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      const filterDto: LearnerCoursesFilterDto = {
        level: CourseLevel.BEGINNER,
      };
      await service.findAllCourses(filterDto);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'course.level = :level',
        { level: 'Beginner' },
      );
    });
  });

  describe('findCourseById', () => {
    it('should return course by ID', async () => {
      const mockCourse = {
        course_courseId: '1',
        course_title: 'Test Course',
        course_description: 'Test Description',
        course_imageUrl: 'test.jpg',
        course_duration: 120,
        course_level: 'Beginner',
        course_language: 'English',
        course_deliveryMode: 'Online',
        course_bucketUrl: 'test-bucket',
        course_githubRepoUrl: 'test-repo',
        course_dateCreated: new Date(),
        course_updatedAt: new Date(),
        course_manifest: {},
        instructor_userId: '1',
        instructor_firstName: 'John',
        instructor_lastName: 'Doe',
        instructor_email: 'john@test.com',
      };

      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getRawOne.mockResolvedValue(mockCourse);

      const result = await service.findCourseById('1');

      expect(result.courseId).toBe('1');
      expect(result.title).toBe('Test Course');
      expect(result.instructor.firstName).toBe('John');
    });

    it('should throw NotFoundException when course not found', async () => {
      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getRawOne.mockResolvedValue(null);

      await expect(service.findCourseById('999')).rejects.toThrow(
        'Course with ID 999 not found',
      );
    });
  });

  describe('findCoursesByInstructor', () => {
    it('should return courses by instructor', async () => {
      const mockInstructor = {
        userId: '1',
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
      };

      mockUserRepository.findOne.mockResolvedValue(mockInstructor);
      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      const filterDto: LearnerCoursesFilterDto = {};
      await service.findCoursesByInstructor('1', filterDto);

      expect(mockUserRepository.findOne).toHaveBeenCalledWith({
        where: { userId: '1' },
      });
    });

    it('should throw NotFoundException when instructor not found', async () => {
      mockUserRepository.findOne.mockResolvedValue(null);

      const filterDto: LearnerCoursesFilterDto = {};
      await expect(
        service.findCoursesByInstructor('999', filterDto),
      ).rejects.toThrow('Instructor with ID 999 not found');
    });
  });

  describe('getCourseStats', () => {
    it('should return course statistics', async () => {
      mockCourseRepository.count.mockResolvedValue(10);
      mockCourseRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.select.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.groupBy.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getRawMany.mockResolvedValue([
        { level: 'Beginner', count: '5' },
        { level: 'Intermediate', count: '3' },
        { level: 'Advanced', count: '2' },
      ]);

      const result = await service.getCourseStats();

      expect(result.totalCourses).toBe(10);
      expect(result.coursesByLevel).toEqual({
        Beginner: 5,
        Intermediate: 3,
        Advanced: 2,
      });
    });
  });
});
