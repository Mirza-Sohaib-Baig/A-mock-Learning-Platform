import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ConfigService } from '@nestjs/config';
import { Repository } from 'typeorm';
import { BadRequestException, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { AiCourseGenerationService } from '../../../src/modules/courses/services/ai-course-generation.service';
import { CourseConversation } from '../../../src/modules/courses/entities/course-conversation.entity';
import { ConversationMessage } from '../../../src/modules/courses/entities/conversation-message.entity';
import { CourseContentSnapshot } from '../../../src/modules/courses/entities/course-content-snapshot.entity';
import { Course } from '../../../src/modules/courses/entities/course.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { 
  GenerateCourseContentDto, 
  ModifyCourseContentDto, 
  SaveCourseContentDto,
  DifficultyLevel,
  ModificationType
} from '../../../src/modules/courses/dto/generate-course-content.dto';
import { CoursesService } from '../../../src/modules/courses/services/courses.service';

describe('AiCourseGenerationService', () => {
  let service: AiCourseGenerationService;
  let courseConversationRepository: Repository<CourseConversation>;
  let conversationMessageRepository: Repository<ConversationMessage>;
  let courseContentSnapshotRepository: Repository<CourseContentSnapshot>;
  let courseRepository: Repository<Course>;
  let configService: ConfigService;
  let coursesService: CoursesService;

  const mockCourseConversationRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockConversationMessageRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
  };

  const mockCourseContentSnapshotRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockCourseRepository = {
    findOne: jest.fn(),
    update: jest.fn(),
  };

  const mockConfigService = {
    get: jest.fn(),
  };

  const mockCoursesService = {
    getCourseOutline: jest.fn(),
    getCourseById: jest.fn(),
    updateCourseManifest: jest.fn(),
  };

  const mockUser: User = {
    userId: 'user-123',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@example.com',
  } as User;

  const mockCourse: Course = {
    courseId: 'course-123',
    title: 'Test Course',
    description: 'Test Description',
    instructor: mockUser,
  } as Course;

  const mockGeneratedContent = {
    outline: [
      {
        section: 'Introduction',
        topics: ['Topic 1', 'Topic 2'],
        description: 'Introduction section',
      },
    ],
    learningObjectives: ['Objective 1', 'Objective 2'],
    prerequisites: ['Prerequisite 1'],
    estimatedDuration: '8 hours',
    difficultyLevel: DifficultyLevel.BEGINNER,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AiCourseGenerationService,
        {
          provide: getRepositoryToken(CourseConversation),
          useValue: mockCourseConversationRepository,
        },
        {
          provide: getRepositoryToken(ConversationMessage),
          useValue: mockConversationMessageRepository,
        },
        {
          provide: getRepositoryToken(CourseContentSnapshot),
          useValue: mockCourseContentSnapshotRepository,
        },
        {
          provide: getRepositoryToken(Course),
          useValue: mockCourseRepository,
        },
        {
          provide: ConfigService,
          useValue: mockConfigService,
        },
        {
          provide: CoursesService,
          useValue: mockCoursesService,
        },
      ],
    }).compile();

    service = module.get<AiCourseGenerationService>(AiCourseGenerationService);
    courseConversationRepository = module.get<Repository<CourseConversation>>(
      getRepositoryToken(CourseConversation),
    );
    conversationMessageRepository = module.get<Repository<ConversationMessage>>(
      getRepositoryToken(ConversationMessage),
    );
    courseContentSnapshotRepository = module.get<Repository<CourseContentSnapshot>>(
      getRepositoryToken(CourseContentSnapshot),
    );
    courseRepository = module.get<Repository<Course>>(getRepositoryToken(Course));
    configService = module.get<ConfigService>(ConfigService);
    coursesService = module.get<CoursesService>(CoursesService);

    // Mock config values
    mockConfigService.get.mockImplementation((key: string) => {
      switch (key) {
        case 'OPENAI_API_KEY':
          return 'test-api-key';
        case 'OPENAI_MODEL':
          return 'gpt-4';
        case 'OPENAI_MAX_TOKENS':
          return 4000;
        case 'OPENAI_TEMPERATURE':
          return 0.7;
        case 'AI_REQUEST_TIMEOUT_MS':
          return 60000;
        default:
          return undefined;
      }
    });

    // Mock fetch for OpenAI API calls
    global.fetch = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateCourseContent', () => {
    const generateDto: GenerateCourseContentDto = {
      courseId: 'course-123',
      userPrompt: 'Create a course about JavaScript',
    };

    const mockCourseOutline = {
      success: true,
      data: {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        manifest: {
          title: 'Test Course',
          modules: [
            {
              title: 'Module 1',
              description: 'First module',
              lessons: [
                {
                  title: 'Lesson 1',
                  description: 'First lesson',
                  files: [
                    {
                      title: 'Lecture 1',
                      type: 'lecture',
                      path: 'module-1/lesson-1/lecture.html'
                    }
                  ]
                }
              ]
            }
          ]
        }
      }
    };

    it('should generate course content successfully for course with manifest', async () => {
      // Mock course with manifest
      const courseWithManifest = { ...mockCourse, manifest: mockCourseOutline.data.manifest };
      mockCoursesService.getCourseById.mockResolvedValue(courseWithManifest);

      // Mock conversation repository
      const mockConversation = { id: 'conv-123', conversationId: 'conv-uuid' };
      mockCourseConversationRepository.create.mockReturnValue(mockConversation);
      mockCourseConversationRepository.save.mockResolvedValue(mockConversation);

      // Mock message repository
      const mockMessage = { id: 'msg-123' };
      mockConversationMessageRepository.create.mockReturnValue(mockMessage);
      mockConversationMessageRepository.save.mockResolvedValue(mockMessage);

      // Mock snapshot repository
      const mockSnapshot = { id: 'snapshot-123' };
      mockCourseContentSnapshotRepository.create.mockReturnValue(mockSnapshot);
      mockCourseContentSnapshotRepository.save.mockResolvedValue(mockSnapshot);

      // Mock OpenAI API response
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify(mockGeneratedContent),
              },
            },
          ],
          usage: {
            total_tokens: 1000,
            prompt_tokens: 500,
            completion_tokens: 500,
          },
        }),
      });

      const result = await service.generateCourseContent(generateDto, 'user-123');

      expect(result).toHaveProperty('generatedContent');
      expect(result).toHaveProperty('conversationId');
      expect(result).toHaveProperty('message');
      expect(result.generatedContent).toEqual(mockGeneratedContent);
    });

    it('should generate course content successfully for course without manifest', async () => {
      // Mock course without manifest
      const courseWithoutManifest = { ...mockCourse, manifest: null };
      mockCoursesService.getCourseById.mockResolvedValue(courseWithoutManifest);
      mockCoursesService.updateCourseManifest.mockResolvedValue(undefined);

      // Mock conversation repository
      const mockConversation = { id: 'conv-123', conversationId: 'conv-uuid' };
      mockCourseConversationRepository.create.mockReturnValue(mockConversation);
      mockCourseConversationRepository.save.mockResolvedValue(mockConversation);

      // Mock message repository
      const mockMessage = { id: 'msg-123' };
      mockConversationMessageRepository.create.mockReturnValue(mockMessage);
      mockConversationMessageRepository.save.mockResolvedValue(mockMessage);

      // Mock snapshot repository
      const mockSnapshot = { id: 'snapshot-123' };
      mockCourseContentSnapshotRepository.create.mockReturnValue(mockSnapshot);
      mockCourseContentSnapshotRepository.save.mockResolvedValue(mockSnapshot);

      // Mock OpenAI API response
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify(mockGeneratedContent),
              },
            },
          ],
          usage: {
            total_tokens: 1000,
            prompt_tokens: 500,
            completion_tokens: 500,
          },
        }),
      });

      const result = await service.generateCourseContent(generateDto, 'user-123');

      expect(mockCoursesService.getCourseById).toHaveBeenCalledWith('course-123');
      expect(mockCoursesService.updateCourseManifest).toHaveBeenCalledWith('course-123', {
        title: 'Test Course',
        modules: []
      });
      expect(result).toHaveProperty('generatedContent');
      expect(result).toHaveProperty('conversationId');
      expect(result).toHaveProperty('message');
    });

    it('should throw NotFoundException when course not found', async () => {
      mockCoursesService.getCourseById.mockResolvedValue(null);

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when user is not course instructor', async () => {
      const courseWithDifferentInstructor = {
        ...mockCourse,
        instructor: { ...mockUser, userId: 'different-user' },
      };
      mockCourseRepository.findOne.mockResolvedValue(courseWithDifferentInstructor);

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw InternalServerErrorException when OpenAI API fails', async () => {
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.create.mockReturnValue({});
      mockCourseConversationRepository.save.mockResolvedValue({});

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 500,
        json: jest.fn().mockResolvedValue({ error: { message: 'API Error' } }),
      });

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('modifyCourseContent', () => {
    const modifyDto: ModifyCourseContentDto = {
      courseId: 'course-123',
      conversationId: 'conv-uuid',
      userPrompt: 'Add more advanced topics',
      currentContent: mockGeneratedContent,
      modificationType: ModificationType.ADD_SECTION,
    };

    it('should modify course content successfully', async () => {
      // Mock conversation repository
      const mockConversation = { id: 'conv-123', conversationId: 'conv-uuid', userId: 'user-123' };
      mockCourseConversationRepository.findOne.mockResolvedValue(mockConversation);

      // Mock message repository
      const mockMessages = [
        { role: 'user', content: 'Previous message', timestamp: new Date() },
      ];
      mockConversationMessageRepository.find.mockResolvedValue(mockMessages);

      const mockMessage = { id: 'msg-123' };
      mockConversationMessageRepository.create.mockReturnValue(mockMessage);
      mockConversationMessageRepository.save.mockResolvedValue(mockMessage);

      // Mock snapshot repository
      const mockSnapshot = { id: 'snapshot-123' };
      mockCourseContentSnapshotRepository.create.mockReturnValue(mockSnapshot);
      mockCourseContentSnapshotRepository.save.mockResolvedValue(mockSnapshot);

      // Mock OpenAI API response
      const modifiedContent = {
        ...mockGeneratedContent,
        outline: [
          ...mockGeneratedContent.outline,
          {
            section: 'Advanced Topics',
            topics: ['Advanced Topic 1', 'Advanced Topic 2'],
            description: 'Advanced section',
          },
        ],
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify(modifiedContent),
              },
            },
          ],
          usage: {
            total_tokens: 1200,
            prompt_tokens: 600,
            completion_tokens: 600,
          },
        }),
      });

      const result = await service.modifyCourseContent(modifyDto, 'user-123');

      expect(result).toHaveProperty('modifiedContent');
      expect(result).toHaveProperty('changes');
      expect(result).toHaveProperty('message');
      expect(result.modifiedContent.outline).toHaveLength(2);
    });

    it('should throw NotFoundException when conversation not found', async () => {
      mockCourseConversationRepository.findOne.mockResolvedValue(null);

      await expect(service.modifyCourseContent(modifyDto, 'user-123')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw BadRequestException when user is not conversation owner', async () => {
      const conversationWithDifferentUser = {
        id: 'conv-123',
        conversationId: 'conv-uuid',
        userId: 'different-user',
      };
      mockCourseConversationRepository.findOne.mockResolvedValue(conversationWithDifferentUser);

      await expect(service.modifyCourseContent(modifyDto, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('getConversation', () => {
    it('should retrieve conversation successfully', async () => {
      const conversationId = 'conv-uuid';
      const userId = 'user-123';

      // Mock conversation repository
      const mockConversation = { id: 'conv-123', conversationId, userId, courseId: 'course-123' };
      mockCourseConversationRepository.findOne.mockResolvedValue(mockConversation);

      // Mock message repository
      const mockMessages = [
        {
          role: 'user',
          content: 'User message',
          timestamp: new Date('2024-01-15T10:30:00Z'),
        },
        {
          role: 'assistant',
          content: 'Assistant response',
          timestamp: new Date('2024-01-15T10:31:00Z'),
          contentSnapshot: mockGeneratedContent,
        },
      ];
      mockConversationMessageRepository.find.mockResolvedValue(mockMessages);

      // Mock snapshot repository
      const mockSnapshot = { content: mockGeneratedContent };
      mockCourseContentSnapshotRepository.findOne.mockResolvedValue(mockSnapshot);

      const result = await service.getConversation(conversationId, userId);

      expect(result).toHaveProperty('conversationId', conversationId);
      expect(result).toHaveProperty('courseId', 'course-123');
      expect(result).toHaveProperty('messages');
      expect(result).toHaveProperty('currentContent');
      expect(result.messages).toHaveLength(2);
      expect(result.currentContent).toEqual(mockGeneratedContent);
    });

    it('should return default content when no snapshot exists', async () => {
      const conversationId = 'conv-uuid';
      const userId = 'user-123';

      const mockConversation = { id: 'conv-123', conversationId, userId, courseId: 'course-123' };
      mockCourseConversationRepository.findOne.mockResolvedValue(mockConversation);
      mockConversationMessageRepository.find.mockResolvedValue([]);
      mockCourseContentSnapshotRepository.findOne.mockResolvedValue(null);

      const result = await service.getConversation(conversationId, userId);

      expect(result.currentContent).toEqual({
        outline: [],
        learningObjectives: [],
        prerequisites: [],
        estimatedDuration: '',
        difficultyLevel: DifficultyLevel.BEGINNER,
      });
    });
  });

  describe('saveCourseContent', () => {
    const saveDto: SaveCourseContentDto = {
      content: mockGeneratedContent,
      conversationId: 'conv-uuid',
    };

    it('should save course content successfully', async () => {
      const courseId = 'course-123';
      const userId = 'user-123';

      // Mock course repository
      mockCourseRepository.findOne.mockResolvedValue(mockCourse);

      // Mock conversation repository
      const mockConversation = { id: 'conv-123', conversationId: 'conv-uuid', userId };
      mockCourseConversationRepository.findOne.mockResolvedValue(mockConversation);

      // Mock repository updates
      mockCourseRepository.update.mockResolvedValue({ affected: 1 });
      mockCourseContentSnapshotRepository.update.mockResolvedValue({ affected: 1 });
      mockCourseConversationRepository.update.mockResolvedValue({ affected: 1 });

      const result = await service.saveCourseContent(courseId, saveDto, userId);

      expect(result).toHaveProperty('courseId', courseId);
      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('savedAt');
      expect(mockCourseRepository.update).toHaveBeenCalledWith(courseId, expect.any(Object));
      expect(mockCourseContentSnapshotRepository.update).toHaveBeenCalledWith(
        { conversationId: 'conv-uuid' },
        { isFinal: true },
      );
      expect(mockCourseConversationRepository.update).toHaveBeenCalledWith(
        { conversationId: 'conv-uuid' },
        { isActive: false },
      );
    });

    it('should throw NotFoundException when course not found', async () => {
      const courseId = 'course-123';
      const userId = 'user-123';

      mockCourseRepository.findOne.mockResolvedValue(null);

      await expect(service.saveCourseContent(courseId, saveDto, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException when conversation not found', async () => {
      const courseId = 'course-123';
      const userId = 'user-123';

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.findOne.mockResolvedValue(null);

      await expect(service.saveCourseContent(courseId, saveDto, userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('OpenAI API integration', () => {
    it('should handle rate limit errors', async () => {
      const generateDto: GenerateCourseContentDto = {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        userPrompt: 'Create a course about JavaScript',
      };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.create.mockReturnValue({});
      mockCourseConversationRepository.save.mockResolvedValue({});

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 429,
        json: jest.fn().mockResolvedValue({ error: { message: 'Rate limit exceeded' } }),
      });

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should handle authentication errors', async () => {
      const generateDto: GenerateCourseContentDto = {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        userPrompt: 'Create a course about JavaScript',
      };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.create.mockReturnValue({});
      mockCourseConversationRepository.save.mockResolvedValue({});

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: false,
        status: 401,
        json: jest.fn().mockResolvedValue({ error: { message: 'Authentication failed' } }),
      });

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should handle timeout errors', async () => {
      const generateDto: GenerateCourseContentDto = {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        userPrompt: 'Create a course about JavaScript',
      };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.create.mockReturnValue({});
      mockCourseConversationRepository.save.mockResolvedValue({});

      (global.fetch as jest.Mock).mockRejectedValue(new Error('timeout'));

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });

  describe('Content validation', () => {
    it('should validate generated content structure', async () => {
      const generateDto: GenerateCourseContentDto = {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        userPrompt: 'Create a course about JavaScript',
      };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.create.mockReturnValue({});
      mockCourseConversationRepository.save.mockResolvedValue({});

      // Mock OpenAI response with invalid content
      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: 'Invalid JSON response',
              },
            },
          ],
          usage: {
            total_tokens: 1000,
            prompt_tokens: 500,
            completion_tokens: 500,
          },
        }),
      });

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });

    it('should validate required fields in generated content', async () => {
      const generateDto: GenerateCourseContentDto = {
        courseId: 'course-123',
        title: 'Test Course',
        description: 'Test Description',
        userPrompt: 'Create a course about JavaScript',
      };

      mockCourseRepository.findOne.mockResolvedValue(mockCourse);
      mockCourseConversationRepository.create.mockReturnValue({});
      mockCourseConversationRepository.save.mockResolvedValue({});

      // Mock OpenAI response with missing required fields
      const invalidContent = {
        outline: [],
        // Missing learningObjectives, prerequisites, etc.
      };

      (global.fetch as jest.Mock).mockResolvedValue({
        ok: true,
        json: jest.fn().mockResolvedValue({
          choices: [
            {
              message: {
                content: JSON.stringify(invalidContent),
              },
            },
          ],
          usage: {
            total_tokens: 1000,
            prompt_tokens: 500,
            completion_tokens: 500,
          },
        }),
      });

      await expect(service.generateCourseContent(generateDto, 'user-123')).rejects.toThrow(
        InternalServerErrorException,
      );
    });
  });
}); 