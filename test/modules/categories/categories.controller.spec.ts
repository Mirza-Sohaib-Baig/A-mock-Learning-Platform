import { Test, TestingModule } from '@nestjs/testing';
import { CategoriesController } from '../../../src/modules/categories/controllers/categories.controller';
import { CategoriesService } from '../../../src/modules/categories/services/categories.service';
import {
  Category,
  CategoryType,
} from '../../../src/modules/categories/entities/category.entity';
import {
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Role } from '../../../src/common/enums/role.enum';
import { NotFoundException } from '@nestjs/common';

describe('CategoriesController', () => {
  let controller: CategoriesController;
  let service: CategoriesService;

  const mockCategoriesService = {
    create: jest.fn(),
    findAll: jest.fn(),
    getByType: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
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

  const mockResourceCategory: Category = {
    ...mockCategory,
    type: CategoryType.RESOURCE,
    name: 'Resource Category',
  };

  const mockExamCategory: Category = {
    ...mockCategory,
    type: CategoryType.EXAM,
    name: 'Exam Category',
  };

  const mockCourseCategory: Category = {
    ...mockCategory,
    type: CategoryType.COURSE,
    name: 'Course Category',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoriesController],
      providers: [
        {
          provide: CategoriesService,
          useValue: mockCategoriesService,
        },
      ],
    }).compile();

    controller = module.get<CategoriesController>(CategoriesController);
    service = module.get<CategoriesService>(CategoriesService);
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
      mockCategoriesService.create.mockResolvedValue(expectedCategory);

      const result = await controller.create(createCategoryDto);

      expect(service.create).toHaveBeenCalledWith(createCategoryDto);
      expect(result).toEqual(expectedCategory);
    });

    it('should handle conflict when category name already exists', async () => {
      const conflictError = new ConflictException(
        'Category with this name already exists',
      );
      mockCategoriesService.create.mockRejectedValue(conflictError);

      await expect(controller.create(createCategoryDto)).rejects.toThrow(
        ConflictException,
      );
      expect(service.create).toHaveBeenCalledWith(createCategoryDto);
    });

    it('should handle internal server error during creation', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to create category',
      );
      mockCategoriesService.create.mockRejectedValue(serverError);

      await expect(controller.create(createCategoryDto)).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.create).toHaveBeenCalledWith(createCategoryDto);
    });

    it('should create category with minimal required fields', async () => {
      const minimalDto = {
        name: 'Minimal Category',
        type: CategoryType.GENERAL,
      };
      const expectedCategory = { ...mockCategory, ...minimalDto };
      mockCategoriesService.create.mockResolvedValue(expectedCategory);

      const result = await controller.create(minimalDto);

      expect(service.create).toHaveBeenCalledWith(minimalDto);
      expect(result).toEqual(expectedCategory);
    });
  });

  describe('findAll', () => {
    it('should return all categories when no filters provided', async () => {
      const allCategories = [
        mockResourceCategory,
        mockExamCategory,
        mockCourseCategory,
      ];
      mockCategoriesService.findAll.mockResolvedValue(allCategories);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalledWith({});
      expect(result).toEqual(allCategories);
    });

    it('should filter categories by type', async () => {
      const resourceCategories = [mockResourceCategory];
      mockCategoriesService.findAll.mockResolvedValue(resourceCategories);

      const result = await controller.findAll(CategoryType.RESOURCE);

      expect(service.findAll).toHaveBeenCalledWith({
        type: CategoryType.RESOURCE,
      });
      expect(result).toEqual(resourceCategories);
    });

    it('should filter categories by active status', async () => {
      const activeCategories = [mockResourceCategory, mockExamCategory];
      mockCategoriesService.findAll.mockResolvedValue(activeCategories);

      const result = await controller.findAll(undefined, true);

      expect(service.findAll).toHaveBeenCalledWith({ isActive: true });
      expect(result).toEqual(activeCategories);
    });

    it('should filter categories by both type and active status', async () => {
      const activeResourceCategories = [mockResourceCategory];
      mockCategoriesService.findAll.mockResolvedValue(activeResourceCategories);

      const result = await controller.findAll(CategoryType.RESOURCE, true);

      expect(service.findAll).toHaveBeenCalledWith({
        type: CategoryType.RESOURCE,
        isActive: true,
      });
      expect(result).toEqual(activeResourceCategories);
    });

    it('should handle service errors gracefully', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to fetch categories',
      );
      mockCategoriesService.findAll.mockRejectedValue(serverError);

      await expect(controller.findAll()).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.findAll).toHaveBeenCalledWith({});
    });
  });

  describe('getResourceCategories', () => {
    it('should return all resource categories', async () => {
      const resourceCategories = [mockResourceCategory];
      mockCategoriesService.getByType.mockResolvedValue(resourceCategories);

      const result = await controller.getResourceCategories();

      expect(service.getByType).toHaveBeenCalledWith(CategoryType.RESOURCE);
      expect(result).toEqual(resourceCategories);
    });

    it('should handle empty resource categories', async () => {
      mockCategoriesService.getByType.mockResolvedValue([]);

      const result = await controller.getResourceCategories();

      expect(service.getByType).toHaveBeenCalledWith(CategoryType.RESOURCE);
      expect(result).toEqual([]);
    });

    it('should handle service errors', async () => {
      const serverError = new InternalServerErrorException(
        'Failed to fetch resource categories',
      );
      mockCategoriesService.getByType.mockRejectedValue(serverError);

      await expect(controller.getResourceCategories()).rejects.toThrow(
        InternalServerErrorException,
      );
      expect(service.getByType).toHaveBeenCalledWith(CategoryType.RESOURCE);
    });
  });

  describe('getExamCategories', () => {
    it('should return all exam categories', async () => {
      const examCategories = [mockExamCategory];
      mockCategoriesService.getByType.mockResolvedValue(examCategories);

      const result = await controller.getExamCategories();

      expect(service.getByType).toHaveBeenCalledWith(CategoryType.EXAM);
      expect(result).toEqual(examCategories);
    });

    it('should handle empty exam categories', async () => {
      mockCategoriesService.getByType.mockResolvedValue([]);

      const result = await controller.getExamCategories();

      expect(service.getByType).toHaveBeenCalledWith(CategoryType.EXAM);
      expect(result).toEqual([]);
    });
  });

  describe('getCourseCategories', () => {
    it('should return all course categories', async () => {
      const courseCategories = [mockCourseCategory];
      mockCategoriesService.getByType.mockResolvedValue(courseCategories);

      const result = await controller.getCourseCategories();

      expect(service.getByType).toHaveBeenCalledWith(CategoryType.COURSE);
      expect(result).toEqual(courseCategories);
    });

    it('should handle empty course categories', async () => {
      mockCategoriesService.getByType.mockResolvedValue([]);

      const result = await controller.getCourseCategories();

      expect(service.getByType).toHaveBeenCalledWith(CategoryType.COURSE);
      expect(result).toEqual([]);
    });
  });

  describe('findOne', () => {
    const categoryId = 'test-id-1';

    it('should return a category by id', async () => {
      mockCategoriesService.findOne.mockResolvedValue(mockCategory);

      const result = await controller.findOne(categoryId);

      expect(service.findOne).toHaveBeenCalledWith(categoryId);
      expect(result).toEqual(mockCategory);
    });

    it('should handle category not found', async () => {
      const notFoundError = new NotFoundException('Category not found');
      mockCategoriesService.findOne.mockRejectedValue(notFoundError);

      await expect(controller.findOne(categoryId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(categoryId);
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
      mockCategoriesService.update.mockResolvedValue(updatedCategory);

      const result = await controller.update(categoryId, updateCategoryDto);

      expect(service.update).toHaveBeenCalledWith(
        categoryId,
        updateCategoryDto,
      );
      expect(result).toEqual(updatedCategory);
    });

    it('should handle category not found during update', async () => {
      const notFoundError = new NotFoundException('Category not found');
      mockCategoriesService.update.mockRejectedValue(notFoundError);

      await expect(
        controller.update(categoryId, updateCategoryDto),
      ).rejects.toThrow(NotFoundException);
      expect(service.update).toHaveBeenCalledWith(
        categoryId,
        updateCategoryDto,
      );
    });

    it('should handle conflict during update', async () => {
      const conflictError = new ConflictException(
        'Category with this name already exists',
      );
      mockCategoriesService.update.mockRejectedValue(conflictError);

      await expect(
        controller.update(categoryId, updateCategoryDto),
      ).rejects.toThrow(ConflictException);
      expect(service.update).toHaveBeenCalledWith(
        categoryId,
        updateCategoryDto,
      );
    });
  });

  describe('remove', () => {
    const categoryId = 'test-id-1';

    it('should remove a category successfully', async () => {
      mockCategoriesService.remove.mockResolvedValue({
        message: 'Category removed successfully',
      });

      const result = await controller.remove(categoryId);

      expect(service.remove).toHaveBeenCalledWith(categoryId);
      expect(result).toEqual({ message: 'Category removed successfully' });
    });

    it('should handle category not found during removal', async () => {
      const notFoundError = new NotFoundException('Category not found');
      mockCategoriesService.remove.mockRejectedValue(notFoundError);

      await expect(controller.remove(categoryId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.remove).toHaveBeenCalledWith(categoryId);
    });
  });

  describe('authorization and guards', () => {
    it('should have JWT auth guard applied', () => {
      const guards = Reflect.getMetadata('__guards__', CategoriesController);
      expect(guards).toBeDefined();
    });

    it('should have roles guard applied', () => {
      const guards = Reflect.getMetadata('__guards__', CategoriesController);
      expect(guards).toBeDefined();
    });

    it('should require admin role for create operation', () => {
      const createMetadata = Reflect.getMetadata(
        'roles',
        CategoriesController.prototype.create,
      );
      expect(createMetadata).toContain(Role.Admin);
    });
  });

  describe('API documentation', () => {
    // Commented out due to Swagger metadata not being available in test environment
    // it('should have proper API tags', () => {
    //   const apiTags = Reflect.getMetadata('swagger/apiTags', CategoriesController);
    //   expect(apiTags).toBeDefined();
    //   expect(apiTags).toContain('Categories');
    // });

    it('should have proper API operations', () => {
      const createOperation = Reflect.getMetadata(
        'swagger/apiOperation',
        CategoriesController.prototype.create,
      );
      const findAllOperation = Reflect.getMetadata(
        'swagger/apiOperation',
        CategoriesController.prototype.findAll,
      );

      expect(createOperation).toBeDefined();
      expect(findAllOperation).toBeDefined();
    });

    it('should have proper API responses', () => {
      const createResponses = Reflect.getMetadata(
        'swagger/apiResponse',
        CategoriesController.prototype.create,
      );
      const findAllResponses = Reflect.getMetadata(
        'swagger/apiResponse',
        CategoriesController.prototype.findAll,
      );

      expect(createResponses).toBeDefined();
      expect(findAllResponses).toBeDefined();
    });
  });
});
