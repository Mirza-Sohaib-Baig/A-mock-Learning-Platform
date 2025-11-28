import { Test, TestingModule } from '@nestjs/testing';
import { LearnerCoursesController } from '../../../../src/modules/learner/courses/controllers/learner-courses.controller';
import { LearnerCoursesService } from '../../../../src/modules/learner/courses/services/learner-courses.service';
import { LearnerCoursesFilterDto } from '../../../../src/modules/learner/courses/dto/learner-courses-filter.dto';
import {
  PaginatedLearnerCoursesResponseDto,
  LearnerCourseResponseDto,
} from '../../../../src/modules/learner/courses/dto/learner-courses-response.dto';

describe('LearnerCoursesController', () => {
  let controller: LearnerCoursesController;
  let service: LearnerCoursesService;

  const mockLearnerCoursesService = {
    findAllCourses: jest.fn(),
    findCourseById: jest.fn(),
    findCoursesByInstructor: jest.fn(),
    getCourseStats: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LearnerCoursesController],
      providers: [
        {
          provide: LearnerCoursesService,
          useValue: mockLearnerCoursesService,
        },
      ],
    }).compile();

    controller = module.get<LearnerCoursesController>(LearnerCoursesController);
    service = module.get<LearnerCoursesService>(LearnerCoursesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('getAllCourses', () => {
    it('should return paginated courses', async () => {
      const mockResponse: PaginatedLearnerCoursesResponseDto = {
        courses: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      };

      const filterDto: LearnerCoursesFilterDto = { page: 1, limit: 10 };
      const mockReq = { user: { userId: 'user-123' } } as any;
      mockLearnerCoursesService.findAllCourses.mockResolvedValue(mockResponse);

      const result = await controller.getAllCourses(filterDto, mockReq);

      expect(result).toEqual(mockResponse);
      expect(service.findAllCourses).toHaveBeenCalledWith(
        filterDto,
        'user-123',
        mockReq.user,
      );
    });

    it('should handle search filter', async () => {
      const mockResponse: PaginatedLearnerCoursesResponseDto = {
        courses: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      };

      const filterDto: LearnerCoursesFilterDto = { search: 'programming' };
      const mockReq = { user: { userId: 'user-123' } } as any;
      mockLearnerCoursesService.findAllCourses.mockResolvedValue(mockResponse);

      const result = await controller.getAllCourses(filterDto, mockReq);

      expect(result).toEqual(mockResponse);
      expect(service.findAllCourses).toHaveBeenCalledWith(
        filterDto,
        'user-123',
        mockReq.user,
      );
    });
  });

  describe('getCourseStats', () => {
    it('should return course statistics', async () => {
      const mockStats = {
        totalCourses: 10,
        coursesByLevel: { Beginner: 5, Intermediate: 3, Advanced: 2 },
        coursesByLanguage: { English: 8, Spanish: 2 },
        coursesByDeliveryMode: { Online: 7, Offline: 2, Hybrid: 1 },
      };

      mockLearnerCoursesService.getCourseStats.mockResolvedValue(mockStats);

      const result = await controller.getCourseStats();

      expect(result).toEqual(mockStats);
      expect(service.getCourseStats).toHaveBeenCalled();
    });
  });

  describe('getCourseById', () => {
    it('should return course by ID', async () => {
      const mockCourse: LearnerCourseResponseDto = {
        courseId: '1',
        title: 'Test Course',
        description: 'Test Description',
        imageUrl: 'test.jpg',
        duration: 120,
        level: 'Beginner',
        language: 'English',
        deliveryMode: 'Online',
        bucketUrl: 'test-bucket',
        githubRepoUrl: 'test-repo',
        dateCreated: new Date(),
        updatedAt: new Date(),
        manifest: {},
        instructor: {
          userId: '1',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
        },
      };

      mockLearnerCoursesService.findCourseById.mockResolvedValue(mockCourse);

      const result = await controller.getCourseById('1');

      expect(result).toEqual(mockCourse);
      expect(service.findCourseById).toHaveBeenCalledWith('1');
    });
  });

  describe('getCoursesByInstructor', () => {
    it('should return courses by instructor', async () => {
      const mockResponse: PaginatedLearnerCoursesResponseDto = {
        courses: [],
        page: 1,
        limit: 10,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPrevPage: false,
      };

      const filterDto: LearnerCoursesFilterDto = { page: 1, limit: 10 };
      const mockReq = { user: { userId: 'user-123' } } as any;
      mockLearnerCoursesService.findCoursesByInstructor.mockResolvedValue(
        mockResponse,
      );

      const result = await controller.getCoursesByInstructor(
        '1',
        filterDto,
        mockReq,
      );

      expect(result).toEqual(mockResponse);
      expect(service.findCoursesByInstructor).toHaveBeenCalledWith(
        '1',
        filterDto,
        'user-123',
      );
    });
  });
});
