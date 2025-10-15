import { Test, TestingModule } from '@nestjs/testing';
import { ScormApiService } from '../services/scorm-api.service';
import { ScormContentLauncherService } from '../services/scorm-content-launcher.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ScormSession } from '../entities/scorm-session.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { ScormApiRequestDto } from '../dto/scorm-api.dto';

describe('SCORM API Implementation', () => {
  let scormApiService: ScormApiService;
  let scormLauncherService: ScormContentLauncherService;

  const mockScormSessionRepository = {
    findOne: jest.fn(),
    save: jest.fn(),
    create: jest.fn(),
  };

  const mockCourseRepository = {
    findOne: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ScormApiService,
        ScormContentLauncherService,
        {
          provide: getRepositoryToken(ScormSession),
          useValue: mockScormSessionRepository,
        },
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

    scormApiService = module.get<ScormApiService>(ScormApiService);
    scormLauncherService = module.get<ScormContentLauncherService>(
      ScormContentLauncherService,
    );
  });

  describe('SCORM API Service', () => {
    it('should be defined', () => {
      expect(scormApiService).toBeDefined();
    });

    it('should handle LMSInitialize request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSInitialize',
        courseId: 'course-123',
        scoId: 'sco-1',
        metadata: { userId },
      };

      // Mock user and course existence
      mockUserRepository.findOne.mockResolvedValue({ userId });
      mockCourseRepository.findOne.mockResolvedValue({
        courseId: 'course-123',
      });

      // Mock session creation
      const mockSession = {
        sessionId: 'session-123',
        courseId: 'course-123',
        userId: 'user-123',
        scoId: 'sco-1',
        sessionStatus: 'active',
        completionStatus: 'not attempted',
        successStatus: 'unknown',
        progressMeasure: 0,
        lessonMode: 'normal',
        credit: 'credit',
        entry: 'ab-initio',
        lastAccessed: new Date(),
        metadata: {},
      };

      mockScormSessionRepository.findOne.mockResolvedValue(null);
      mockScormSessionRepository.create.mockReturnValue(mockSession);
      mockScormSessionRepository.save.mockResolvedValue(mockSession);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('true');
      expect(result.sessionInfo).toBeDefined();
      expect(result.sessionInfo.sessionId).toBe('session-123');
    });

    it('should handle LMSGetValue request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSGetValue',
        parameter: 'cmi.core.lesson_status',
        sessionId: 'session-123',
        metadata: { userId },
      };

      // Mock existing session
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        completionStatus: 'completed',
        lessonLocation: 'page_5',
        scoreRaw: 85,
        scoreMax: 100,
        scoreMin: 0,
        totalTime: 3600,
        sessionTime: 900,
        suspendData: '{"page": 5}',
        metadata: {},
      };

      mockScormSessionRepository.findOne.mockResolvedValue(mockSession);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('true');
      expect(result.value).toBe('completed');
    });

    it('should handle LMSSetValue request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSSetValue',
        parameter: 'cmi.core.lesson_status',
        value: 'completed',
        sessionId: 'session-123',
        metadata: { userId },
      };

      // Mock existing session
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        completionStatus: 'not attempted',
        lessonLocation: '',
        scoreRaw: null,
        scoreMax: null,
        scoreMin: null,
        totalTime: 0,
        sessionTime: 0,
        suspendData: '',
        metadata: {},
        save: jest.fn(),
      };

      mockScormSessionRepository.findOne.mockResolvedValue(mockSession);
      mockScormSessionRepository.save.mockResolvedValue(mockSession);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('true');
    });

    it('should handle LMSFinish request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSFinish',
        sessionId: 'session-123',
        metadata: { userId },
      };

      // Mock existing session
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        sessionStatus: 'active',
        exit: '',
        lastAccessed: new Date(),
        save: jest.fn(),
      };

      mockScormSessionRepository.findOne.mockResolvedValue(mockSession);
      mockScormSessionRepository.save.mockResolvedValue(mockSession);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('true');
    });

    it('should handle LMSCommit request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSCommit',
        sessionId: 'session-123',
        metadata: { userId },
      };

      // Mock existing session
      const mockSession = {
        sessionId: 'session-123',
        userId: 'user-123',
        lastAccessed: new Date(),
        save: jest.fn(),
      };

      mockScormSessionRepository.findOne.mockResolvedValue(mockSession);
      mockScormSessionRepository.save.mockResolvedValue(mockSession);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('true');
    });

    it('should handle LMSGetLastError request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSGetLastError',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('0');
    });

    it('should handle LMSGetErrorString request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSGetErrorString',
        parameter: '0',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('');
    });

    it('should handle LMSGetDiagnostic request', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSGetDiagnostic',
        parameter: '0',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('');
    });

    it('should handle invalid method', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'InvalidMethod',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('401');
    });

    it('should handle missing session for GetValue', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSGetValue',
        parameter: 'cmi.core.lesson_status',
        metadata: { userId },
      };

      mockScormSessionRepository.findOne.mockResolvedValue(null);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('301');
    });
  });

  describe('SCORM Content Launcher Service', () => {
    it('should be defined', () => {
      expect(scormLauncherService).toBeDefined();
    });

    it('should launch SCORM content', async () => {
      const launchRequest = {
        courseId: 'course-123',
        scoId: 'sco-1',
        userId: 'user-123',
        lessonSlug: 'lesson-1',
        moduleSlug: 'module-1',
      };

      // Mock course and user
      const mockCourse = {
        courseId: 'course-123',
        title: 'Test Course',
        bucketUrl: 'https://bucket.nyc3.digitaloceanspaces.com',
        manifest: {
          modules: [
            {
              slug: 'module-1',
              lessons: [
                {
                  slug: 'lesson-1',
                  files: [
                    {
                      title: 'Test SCO',
                      path: 'lessons/lesson-1/content',
                      scorm: { sco_id: 'sco-1' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      };

      const mockUser = { userId: 'user-123' };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      // Mock session creation
      const mockSession = {
        sessionId: 'session-123',
        courseId: 'course-123',
        userId: 'user-123',
        scoId: 'sco-1',
        sessionStatus: 'active',
        completionStatus: 'not attempted',
        successStatus: 'unknown',
        progressMeasure: 0,
        lessonMode: 'normal',
        credit: 'credit',
        entry: 'ab-initio',
        lastAccessed: new Date(),
        metadata: {},
      };

      mockScormSessionRepository.findOne.mockResolvedValue(null);
      mockScormSessionRepository.create.mockReturnValue(mockSession);
      mockScormSessionRepository.save.mockResolvedValue(mockSession);

      const result =
        await scormLauncherService.launchScormContent(launchRequest);

      expect(result.launchUrl).toBeDefined();
      expect(result.sessionId).toBe('session-123');
      expect(result.apiUrl).toBeDefined();
      expect(result.courseTitle).toBe('Test Course');
      expect(result.scoTitle).toBe('Test SCO');
      expect(result.parameters).toBeDefined();
    });

    it('should validate SCORM content access', async () => {
      const courseId = 'course-123';
      const userId = 'user-123';

      const mockCourse = {
        courseId: 'course-123',
        bucketUrl: 'https://bucket.nyc3.digitaloceanspaces.com',
        status: 'published',
      };

      const mockUser = { userId: 'user-123' };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockUserRepository.findOne.mockResolvedValue(mockUser);

      const result = await scormLauncherService.validateScormContentAccess(
        courseId,
        userId,
      );

      expect(result).toBe(true);
    });

    it('should get SCORM content info', async () => {
      const courseId = 'course-123';

      const mockCourse = {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        bucketUrl: 'https://bucket.nyc3.digitaloceanspaces.com',
        manifest: {
          modules: [
            {
              slug: 'module-1',
              lessons: [
                {
                  slug: 'lesson-1',
                  files: [
                    {
                      title: 'Test SCO',
                      path: 'lessons/lesson-1/content',
                      scorm: { sco_id: 'sco-1' },
                    },
                  ],
                },
              ],
            },
          ],
        },
      };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);

      const result = await scormLauncherService.getScormContentInfo(courseId);

      expect(result.courseId).toBe('course-123');
      expect(result.title).toBe('Test Course');
      expect(result.scos).toBeDefined();
      expect(result.totalScos).toBe(1);
    });
  });

  describe('Error Handling', () => {
    it('should handle missing user', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSInitialize',
        courseId: 'course-123',
        scoId: 'sco-1',
        metadata: { userId },
      };

      mockUserRepository.findOne.mockResolvedValue(null);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('101');
    });

    it('should handle missing course', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSInitialize',
        courseId: 'course-123',
        scoId: 'sco-1',
        metadata: { userId },
      };

      mockUserRepository.findOne.mockResolvedValue({ userId });
      mockCourseRepository.findOne.mockResolvedValue(null);

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('101');
    });

    it('should handle missing parameters for Initialize', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSInitialize',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('201');
    });

    it('should handle missing parameters for GetValue', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSGetValue',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('201');
    });

    it('should handle missing parameters for SetValue', async () => {
      const userId = 'user-123';
      const request: ScormApiRequestDto = {
        method: 'LMSSetValue',
        metadata: { userId },
      };

      const result = await scormApiService.processScormApiRequest(
        userId,
        request,
      );

      expect(result.result).toBe('false');
      expect(result.errorCode).toBe('201');
    });
  });
});
