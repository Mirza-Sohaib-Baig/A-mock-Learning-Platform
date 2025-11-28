import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoursesService } from '../../../src/modules/courses/services/courses.service';
import { Course } from '../../../src/modules/courses/entities/course.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { CreateCourseDto } from '../../../src/modules/courses/dto/create-course.dto';
import { UpdateCourseDto } from '../../../src/modules/courses/dto/update-course.dto';
import { FindCoursesDto } from '../../../src/modules/courses/dto/find-courses.dto';
import { PaginatedCoursesResponseDto } from '../../../src/modules/courses/dto/paginated-courses-response.dto';
import { CourseRepository } from '../../../src/modules/courses/repositories/course.repository';
import { NotFoundException } from '@nestjs/common';

describe('CoursesService', () => {
  let service: CoursesService;
  let courseRepository: Repository<Course>;
  let userRepository: Repository<User>;
  let courseRepo: CourseRepository;

  const mockCourse: Partial<Course> = {
    courseId: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Test Course',
    description: 'Test Description',
    duration: 120,
    level: 'Beginner',
    language: 'English',
    deliveryMode: 'Online',
    imageUrl: 'https://example.com/image.jpg',
    githubRepoUrl: 'https://github.com/test/repo',
    bucketUrl: 'https://s3.amazonaws.com/test-bucket',
    dateCreated: new Date(),
    updatedAt: new Date(),
    manifest: {
      course_id: 'test123',
      title: 'Test Course',
      modules: [],
    },
  };

  const mockUser: Partial<User> = {
    userId: 'a2d137c5-135d-4aaf-ac78-435ccb446054',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@example.com',
    username: 'john_doe',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CoursesService,
        {
          provide: getRepositoryToken(Course),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            remove: jest.fn(),
            createQueryBuilder: jest.fn(() => ({
              leftJoinAndSelect: jest.fn().mockReturnThis(),
              where: jest.fn().mockReturnThis(),
              andWhere: jest.fn().mockReturnThis(),
              getMany: jest.fn(),
              getOne: jest.fn(),
            })),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
        {
          provide: CourseRepository,
          useValue: {
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            delete: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<CoursesService>(CoursesService);
    courseRepository = module.get<Repository<Course>>(
      getRepositoryToken(Course),
    );
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    courseRepo = module.get<CourseRepository>(CourseRepository);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a course without instructor', async () => {
      const createCourseDto: CreateCourseDto = {
        title: 'Test Course',
        description: 'Test Description',
      };

      const createdCourse = { ...mockCourse, ...createCourseDto };
      const savedCourse = { ...createdCourse, courseId: 'new-id' };

      jest
        .spyOn(courseRepository, 'create')
        .mockReturnValue(createdCourse as Course);
      jest
        .spyOn(courseRepository, 'save')
        .mockResolvedValue(savedCourse as Course);

      const result = await service.create(createCourseDto);

      expect(courseRepository.create).toHaveBeenCalledWith(createCourseDto);
      expect(courseRepository.save).toHaveBeenCalledWith(createdCourse);
      expect(result).toEqual(savedCourse);
    });

    it('should create a course with instructor', async () => {
      const createCourseDto: CreateCourseDto = {
        title: 'Test Course',
        description: 'Test Description',
        instructorId: mockUser.userId,
      };

      const createdCourse = {
        ...mockCourse,
        ...createCourseDto,
        instructor: mockUser,
      };
      const savedCourse = { ...createdCourse, courseId: 'new-id' };

      jest
        .spyOn(courseRepository, 'create')
        .mockReturnValue(createdCourse as Course);
      jest
        .spyOn(courseRepository, 'save')
        .mockResolvedValue(savedCourse as Course);
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as User);

      const result = await service.create(createCourseDto);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { userId: mockUser.userId },
      });
      expect(courseRepository.create).toHaveBeenCalledWith({
        title: 'Test Course',
        description: 'Test Description',
      });
      expect(courseRepository.save).toHaveBeenCalledWith(createdCourse);
      expect(result).toEqual(savedCourse);
    });

    it('should throw NotFoundException when instructor not found', async () => {
      const createCourseDto: CreateCourseDto = {
        title: 'Test Course',
        instructorId: 'non-existent-id',
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(null);

      await expect(service.create(createCourseDto)).rejects.toThrow(
        NotFoundException,
      );
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { userId: 'non-existent-id' },
      });
    });
  });

  describe('findAll', () => {
    it('should return all courses', async () => {
      const params: FindCoursesDto = {};
      const courses = [mockCourse, { ...mockCourse, courseId: '2' }];
      const mockResponse = {
        items: courses as any[],
        total: 2,
      };
      jest.spyOn(courseRepo, 'findAll').mockResolvedValue(mockResponse);

      const result = await service.findAll(params);

      expect(courseRepo.findAll).toHaveBeenCalled();
      expect(result.items).toEqual(courses);
      expect(result.total).toBe(2);
    });

    it('should return courses with search filter', async () => {
      const params: FindCoursesDto = { search: 'React' };
      const courses = [mockCourse];
      const mockResponse = {
        items: courses as any[],
        total: 1,
      };
      jest.spyOn(courseRepo, 'findAll').mockResolvedValue(mockResponse);

      const result = await service.findAll(params);

      expect(courseRepo.findAll).toHaveBeenCalled();
      expect(result.items).toEqual(courses);
      expect(result.total).toBe(1);
    });
  });

  describe('findOne', () => {
    it('should return a course by id', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(courseRepo, 'findOne').mockResolvedValue(mockCourse as Course);

      const result = await service.findOne(courseId);

      expect(courseRepo.findOne).toHaveBeenCalledWith(courseId);
      expect(result).toEqual(mockCourse);
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'non-existent-id';
      jest.spyOn(courseRepo, 'findOne').mockResolvedValue(null);

      await expect(service.findOne(courseId)).rejects.toThrow(
        NotFoundException,
      );
      expect(courseRepo.findOne).toHaveBeenCalledWith(courseId);
    });
  });

  describe('update', () => {
    it('should update a course', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      const updateCourseDto: UpdateCourseDto = {
        title: 'Updated Course',
        description: 'Updated Description',
      };

      const updatedCourse = { ...mockCourse, ...updateCourseDto };
      jest.spyOn(courseRepo, 'findOne').mockResolvedValue(mockCourse as Course);
      jest
        .spyOn(courseRepo, 'update')
        .mockResolvedValue(updatedCourse as Course);

      const result = await service.update(courseId, updateCourseDto);

      expect(courseRepo.findOne).toHaveBeenCalledWith(courseId);
      expect(courseRepo.update).toHaveBeenCalledWith(courseId, updateCourseDto);
      expect(result).toEqual(updatedCourse);
    });

    it('should update course with new instructor', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      const updateCourseDto: UpdateCourseDto = {
        instructorId: mockUser.userId,
      };

      const updatedCourse = { ...mockCourse, instructor: mockUser };
      jest.spyOn(courseRepo, 'findOne').mockResolvedValue(mockCourse as Course);
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as User);
      jest
        .spyOn(courseRepo, 'update')
        .mockResolvedValue(updatedCourse as Course);

      const result = await service.update(courseId, updateCourseDto);

      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { userId: mockUser.userId },
      });
      expect(courseRepo.update).toHaveBeenCalledWith(courseId, {
        instructor: mockUser,
      });
      expect(result).toEqual(updatedCourse);
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'non-existent-id';
      const updateCourseDto: UpdateCourseDto = { title: 'Updated Course' };

      jest.spyOn(courseRepo, 'findOne').mockResolvedValue(null);

      await expect(service.update(courseId, updateCourseDto)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when instructor not found', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      const updateCourseDto: UpdateCourseDto = {
        instructorId: 'non-existent-instructor',
      };

      jest.spyOn(courseRepo, 'findOne').mockResolvedValue(mockCourse as Course);
      jest.spyOn(userRepository, 'findOne').mockResolvedValue(null);

      await expect(service.update(courseId, updateCourseDto)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('should remove a course', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(courseRepo, 'delete').mockResolvedValue(true);

      await service.remove(courseId);

      expect(courseRepo.delete).toHaveBeenCalledWith(courseId);
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'non-existent-id';
      jest.spyOn(courseRepo, 'delete').mockResolvedValue(false);

      await expect(service.remove(courseId)).rejects.toThrow(NotFoundException);
      expect(courseRepo.delete).toHaveBeenCalledWith(courseId);
    });
  });
});
