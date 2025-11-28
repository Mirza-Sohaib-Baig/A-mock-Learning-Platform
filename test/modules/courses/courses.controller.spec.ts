import { Test, TestingModule } from '@nestjs/testing';
import { CoursesController } from '../../../src/modules/courses/controllers/courses.controller';
import { CoursesService } from '../../../src/modules/courses/services/courses.service';
import { CreateCourseDto } from '../../../src/modules/courses/dto/create-course.dto';
import { UpdateCourseDto } from '../../../src/modules/courses/dto/update-course.dto';
import { Course } from '../../../src/modules/courses/entities/course.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { FindCoursesDto } from '../../../src/modules/courses/dto/find-courses.dto';
import { PaginatedCoursesResponseDto } from '../../../src/modules/courses/dto/paginated-courses-response.dto';
import { NotFoundException } from '@nestjs/common';

describe('CoursesController', () => {
  let controller: CoursesController;
  let service: CoursesService;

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
  };

  const mockUser: Partial<User> = {
    userId: 'user-123',
    email: 'test@example.com',
  };

  const mockReq = {
    user: mockUser,
  } as any;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CoursesController],
      providers: [
        {
          provide: CoursesService,
          useValue: {
            create: jest.fn(),
            findAll: jest.fn(),
            findOne: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<CoursesController>(CoursesController);
    service = module.get<CoursesService>(CoursesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create a course', async () => {
      const createCourseDto: CreateCourseDto = {
        title: 'Test Course',
        description: 'Test Description',
      };

      jest.spyOn(service, 'create').mockResolvedValue(mockCourse as Course);

      const result = await controller.create(createCourseDto, mockReq);

      expect(service.create).toHaveBeenCalledWith(
        createCourseDto,
        mockUser.userId,
      );
      expect(result).toEqual(mockCourse);
    });
  });

  describe('findAll', () => {
    it('should return all courses', async () => {
      const query: FindCoursesDto = {};
      const paginatedResponse: PaginatedCoursesResponseDto = {
        items: [
          { ...mockCourse, enrolledStudentsCount: 0 },
          { ...mockCourse, courseId: '2', enrolledStudentsCount: 0 },
        ] as any[],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };
      jest.spyOn(service, 'findAll').mockResolvedValue(paginatedResponse);

      const result = await controller.findAll(query, mockReq);

      expect(service.findAll).toHaveBeenCalledWith(query, mockUser as User);
      expect(result).toEqual(paginatedResponse);
    });

    it('should return courses with search term', async () => {
      const query: FindCoursesDto = { search: 'React' };
      const paginatedResponse: PaginatedCoursesResponseDto = {
        items: [{ ...mockCourse, enrolledStudentsCount: 0 }] as any[],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };
      jest.spyOn(service, 'findAll').mockResolvedValue(paginatedResponse);

      const result = await controller.findAll(query, mockReq);

      expect(service.findAll).toHaveBeenCalledWith(query, mockUser as User);
      expect(result).toEqual(paginatedResponse);
    });
  });

  describe('findOne', () => {
    it('should return a course by id', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(service, 'findOne').mockResolvedValue(mockCourse as Course);

      const result = await controller.findOne(courseId, mockReq);

      expect(service.findOne).toHaveBeenCalledWith(courseId, mockUser as User);
      expect(result).toEqual(mockCourse);
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'non-existent-id';
      jest
        .spyOn(service, 'findOne')
        .mockRejectedValue(new NotFoundException('Course not found'));

      await expect(controller.findOne(courseId, mockReq)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(courseId, mockUser as User);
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
      jest.spyOn(service, 'update').mockResolvedValue(updatedCourse as Course);

      const result = await controller.update(courseId, updateCourseDto);

      expect(service.update).toHaveBeenCalledWith(courseId, updateCourseDto);
      expect(result).toEqual(updatedCourse);
    });
  });

  describe('patch', () => {
    it('should partially update a course', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      const updateCourseDto: UpdateCourseDto = {
        title: 'Partially Updated Course',
        description: 'Partially Updated Description',
        duration: 180,
        level: 'Intermediate',
      };

      const updatedCourse = { ...mockCourse, ...updateCourseDto };
      jest.spyOn(service, 'update').mockResolvedValue(updatedCourse as Course);

      const result = await controller.patch(courseId, updateCourseDto);

      expect(service.update).toHaveBeenCalledWith(courseId, updateCourseDto);
      expect(result).toEqual(updatedCourse);
    });
  });

  describe('remove', () => {
    it('should remove a course', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(service, 'remove').mockResolvedValue(undefined);

      const result = await controller.remove(courseId);

      expect(service.remove).toHaveBeenCalledWith(courseId);
      expect(result).toBeUndefined();
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'non-existent-id';
      jest
        .spyOn(service, 'remove')
        .mockRejectedValue(new NotFoundException('Course not found'));

      await expect(controller.remove(courseId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.remove).toHaveBeenCalledWith(courseId);
    });
  });
});
