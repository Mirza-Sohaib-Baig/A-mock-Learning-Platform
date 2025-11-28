import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, In } from 'typeorm';
import { LearnerResourcesService } from '../../../../src/modules/learner/resources/services/learner-resources.service';
import { Resource } from '../../../../src/modules/resources/entities/resource.entity';
import {
  UserResourceInteraction,
  InteractionType,
} from '../../../../src/modules/learner/resources/entities/user-resource-interaction.entity';
import { User } from '../../../../src/modules/users/entities/user.entity';
import { Course } from '../../../../src/modules/courses/entities/course.entity';
import {
  Category,
  CategoryType,
} from '../../../../src/modules/categories/entities/category.entity';
import { Attachment } from '../../../../src/modules/attachments/entities/attachment.entity';
import { AttachmentsService } from '../../../../src/modules/attachments/services/attachments.service';
import { LearnerResourceResponseDto } from '../../../../src/modules/learner/resources/dto/learner-resource-response.dto';
import { CreateResourceInteractionDto } from '../../../../src/modules/learner/resources/dto/resource-interaction.dto';
import { NotFoundException } from '@nestjs/common';

describe('LearnerResourcesService', () => {
  let service: LearnerResourcesService;
  let resourceRepository: Repository<Resource>;
  let interactionRepository: Repository<UserResourceInteraction>;
  let userRepository: Repository<User>;
  let courseRepository: Repository<Course>;
  let categoryRepository: Repository<Category>;
  let attachmentRepository: Repository<Attachment>;
  let attachmentsService: AttachmentsService;

  const mockResourceRepository = {
    createQueryBuilder: jest.fn(),
    findOne: jest.fn(),
    increment: jest.fn(),
  };

  const mockInteractionRepository = {
    find: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    count: jest.fn(),
  };

  const mockUserRepository = {
    findOne: jest.fn(),
  };

  const mockCourseRepository = {
    findOne: jest.fn(),
  };

  const mockCategoryRepository = {
    find: jest.fn(),
  };

  const mockAttachmentRepository = {
    find: jest.fn(),
  };

  const mockAttachmentsService = {
    getAttachments: jest.fn(),
  };

  const mockQueryBuilder = {
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    getCount: jest.fn(),
    getMany: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        LearnerResourcesService,
        {
          provide: getRepositoryToken(Resource),
          useValue: mockResourceRepository,
        },
        {
          provide: getRepositoryToken(UserResourceInteraction),
          useValue: mockInteractionRepository,
        },
        {
          provide: getRepositoryToken(User),
          useValue: mockUserRepository,
        },
        {
          provide: getRepositoryToken(Course),
          useValue: mockCourseRepository,
        },
        {
          provide: getRepositoryToken(Category),
          useValue: mockCategoryRepository,
        },
        {
          provide: getRepositoryToken(Attachment),
          useValue: mockAttachmentRepository,
        },
        {
          provide: AttachmentsService,
          useValue: mockAttachmentsService,
        },
      ],
    }).compile();

    service = module.get<LearnerResourcesService>(LearnerResourcesService);
    resourceRepository = module.get<Repository<Resource>>(
      getRepositoryToken(Resource),
    );
    interactionRepository = module.get<Repository<UserResourceInteraction>>(
      getRepositoryToken(UserResourceInteraction),
    );
    userRepository = module.get<Repository<User>>(getRepositoryToken(User));
    courseRepository = module.get<Repository<Course>>(
      getRepositoryToken(Course),
    );
    categoryRepository = module.get<Repository<Category>>(
      getRepositoryToken(Category),
    );
    attachmentRepository = module.get<Repository<Attachment>>(
      getRepositoryToken(Attachment),
    );
    attachmentsService = module.get<AttachmentsService>(AttachmentsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return paginated resources with default parameters', async () => {
      const userId = 'user-123';
      const mockResources = [
        {
          resourceId: 'resource-1',
          title: 'Test Resource 1',
          content: 'Test content 1',
          isActive: true,
          downloadCount: 5,
          viewCount: 10,
          createdAt: new Date(),
          updatedAt: new Date(),
          category: {
            categoryId: 'cat-1',
            name: 'Test Category',
            description: 'Test desc',
          },
          course: {
            courseId: 'course-1',
            title: 'Test Course',
            publicCourseId: 'pub-1',
          },
          uploadedBy: {
            userId: 'user-1',
            firstName: 'John',
            lastName: 'Doe',
            email: 'john@test.com',
          },
        },
      ];

      mockResourceRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getMany.mockResolvedValue(mockResources);
      mockInteractionRepository.find.mockResolvedValue([]);
      mockCategoryRepository.find.mockResolvedValue([]);
      mockAttachmentRepository.find.mockResolvedValue([]);
      mockInteractionRepository.count.mockResolvedValue(0);

      const result = await service.findAll(userId);

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should apply search filter correctly', async () => {
      const userId = 'user-123';
      const search = 'test';

      mockResourceRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await service.findAll(userId, 1, 10, undefined, search);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(resource.title ILIKE :search OR resource.content ILIKE :search)',
        { search: '%test%' },
      );
    });

    it('should apply category filter correctly', async () => {
      const userId = 'user-123';
      const categoryId = 'cat-123';

      mockResourceRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await service.findAll(userId, 1, 10, categoryId);

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'resource.categoryId = :categoryId',
        { categoryId },
      );
    });

    it('should handle favorites filter correctly', async () => {
      const userId = 'user-123';

      mockResourceRepository.createQueryBuilder.mockReturnValue(
        mockQueryBuilder,
      );
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      await service.findAll(
        userId,
        1,
        10,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
      );

      expect(mockQueryBuilder.innerJoin).toHaveBeenCalledWith(
        UserResourceInteraction,
        'interaction',
        'interaction.resourceId = resource.resourceId AND interaction.userId = :userId AND interaction.interactionType = :favoriteType AND interaction.isActive = :isActive',
        { userId, favoriteType: InteractionType.FAVORITE, isActive: true },
      );
    });
  });

  describe('findOne', () => {
    it('should return a resource by ID and increment view count', async () => {
      const resourceId = 'resource-123';
      const userId = 'user-123';
      const mockResource = {
        resourceId: 'resource-123',
        title: 'Test Resource',
        content: 'Test content',
        isActive: true,
        downloadCount: 5,
        viewCount: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: {
          categoryId: 'cat-1',
          name: 'Test Category',
          description: 'Test desc',
        },
        course: {
          courseId: 'course-1',
          title: 'Test Course',
          publicCourseId: 'pub-1',
        },
        uploadedBy: {
          userId: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
        },
      };

      mockResourceRepository.findOne.mockResolvedValue(mockResource);
      mockInteractionRepository.find.mockResolvedValue([]);
      mockCategoryRepository.find.mockResolvedValue([]);
      mockAttachmentRepository.find.mockResolvedValue([]);
      mockInteractionRepository.count.mockResolvedValue(0);

      const result = await service.findOne(resourceId, userId);

      expect(mockResourceRepository.increment).toHaveBeenCalledWith(
        { resourceId },
        'viewCount',
        1,
      );
      expect(result).toBeDefined();
      expect(result.resourceId).toBe(resourceId);
    });

    it('should throw NotFoundException when resource not found', async () => {
      const resourceId = 'non-existent';
      const userId = 'user-123';

      mockResourceRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(resourceId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('toggleInteraction', () => {
    it('should create new interaction when none exists', async () => {
      const userId = 'user-123';
      const createInteractionDto: CreateResourceInteractionDto = {
        resourceId: 'resource-123',
        interactionType: InteractionType.LIKE,
      };

      const mockResource = {
        resourceId: 'resource-123',
        isActive: true,
      };

      const mockInteraction = {
        interactionId: 'interaction-123',
        userId: 'user-123',
        resourceId: 'resource-123',
        interactionType: InteractionType.LIKE,
        isActive: true,
      };

      mockResourceRepository.findOne.mockResolvedValue(mockResource);
      mockInteractionRepository.findOne.mockResolvedValue(null);
      mockInteractionRepository.create.mockReturnValue(mockInteraction);
      mockInteractionRepository.save.mockResolvedValue(mockInteraction);

      const result = await service.toggleInteraction(
        userId,
        createInteractionDto,
      );

      expect(result.message).toBe('like added successfully');
      expect(result.isActive).toBe(true);
      expect(mockInteractionRepository.create).toHaveBeenCalledWith({
        userId,
        resourceId: 'resource-123',
        interactionType: InteractionType.LIKE,
        isActive: true,
      });
    });

    it('should toggle existing interaction', async () => {
      const userId = 'user-123';
      const createInteractionDto: CreateResourceInteractionDto = {
        resourceId: 'resource-123',
        interactionType: InteractionType.LIKE,
      };

      const mockResource = {
        resourceId: 'resource-123',
        isActive: true,
      };

      const mockInteraction = {
        interactionId: 'interaction-123',
        userId: 'user-123',
        resourceId: 'resource-123',
        interactionType: InteractionType.LIKE,
        isActive: true,
      };

      mockResourceRepository.findOne.mockResolvedValue(mockResource);
      mockInteractionRepository.findOne.mockResolvedValue(mockInteraction);
      mockInteractionRepository.save.mockResolvedValue({
        ...mockInteraction,
        isActive: false,
      });

      const result = await service.toggleInteraction(
        userId,
        createInteractionDto,
      );

      expect(result.message).toBe('like removed successfully');
      expect(result.isActive).toBe(false);
    });

    it('should throw NotFoundException when resource not found', async () => {
      const userId = 'user-123';
      const createInteractionDto: CreateResourceInteractionDto = {
        resourceId: 'non-existent',
        interactionType: InteractionType.LIKE,
      };

      mockResourceRepository.findOne.mockResolvedValue(null);

      await expect(
        service.toggleInteraction(userId, createInteractionDto),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAllCategories', () => {
    it('should return active resource categories sorted by sort order', async () => {
      const mockCategories = [
        {
          categoryId: 'cat-1',
          name: 'Category 1',
          description: 'Description 1',
          color: '#FF0000',
          icon: 'icon-1',
          sortOrder: 1,
        },
        {
          categoryId: 'cat-2',
          name: 'Category 2',
          description: 'Description 2',
          color: '#00FF00',
          icon: 'icon-2',
          sortOrder: 2,
        },
      ];

      mockCategoryRepository.find.mockResolvedValue(mockCategories);

      const result = await service.getAllCategories();

      expect(mockCategoryRepository.find).toHaveBeenCalledWith({
        where: { isActive: true, type: CategoryType.RESOURCE },
        order: { sortOrder: 'ASC' },
      });
      expect(result).toHaveLength(2);
      expect(result[0].sortOrder).toBe(1);
      expect(result[1].sortOrder).toBe(2);
    });
  });

  describe('getResourceAttachments', () => {
    it('should return resource attachments with proper URLs', async () => {
      const resourceId = 'resource-123';
      const mockAttachments = [
        {
          attachmentId: 'att-1',
          originalName: 'test.pdf',
          fileName: 'test-file.pdf',
          filePath: 'uploads/resource/test-file.pdf',
          mimeType: 'application/pdf',
          fileSize: 1024,
          type: 'document',
          field: 'file',
          downloadCount: 5,
        },
      ];

      mockAttachmentRepository.find.mockResolvedValue(mockAttachments);

      const result = await service.getResourceAttachments(resourceId);

      expect(mockAttachmentRepository.find).toHaveBeenCalledWith({
        where: {
          attachableType: 'Resource',
          attachableId: resourceId,
          isActive: true,
        },
        order: { createdAt: 'ASC' },
      });
      expect(result).toHaveLength(1);
      expect(result[0].url).toContain('/api/attachments/att-1');
      expect(result[0].directUrl).toContain(
        '/api/attachments/file/test-file.pdf',
      );
      expect(result[0].staticUrl).toContain('/uploads/resource/test-file.pdf');
    });
  });

  describe('downloadResourcePackage', () => {
    it('should generate and return resource package', async () => {
      const resourceId = 'resource-123';
      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      const mockResource = {
        resourceId: 'resource-123',
        title: 'Test Resource',
        isActive: true,
        category: { name: 'Test Category' },
        course: { title: 'Test Course' },
        uploadedBy: { firstName: 'John', lastName: 'Doe' },
        content: 'Test content',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockResourceRepository.findOne.mockResolvedValue(mockResource);
      mockAttachmentsService.getAttachments.mockResolvedValue([]);

      // Mock the private methods by making them public for testing
      const generatePDFSpy = jest
        .spyOn(service as any, 'generatePDFContent')
        .mockResolvedValue(Buffer.from('test'));
      const createPackageSpy = jest
        .spyOn(service as any, 'createResourcePackage')
        .mockResolvedValue(Buffer.from('zip'));

      await service.downloadResourcePackage(resourceId, mockRes as any);

      expect(mockResourceRepository.findOne).toHaveBeenCalledWith({
        where: { resourceId, isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });
      expect(mockAttachmentsService.getAttachments).toHaveBeenCalledWith(
        'Resource',
        resourceId,
      );
      expect(generatePDFSpy).toHaveBeenCalledWith(mockResource, []);
      expect(createPackageSpy).toHaveBeenCalledWith(
        mockResource,
        Buffer.from('test'),
        [],
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'application/zip',
      );
      expect(mockRes.send).toHaveBeenCalledWith(Buffer.from('zip'));

      generatePDFSpy.mockRestore();
      createPackageSpy.mockRestore();
    });

    it('should throw NotFoundException when resource not found', async () => {
      const resourceId = 'non-existent';
      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      mockResourceRepository.findOne.mockResolvedValue(null);

      await expect(
        service.downloadResourcePackage(resourceId, mockRes as any),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('incrementDownloadCount', () => {
    it('should increment download count for resource', async () => {
      const resourceId = 'resource-123';

      await service.incrementDownloadCount(resourceId);

      expect(mockResourceRepository.increment).toHaveBeenCalledWith(
        { resourceId },
        'downloadCount',
        1,
      );
    });
  });

  describe('incrementViewCount', () => {
    it('should increment view count for resource', async () => {
      const resourceId = 'resource-123';

      await service.incrementViewCount(resourceId);

      expect(mockResourceRepository.increment).toHaveBeenCalledWith(
        { resourceId },
        'viewCount',
        1,
      );
    });
  });
});
