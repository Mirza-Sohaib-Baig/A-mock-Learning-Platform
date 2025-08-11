import { Test, TestingModule } from '@nestjs/testing';
import { LearnerResourcesController } from '../../../../src/modules/learner/resources/controllers/learner-resources.controller';
import { LearnerResourcesService } from '../../../../src/modules/learner/resources/services/learner-resources.service';
import { LearnerResourceResponseDto } from '../../../../src/modules/learner/resources/dto/learner-resource-response.dto';
import { CreateResourceInteractionDto } from '../../../../src/modules/learner/resources/dto/resource-interaction.dto';
import { NotFoundException } from '@nestjs/common';
import { ResourceFormat } from '../../../../src/modules/resources/entities/resource.entity';

describe('LearnerResourcesController', () => {
  let controller: LearnerResourcesController;
  let service: LearnerResourcesService;

  const mockLearnerResourcesService = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    toggleInteraction: jest.fn(),
    getAllCategories: jest.fn(),
    incrementDownloadCount: jest.fn(),
    downloadResourcePackage: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [LearnerResourcesController],
      providers: [
        {
          provide: LearnerResourcesService,
          useValue: mockLearnerResourcesService,
        },
      ],
    }).compile();

    controller = module.get<LearnerResourcesController>(LearnerResourcesController);
    service = module.get<LearnerResourcesService>(LearnerResourcesService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('findAll', () => {
    it('should return paginated resources with default parameters', async () => {
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResponse = {
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      };

      mockLearnerResourcesService.findAll.mockResolvedValue(mockResponse);

      const result = await controller.findAll(mockReq, 1, 10);

      expect(service.findAll).toHaveBeenCalledWith(
        userId,
        1,
        10,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined
      );
      expect(result).toEqual(mockResponse);
    });

    it('should apply search filter correctly', async () => {
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const search = 'test';
      const mockResponse = {
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      };

      mockLearnerResourcesService.findAll.mockResolvedValue(mockResponse);

      await controller.findAll(mockReq, 1, 10, search);

      expect(service.findAll).toHaveBeenCalledWith(
        userId,
        1,
        10,
        undefined,
        search,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined
      );
    });

    it('should apply category filter', async () => {
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const categoryId = 'category-1';
      const mockResponse = {
        items: [],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      mockLearnerResourcesService.findAll.mockResolvedValue(mockResponse);

      await controller.findAll(mockReq, 1, 10, undefined, categoryId);

      expect(service.findAll).toHaveBeenCalledWith(
        userId,
        1,
        10,
        categoryId,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined
      );
    });

    it('should handle favorites filter correctly', async () => {
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResponse = {
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      };

      mockLearnerResourcesService.findAll.mockResolvedValue(mockResponse);

      await controller.getFavorites(mockReq, 1, 10);

      expect(service.findAll).toHaveBeenCalledWith(
        userId,
        1,
        10,
        undefined,
        undefined,
        undefined,
        undefined,
        true,
        undefined,
        undefined
      );
    });
  });

  describe('getFormats', () => {
    it('should return all available resource formats', async () => {
      const result = await controller.getFormats();

      expect(result).toEqual([
        { key: 'ARTICLE', value: 'article', label: 'Article' },
        { key: 'VIDEO', value: 'video', label: 'Video' },
        { key: 'PDF', value: 'pdf', label: 'PDF' },
        { key: 'DOCUMENT', value: 'document', label: 'Document' },
        { key: 'IMAGE', value: 'image', label: 'Image' },
        { key: 'AUDIO', value: 'audio', label: 'Audio' },
        { key: 'LINK', value: 'link', label: 'Link' },
        { key: 'OTHER', value: 'other', label: 'Other' },
      ]);
    });
  });

  describe('getCategories', () => {
    it('should return all available resource categories', async () => {
      const mockCategories = [
        {
          categoryId: 'cat-1',
          name: 'Category 1',
          description: 'Description 1',
          color: '#FF0000',
          icon: 'icon-1',
          sortOrder: 1,
        },
      ];

      mockLearnerResourcesService.getAllCategories.mockResolvedValue(mockCategories);

      const result = await controller.getCategories();

      expect(service.getAllCategories).toHaveBeenCalled();
      expect(result).toEqual(mockCategories);
    });
  });

  describe('findOne', () => {
    it('should return a resource by ID', async () => {
      const resourceId = 'resource-123';
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResource: LearnerResourceResponseDto = {
        resourceId: 'resource-123',
        title: 'Test Resource',
        format: ResourceFormat.PDF,
        content: 'Test content',
        isActive: true,
        downloadCount: 5,
        viewCount: 10,
        createdAt: new Date(),
        updatedAt: new Date(),
        category: {
          categoryId: 'cat-1',
          name: 'Test Category',
          description: 'Test description',
        },
        course: null,
        uploadedBy: {
          userId: 'user-1',
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
        },
        userInteractions: {
          isFavorited: false,
          isLiked: false,
          isDisliked: false,
        },
        isEnrolledInCourse: null,
        statistics: {
          totalLikes: 0,
          totalDislikes: 0,
          totalFavorites: 0,
        },
        attachments: [],
      };

      mockLearnerResourcesService.findOne.mockResolvedValue(mockResource);

      const result = await controller.findOne(resourceId, mockReq);

      expect(service.findOne).toHaveBeenCalledWith(resourceId, userId);
      expect(result).toEqual(mockResource);
    });
  });

  describe('toggleInteraction', () => {
    it('should toggle user interaction with a resource', async () => {
      const resourceId = 'resource-123';
      const interactionType = 'like';
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResponse = {
        message: 'like added successfully',
        isActive: true,
      };

      mockLearnerResourcesService.toggleInteraction.mockResolvedValue(mockResponse);

      const result = await controller.toggleInteraction(resourceId, interactionType, mockReq);

      expect(service.toggleInteraction).toHaveBeenCalledWith(userId, {
        resourceId,
        interactionType: 'like',
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('likeResource', () => {
    it('should like a resource', async () => {
      const resourceId = 'resource-123';
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResponse = {
        message: 'like added successfully',
        isActive: true,
      };

      mockLearnerResourcesService.toggleInteraction.mockResolvedValue(mockResponse);

      const result = await controller.likeResource(resourceId, mockReq);

      expect(service.toggleInteraction).toHaveBeenCalledWith(userId, {
        resourceId,
        interactionType: 'like',
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('dislikeResource', () => {
    it('should dislike a resource', async () => {
      const resourceId = 'resource-123';
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResponse = {
        message: 'dislike added successfully',
        isActive: true,
      };

      mockLearnerResourcesService.toggleInteraction.mockResolvedValue(mockResponse);

      const result = await controller.dislikeResource(resourceId, mockReq);

      expect(service.toggleInteraction).toHaveBeenCalledWith(userId, {
        resourceId,
        interactionType: 'dislike',
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('favoriteResource', () => {
    it('should favorite a resource', async () => {
      const resourceId = 'resource-123';
      const userId = 'user-123';
      const mockReq = { user: { userId } };
      const mockResponse = {
        message: 'favorite added successfully',
        isActive: true,
      };

      mockLearnerResourcesService.toggleInteraction.mockResolvedValue(mockResponse);

      const result = await controller.favoriteResource(resourceId, mockReq);

      expect(service.toggleInteraction).toHaveBeenCalledWith(userId, {
        resourceId,
        interactionType: 'favorite',
      });
      expect(result).toEqual(mockResponse);
    });
  });

  describe('incrementDownloadCount', () => {
    it('should increment download count for a resource', async () => {
      const resourceId = 'resource-123';

      mockLearnerResourcesService.incrementDownloadCount.mockResolvedValue(undefined);

      await controller.incrementDownloadCount(resourceId);

      expect(service.incrementDownloadCount).toHaveBeenCalledWith(resourceId);
    });
  });

  describe('downloadResourcePackage', () => {
    it('should download complete resource package', async () => {
      const resourceId = 'resource-123';
      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      mockLearnerResourcesService.downloadResourcePackage.mockResolvedValue(undefined);

      await controller.downloadResourcePackage(resourceId, mockRes as any);

      expect(service.downloadResourcePackage).toHaveBeenCalledWith(resourceId, mockRes);
    });
  });

  describe('error handling', () => {
    it('should handle service errors properly', async () => {
      const resourceId = 'resource-123';
      const userId = 'user-123';
      const mockReq = { user: { userId } };

      mockLearnerResourcesService.findOne.mockRejectedValue(new NotFoundException('Resource not found'));

      await expect(controller.findOne(resourceId, mockReq)).rejects.toThrow(NotFoundException);
    });
  });
});
