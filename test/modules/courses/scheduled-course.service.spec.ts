import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ScheduledCourseService } from '../../../src/modules/courses/services/scheduled-course.service';
import { ScheduledCourse } from '../../../src/modules/courses/entities/scheduled-course.entity';
import { CourseSession } from '../../../src/modules/courses/entities/course-session.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { CreateScheduledCourseDto } from '../../../src/modules/courses/dto/create-scheduled-course.dto';
import {
  RecurrenceType,
  DayOfWeek,
} from '../../../src/modules/courses/entities/scheduled-course.entity';

describe('ScheduledCourseService', () => {
  let service: ScheduledCourseService;
  let scheduledCourseRepository: Repository<ScheduledCourse>;
  let courseSessionRepository: Repository<CourseSession>;
  let userRepository: Repository<User>;

  const mockUser = {
    userId: 'user-123',
    email: 'instructor@example.com',
    firstName: 'John',
    lastName: 'Doe',
  };

  const mockScheduledCourse = {
    scheduledCourseId: 'scheduled-course-123',
    courseName: 'Test Course',
    instructorId: 'user-123',
    startDate: new Date('2024-01-15'),
    endDate: new Date('2024-03-15'),
    recurrence: RecurrenceType.WEEKLY,
    daySchedules: {
      [DayOfWeek.MONDAY]: {
        startTime: '09:00',
        endTime: '17:00',
      },
    },
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScheduledCourseService,
        {
          provide: getRepositoryToken(ScheduledCourse),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            find: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(CourseSession),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            delete: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(User),
          useValue: {
            findOne: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<ScheduledCourseService>(ScheduledCourseService);
    scheduledCourseRepository = module.get<Repository<ScheduledCourse>>(
      getRepositoryToken(ScheduledCourse),
    );
    courseSessionRepository = module.get<Repository<CourseSession>>(
      getRepositoryToken(CourseSession),
    );
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('createScheduledCourse', () => {
    it('should create a scheduled course successfully', async () => {
      const createDto: CreateScheduledCourseDto = {
        courseName: 'Test Course',
        instructorId: 'user-123',
        startDate: '2024-01-15',
        endDate: '2024-03-15',
        recurrence: RecurrenceType.WEEKLY,
        daySchedules: {
          [DayOfWeek.MONDAY]: {
            startTime: '09:00',
            endTime: '17:00',
          },
        },
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as User);
      jest
        .spyOn(scheduledCourseRepository, 'create')
        .mockReturnValue(mockScheduledCourse as ScheduledCourse);
      jest
        .spyOn(scheduledCourseRepository, 'save')
        .mockResolvedValue(mockScheduledCourse as ScheduledCourse);
      jest.spyOn(courseSessionRepository, 'save').mockResolvedValue({} as any);

      const result = await service.createScheduledCourse(
        createDto,
        'creator-123',
      );

      expect(result).toBeDefined();
      expect(result.courseName).toBe('Test Course');
      expect(result.instructorId).toBe('user-123');
      expect(userRepository.findOne).toHaveBeenCalledWith({
        where: { userId: 'user-123' },
      });
    });

    it('should throw NotFoundException when instructor not found', async () => {
      const createDto: CreateScheduledCourseDto = {
        courseName: 'Test Course',
        instructorId: 'non-existent-user',
        startDate: '2024-01-15',
        endDate: '2024-03-15',
        recurrence: RecurrenceType.WEEKLY,
        daySchedules: {
          [DayOfWeek.MONDAY]: {
            startTime: '09:00',
            endTime: '17:00',
          },
        },
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(null);

      await expect(
        service.createScheduledCourse(createDto, 'creator-123'),
      ).rejects.toThrow('Instructor with ID non-existent-user not found');
    });

    it('should throw BadRequestException when end date is before start date', async () => {
      const createDto: CreateScheduledCourseDto = {
        courseName: 'Test Course',
        instructorId: 'user-123',
        startDate: '2024-03-15',
        endDate: '2024-01-15', // End date before start date
        recurrence: RecurrenceType.WEEKLY,
        daySchedules: {
          [DayOfWeek.MONDAY]: {
            startTime: '09:00',
            endTime: '17:00',
          },
        },
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as User);

      await expect(
        service.createScheduledCourse(createDto, 'creator-123'),
      ).rejects.toThrow('End date must be after start date');
    });

    it('should throw BadRequestException when no days are selected', async () => {
      const createDto: CreateScheduledCourseDto = {
        courseName: 'Test Course',
        instructorId: 'user-123',
        startDate: '2024-01-15',
        endDate: '2024-03-15',
        recurrence: RecurrenceType.WEEKLY,
        daySchedules: {}, // No days selected
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as User);

      await expect(
        service.createScheduledCourse(createDto, 'creator-123'),
      ).rejects.toThrow('At least one day must be selected');
    });

    it('should throw BadRequestException when end time is before start time', async () => {
      const createDto: CreateScheduledCourseDto = {
        courseName: 'Test Course',
        instructorId: 'user-123',
        startDate: '2024-01-15',
        endDate: '2024-03-15',
        recurrence: RecurrenceType.WEEKLY,
        daySchedules: {
          [DayOfWeek.MONDAY]: {
            startTime: '17:00',
            endTime: '09:00', // End time before start time
          },
        },
      };

      jest.spyOn(userRepository, 'findOne').mockResolvedValue(mockUser as User);

      await expect(
        service.createScheduledCourse(createDto, 'creator-123'),
      ).rejects.toThrow('End time must be after start time for monday');
    });
  });

  describe('getScheduledCourse', () => {
    it('should return a scheduled course by ID', async () => {
      const scheduledCourseWithRelations = {
        ...mockScheduledCourse,
        instructor: mockUser,
        sessions: [],
      };

      jest
        .spyOn(scheduledCourseRepository, 'findOne')
        .mockResolvedValue(scheduledCourseWithRelations as any);

      const result = await service.getScheduledCourse('scheduled-course-123');

      expect(result).toBeDefined();
      expect(result.scheduledCourseId).toBe('scheduled-course-123');
      expect(scheduledCourseRepository.findOne).toHaveBeenCalledWith({
        where: { scheduledCourseId: 'scheduled-course-123' },
        relations: ['instructor', 'sessions'],
      });
    });

    it('should throw NotFoundException when scheduled course not found', async () => {
      jest.spyOn(scheduledCourseRepository, 'findOne').mockResolvedValue(null);

      await expect(
        service.getScheduledCourse('non-existent-id'),
      ).rejects.toThrow('Scheduled course with ID non-existent-id not found');
    });
  });
});
