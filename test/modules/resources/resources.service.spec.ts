import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { ResourcesService } from '../../../src/modules/resources/services/resources.service';
import { Resource, ResourceFormat } from '../../../src/modules/resources/entities/resource.entity';
import { CreateResourceDto } from '../../../src/modules/resources/dto/create-resource.dto';
import { UpdateResourceDto } from '../../../src/modules/resources/dto/update-resource.dto';
import { Category } from '../../../src/modules/categories/entities/category.entity';
import { AttachmentsService } from '../../../src/modules/attachments/services/attachments.service';
import { DataSource } from 'typeorm';

describe('ResourcesService', () => {
  let service: ResourcesService;
  let resourceRepository: Repository<Resource>;

  const mockResourceRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    count: jest.fn(),
    remove: jest.fn(),
    query: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockResource: Resource = {
    resourceId: 'resource-1',
    title: 'Test Resource',
    content: 'Test content',
    format: ResourceFormat.PDF,
    isActive: true,
    downloadCount: 0,
    viewCount: 0,
    categoryId: 'category-1',
    courseId: 'course-1',
    uploadedById: 'user-1',
    createdAt: new Date(),
    updatedAt: new Date(),
    category: {} as any,
    course: {} as any,
    uploadedBy: {} as any,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ResourcesService,
        {
          provide: getRepositoryToken(Resource),
          useValue: mockResourceRepository,
        },
        {
          provide: getRepositoryToken(Category),
          useValue: {
            findOne: jest.fn().mockResolvedValue({
              categoryId: 'category-1',
              name: 'Test Category',
            }),
          },
        },
        {
          provide: AttachmentsService,
          useValue: {
            findAttachmentsByResourceId: jest.fn().mockResolvedValue([]),
          },
        },
        {
          provide: DataSource,
          useValue: {
            createQueryRunner: jest.fn().mockReturnValue({
              connect: jest.fn(),
              startTransaction: jest.fn(),
              commitTransaction: jest.fn(),
              rollbackTransaction: jest.fn(),
              release: jest.fn(),
            }),
          },
        },
      ],
    }).compile();

    service = module.get<ResourcesService>(ResourcesService);
    resourceRepository = module.get<Repository<Resource>>(getRepositoryToken(Resource));
    
    // Reset the createQueryBuilder mock before each test
    mockResourceRepository.createQueryBuilder.mockReset();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createResourceDto: CreateResourceDto = {
      title: 'Test Resource',
      content: 'Test content',
      format: ResourceFormat.PDF,
      categoryId: 'category-1',
      courseId: 'course-1',
    };

    it('should create a resource successfully', async () => {
      const createdResource = { ...mockResource };
      mockResourceRepository.create.mockReturnValue(createdResource);
      mockResourceRepository.save.mockResolvedValue(createdResource);

      const result = await service.create(createResourceDto, 'user-1');

      expect(mockResourceRepository.create).toHaveBeenCalledWith({
        ...createResourceDto,
        uploadedById: 'user-1',
      });
      expect(mockResourceRepository.save).toHaveBeenCalledWith(createdResource);
      // The result will be formatted by the service, so we check for the expected structure
      expect(result).toHaveProperty('resourceId', 'resource-1');
      expect(result).toHaveProperty('title', 'Test Resource');
    });
  });

  describe('findAll', () => {
    it('should return resources with pagination', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockResource], 1]),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      const result = await service.findAll(1, 10);

      expect(mockResourceRepository.createQueryBuilder).toHaveBeenCalledWith('resource');
      expect(result).toEqual({
        items: expect.any(Array),
        total: 1,
      });
    });

    it('should apply search filter', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockResource], 1]),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.findAll(1, 10, undefined, 'test');

      expect(mockResourceRepository.createQueryBuilder).toHaveBeenCalledWith('resource');
    });

    it('should apply category filter', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[mockResource], 1]),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.findAll(1, 10, 'category-1');

      expect(mockResourceRepository.createQueryBuilder).toHaveBeenCalledWith('resource');
    });
  });

  describe('findOne', () => {
    it('should return a resource when found', async () => {
      mockResourceRepository.findOne.mockResolvedValue(mockResource);

      const result = await service.findOne('resource-1');

      expect(mockResourceRepository.findOne).toHaveBeenCalledWith({
        where: { resourceId: 'resource-1', isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });
      // The result will be formatted by the service, so we check for the expected structure
      expect(result).toHaveProperty('resourceId', 'resource-1');
      expect(result).toHaveProperty('title', 'Test Resource');
    });

    it('should throw NotFoundException when resource not found', async () => {
      mockResourceRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        new NotFoundException('Resource with ID non-existent not found')
      );
    });
  });

  describe('update', () => {
    const updateResourceDto: UpdateResourceDto = {
      title: 'Updated Resource',
      content: 'Updated content',
    };

    it('should update a resource successfully', async () => {
      const existingResource = { ...mockResource, title: 'Old Title' };
      const updatedResource = { ...existingResource, ...updateResourceDto };
      
      // Mock the createQueryBuilder for the update operation
      const mockUpdateQueryBuilder = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 1 }),
      };
      
      mockResourceRepository.findOne
        .mockResolvedValueOnce(existingResource) // First call for finding the resource
        .mockResolvedValueOnce(null) // Second call for title conflict check
        .mockResolvedValueOnce(updatedResource); // Third call for final resource lookup
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockUpdateQueryBuilder);
      mockResourceRepository.query.mockResolvedValue([{ resource_id: 'resource-1', is_active: true }]);

      const result = await service.update('resource-1', updateResourceDto);

      expect(mockResourceRepository.findOne).toHaveBeenCalledTimes(3);
      expect(result).toBeDefined();
    });

    it('should throw NotFoundException when resource not found', async () => {
      mockResourceRepository.findOne.mockResolvedValue(null);

      await expect(service.update('non-existent', updateResourceDto)).rejects.toThrow(
        new NotFoundException('Resource with ID non-existent not found')
      );
    });
  });

  describe('remove', () => {
    it('should remove a resource successfully', async () => {
      mockResourceRepository.findOne.mockResolvedValue(mockResource);
      mockResourceRepository.save.mockResolvedValue({ ...mockResource, isActive: false });

      await service.remove('resource-1');

      expect(resourceRepository.findOne).toHaveBeenCalledWith({
        where: { resourceId: 'resource-1', isActive: true },
      });
      expect(resourceRepository.save).toHaveBeenCalledWith({
        ...mockResource,
        isActive: false,
      });
    });

    it('should throw NotFoundException when resource not found', async () => {
      mockResourceRepository.findOne.mockResolvedValue(null);

      await expect(service.remove('non-existent')).rejects.toThrow(
        new NotFoundException('Resource with ID non-existent not found')
      );
    });
  });

  describe('incrementViewCount', () => {
    it('should increment view count successfully', async () => {
      const mockQueryBuilder = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 1 }),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.incrementViewCount('resource-1');

      expect(mockResourceRepository.createQueryBuilder).toHaveBeenCalled();
      expect(mockQueryBuilder.update).toHaveBeenCalledWith(Resource);
      expect(mockQueryBuilder.set).toHaveBeenCalledWith({ viewCount: expect.any(Function) });
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('resourceId = :id', { id: 'resource-1' });
    });

    it('should handle when no rows are affected', async () => {
      const mockQueryBuilder = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      // The service doesn't throw an error, it just logs and continues
      await expect(service.incrementViewCount('non-existent')).resolves.toBeUndefined();
    });
  });

  describe('incrementDownloadCount', () => {
    it('should increment download count successfully', async () => {
      const mockQueryBuilder = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 1 }),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      await service.incrementDownloadCount('resource-1');

      expect(mockResourceRepository.createQueryBuilder).toHaveBeenCalled();
      expect(mockQueryBuilder.update).toHaveBeenCalledWith(Resource);
      expect(mockQueryBuilder.set).toHaveBeenCalledWith({ downloadCount: expect.any(Function) });
      expect(mockQueryBuilder.where).toHaveBeenCalledWith('resourceId = :id', { id: 'resource-1' });
    });

    it('should handle when no rows are affected', async () => {
      const mockQueryBuilder = {
        update: jest.fn().mockReturnThis(),
        set: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }),
      };
      
      mockResourceRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);

      // The service doesn't throw an error, it just logs and continues
      await expect(service.incrementDownloadCount('non-existent')).resolves.toBeUndefined();
    });
  });
});
