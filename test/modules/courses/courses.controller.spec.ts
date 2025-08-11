import { Test, TestingModule } from '@nestjs/testing';
import { CoursesController } from '../../../src/modules/courses/controllers/courses.controller';
import { CoursesService } from '../../../src/modules/courses/services/courses.service';
import { CreateCourseDto } from '../../../src/modules/courses/dto/create-course.dto';
import { UpdateCourseDto } from '../../../src/modules/courses/dto/update-course.dto';
import { Course } from '../../../src/modules/courses/entities/course.entity';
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

      const result = await controller.create(createCourseDto);

      expect(service.create).toHaveBeenCalledWith(createCourseDto);
      expect(result).toEqual(mockCourse);
    });
  });

  describe('findAll', () => {
    it('should return all courses', async () => {
      const courses = [mockCourse, { ...mockCourse, courseId: '2' }];
      jest.spyOn(service, 'findAll').mockResolvedValue(courses as Course[]);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalledWith(undefined);
      expect(result).toEqual(courses);
    });

    it('should return courses with search term', async () => {
      const searchTerm = 'React';
      const courses = [mockCourse];
      jest.spyOn(service, 'findAll').mockResolvedValue(courses as Course[]);

      const result = await controller.findAll(searchTerm);

      expect(service.findAll).toHaveBeenCalledWith(searchTerm);
      expect(result).toEqual(courses);
    });
  });

  describe('findOne', () => {
    it('should return a course by id', async () => {
      const courseId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(service, 'findOne').mockResolvedValue(mockCourse as Course);

      const result = await controller.findOne(courseId);

      expect(service.findOne).toHaveBeenCalledWith(courseId);
      expect(result).toEqual(mockCourse);
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'non-existent-id';
      jest.spyOn(service, 'findOne').mockRejectedValue(new NotFoundException('Course not found'));

      await expect(controller.findOne(courseId)).rejects.toThrow(NotFoundException);
      expect(service.findOne).toHaveBeenCalledWith(courseId);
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
      jest.spyOn(service, 'remove').mockRejectedValue(new NotFoundException('Course not found'));

      await expect(controller.remove(courseId)).rejects.toThrow(NotFoundException);
      expect(service.remove).toHaveBeenCalledWith(courseId);
    });
  });
});
