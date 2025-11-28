import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CategoriesService } from '../../../src/modules/categories/services/categories.service';
import {
  Category,
  CategoryType,
} from '../../../src/modules/categories/entities/category.entity';
import {
  ConflictException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';

describe('CategoriesService', () => {
  let service: CategoriesService;
  let repository: Repository<Category>;

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    findOne: jest.fn(),
    createQueryBuilder: jest.fn(),
    find: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  const mockCategory: Category = {
    categoryId: 'test-id-1',
    name: 'Test Category',
    description: 'Test Description',
    type: CategoryType.RESOURCE,
    color: '#FF0000',
    icon: 'test-icon',
    sortOrder: 1,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockQueryBuilder = {
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
    getOne: jest.fn(),
    getCount: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CategoriesService,
        {
          provide: getRepositoryToken(Category),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<CategoriesService>(CategoriesService);
    repository = module.get<Repository<Category>>(getRepositoryToken(Category));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    const createCategoryDto = {
      name: 'New Category',
      description: 'New Description',
      type: CategoryType.RESOURCE,
      color: '#00FF00',
      icon: 'new-icon',
      sortOrder: 2,
    };

    it('should create a new category successfully', async () => {
      const expectedCategory = { ...mockCategory, ...createCategoryDto };
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(expectedCategory);
      mockRepository.save.mockResolvedValue(expectedCategory);

      const result = await service.create(createCategoryDto);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { name: createCategoryDto.name },
      });
      expect(repository.create).toHaveBeenCalledWith(createCategoryDto);
      expect(repository.save).toHaveBeenCalledWith(expectedCategory);
      expect(result).toEqual(expectedCategory);
    });

    it('should throw ConflictException when category name already exists', async () => {
      mockRepository.findOne.mockResolvedValue(mockCategory);

      await expect(service.create(createCategoryDto)).rejects.toThrow(
        new ConflictException('Category with this name already exists'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { name: createCategoryDto.name },
      });
      expect(repository.create).not.toHaveBeenCalled();
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should handle database errors during creation', async () => {
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(mockCategory);
      mockRepository.save.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.create(createCategoryDto)).rejects.toThrow(
        new InternalServerErrorException('Failed to create category'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { name: createCategoryDto.name },
      });
      expect(repository.create).toHaveBeenCalledWith(createCategoryDto);
      expect(repository.save).toHaveBeenCalledWith(mockCategory);
    });

    it('should create category with minimal required fields', async () => {
      const minimalDto = {
        name: 'Minimal Category',
        type: CategoryType.GENERAL,
      };
      const expectedCategory = { ...mockCategory, ...minimalDto };
      mockRepository.findOne.mockResolvedValue(null);
      mockRepository.create.mockReturnValue(expectedCategory);
      mockRepository.save.mockResolvedValue(expectedCategory);

      const result = await service.create(minimalDto);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { name: minimalDto.name },
      });
      expect(repository.create).toHaveBeenCalledWith(minimalDto);
      expect(repository.save).toHaveBeenCalledWith(expectedCategory);
      expect(result).toEqual(expectedCategory);
    });

    it('should preserve ConflictException when thrown by repository', async () => {
      const conflictError = new ConflictException('Custom conflict message');
      mockRepository.findOne.mockRejectedValue(conflictError);

      await expect(service.create(createCategoryDto)).rejects.toThrow(
        ConflictException,
      );
      expect(repository.findOne).toHaveBeenCalledWith({
        where: { name: createCategoryDto.name },
      });
    });
  });

  describe('findAll', () => {
    it('should return all categories when no filters provided', async () => {
      const allCategories = [mockCategory];
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue(allCategories);

      const result = await service.findAll();

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'category.sortOrder',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'category.name',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(allCategories);
    });

    it('should filter categories by type', async () => {
      const resourceCategories = [mockCategory];
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue(resourceCategories);

      const result = await service.findAll({ type: CategoryType.RESOURCE });

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.type = :type',
        { type: CategoryType.RESOURCE },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'category.sortOrder',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'category.name',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(resourceCategories);
    });

    it('should filter categories by active status', async () => {
      const activeCategories = [mockCategory];
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue(activeCategories);

      const result = await service.findAll({ isActive: true });

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.isActive = :isActive',
        { isActive: true },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'category.sortOrder',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'category.name',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(activeCategories);
    });

    it('should filter categories by both type and active status', async () => {
      const filteredCategories = [mockCategory];
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue(filteredCategories);

      const result = await service.findAll({
        type: CategoryType.RESOURCE,
        isActive: true,
      });

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.type = :type',
        { type: CategoryType.RESOURCE },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.isActive = :isActive',
        { isActive: true },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'category.sortOrder',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'category.name',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(filteredCategories);
    });

    it('should handle database errors during findAll', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.findAll()).rejects.toThrow(
        new InternalServerErrorException('Failed to fetch categories'),
      );

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
    });

    it('should handle empty result set', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.findAll();

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });

  describe('getByType', () => {
    it('should return categories by specific type', async () => {
      const resourceCategories = [mockCategory];
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue(resourceCategories);

      const result = await service.getByType(CategoryType.RESOURCE);

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.type = :type',
        { type: CategoryType.RESOURCE },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.isActive = :isActive',
        { isActive: true },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'category.sortOrder',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'category.name',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual(resourceCategories);
    });

    it('should handle empty result for specific type', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.getByType(CategoryType.EXAM);

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.type = :type',
        { type: CategoryType.EXAM },
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'category.isActive = :isActive',
        { isActive: true },
      );
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'category.sortOrder',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'category.name',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('should handle database errors during getByType', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.getByType(CategoryType.RESOURCE)).rejects.toThrow(
        new InternalServerErrorException('Failed to fetch categories'),
      );

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
    });
  });

  describe('findOne', () => {
    const categoryId = 'test-id-1';

    it('should return a category by id', async () => {
      mockRepository.findOne.mockResolvedValue(mockCategory);

      const result = await service.findOne(categoryId);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(result).toEqual(mockCategory);
    });

    it('should throw NotFoundException when category not found', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.findOne(categoryId)).rejects.toThrow(
        new NotFoundException('Category with ID test-id-1 not found'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
    });

    it('should handle database errors during findOne', async () => {
      mockRepository.findOne.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.findOne(categoryId)).rejects.toThrow(
        new InternalServerErrorException('Failed to fetch category'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
    });
  });

  describe('update', () => {
    const categoryId = 'test-id-1';
    const updateCategoryDto = {
      name: 'Updated Category',
      description: 'Updated Description',
    };

    it('should update a category successfully', async () => {
      const updatedCategory = { ...mockCategory, ...updateCategoryDto };
      mockRepository.findOne
        .mockResolvedValueOnce(mockCategory) // First call for finding the category to update
        .mockResolvedValueOnce(null); // Second call for checking if name conflicts (no conflict)
      mockRepository.save.mockResolvedValue(updatedCategory);

      const result = await service.update(categoryId, updateCategoryDto);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).toHaveBeenCalledWith(updatedCategory);
      expect(result).toEqual(updatedCategory);
    });

    it('should throw NotFoundException when category not found during update', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(categoryId, updateCategoryDto),
      ).rejects.toThrow(
        new NotFoundException('Category with ID test-id-1 not found'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).not.toHaveBeenCalled();
    });

    it('should handle database errors during update', async () => {
      mockRepository.findOne
        .mockResolvedValueOnce(mockCategory) // First call for finding the category to update
        .mockResolvedValueOnce(null); // Second call for checking if name conflicts (no conflict)
      mockRepository.save.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(
        service.update(categoryId, updateCategoryDto),
      ).rejects.toThrow(
        new InternalServerErrorException('Failed to update category'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining(updateCategoryDto),
      );
    });

    it('should update only provided fields', async () => {
      const partialUpdateDto = { sortOrder: 5 }; // Use a field that doesn't trigger conflict check
      const updatedCategory = { ...mockCategory, ...partialUpdateDto };
      // Reset the mock to ensure it returns the expected value
      mockRepository.findOne.mockReset();
      mockRepository.findOne.mockResolvedValue(mockCategory); // Only need one call since no name change
      mockRepository.save.mockResolvedValue(updatedCategory);

      const result = await service.update(categoryId, partialUpdateDto);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).toHaveBeenCalledWith(
        expect.objectContaining(partialUpdateDto),
      );
      expect(result).toEqual(updatedCategory);
    });
  });

  describe('remove', () => {
    const categoryId = 'test-id-1';

    it('should remove a category successfully', async () => {
      mockRepository.findOne.mockResolvedValue(mockCategory);
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.leftJoin.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.where.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockRepository.save.mockResolvedValue({
        ...mockCategory,
        isActive: false,
      });

      const result = await service.remove(categoryId);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).toHaveBeenCalledWith({
        ...mockCategory,
        isActive: false,
      });
      expect(result).toBeUndefined();
    });

    it('should throw NotFoundException when category not found during removal', async () => {
      mockRepository.findOne.mockResolvedValue(null);

      await expect(service.remove(categoryId)).rejects.toThrow(
        new NotFoundException('Category with ID test-id-1 not found'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.delete).not.toHaveBeenCalled();
    });

    it('should handle database errors during removal', async () => {
      mockRepository.findOne.mockResolvedValue(mockCategory);
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.leftJoin.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.where.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockRepository.save.mockRejectedValue(
        new Error('Database connection failed'),
      );

      await expect(service.remove(categoryId)).rejects.toThrow(
        new InternalServerErrorException('Failed to delete category'),
      );

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).toHaveBeenCalledWith({
        ...mockCategory,
        isActive: false,
      });
    });

    it('should handle case where save succeeds', async () => {
      mockRepository.findOne.mockResolvedValue(mockCategory);
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.leftJoin.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.where.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockRepository.save.mockResolvedValue({
        ...mockCategory,
        isActive: false,
      });

      const result = await service.remove(categoryId);

      expect(repository.findOne).toHaveBeenCalledWith({
        where: { categoryId },
      });
      expect(repository.save).toHaveBeenCalledWith({
        ...mockCategory,
        isActive: false,
      });
      expect(result).toBeUndefined();
    });
  });

  describe('edge cases and validation', () => {
    it('should handle undefined parameters gracefully', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.findAll({});

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('should handle null parameters gracefully', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.findAll({
        type: undefined,
        isActive: undefined,
      });

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });

    it('should handle empty string parameters', async () => {
      mockRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder);
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await service.findAll({
        type: '' as any,
        isActive: undefined,
      });

      expect(repository.createQueryBuilder).toHaveBeenCalledWith('category');
      expect(mockQueryBuilder.andWhere).not.toHaveBeenCalled();
      expect(result).toEqual([]);
    });
  });
});
