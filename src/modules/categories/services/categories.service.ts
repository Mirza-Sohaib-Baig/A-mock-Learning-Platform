import {
  Injectable,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Category, CategoryType } from '../entities/category.entity';

@Injectable()
export class CategoriesService {
  private readonly logger = new Logger(CategoriesService.name);

  constructor(
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async create(createCategoryDto: {
    name: string;
    description?: string;
    type: CategoryType;
    color?: string;
    icon?: string;
    sortOrder?: number;
  }): Promise<Category> {
    try {
      // Check if category with same name already exists
      const existingCategory = await this.categoryRepository.findOne({
        where: { name: createCategoryDto.name },
      });

      if (existingCategory) {
        throw new ConflictException('Category with this name already exists');
      }

      const category = this.categoryRepository.create(createCategoryDto);
      return await this.categoryRepository.save(category);
    } catch (error) {
      this.logger.error(
        `Failed to create category: ${error.message}`,
        error.stack,
      );
      if (error instanceof ConflictException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create category');
    }
  }

  async findAll(
    params: {
      type?: CategoryType;
      isActive?: boolean;
    } = {},
  ): Promise<Category[]> {
    try {
      const queryBuilder =
        this.categoryRepository.createQueryBuilder('category');

      if (params.type) {
        queryBuilder.andWhere('category.type = :type', { type: params.type });
      }

      if (params.isActive !== undefined) {
        queryBuilder.andWhere('category.isActive = :isActive', {
          isActive: params.isActive,
        });
      }

      return await queryBuilder
        .orderBy('category.sortOrder', 'ASC')
        .addOrderBy('category.name', 'ASC')
        .getMany();
    } catch (error) {
      this.logger.error(
        `Failed to fetch categories: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to fetch categories');
    }
  }

  async findOne(categoryId: string): Promise<Category> {
    try {
      const category = await this.categoryRepository.findOne({
        where: { categoryId },
      });

      if (!category) {
        throw new NotFoundException(`Category with ID ${categoryId} not found`);
      }

      return category;
    } catch (error) {
      this.logger.error(
        `Failed to fetch category: ${error.message}`,
        error.stack,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to fetch category');
    }
  }

  async update(
    categoryId: string,
    updateCategoryDto: {
      name?: string;
      description?: string;
      type?: CategoryType;
      color?: string;
      icon?: string;
      sortOrder?: number;
      isActive?: boolean;
    },
  ): Promise<Category> {
    try {
      const category = await this.findOne(categoryId);

      // Check if name is being updated and if it conflicts with existing category
      if (updateCategoryDto.name && updateCategoryDto.name !== category.name) {
        const existingCategory = await this.categoryRepository.findOne({
          where: { name: updateCategoryDto.name },
        });

        if (existingCategory) {
          throw new ConflictException('Category with this name already exists');
        }
      }

      Object.assign(category, updateCategoryDto);
      return await this.categoryRepository.save(category);
    } catch (error) {
      this.logger.error(
        `Failed to update category: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to update category');
    }
  }

  async remove(categoryId: string): Promise<void> {
    try {
      const category = await this.findOne(categoryId);

      // Check if category is being used by any resources
      const resourceCount = await this.categoryRepository
        .createQueryBuilder('category')
        .leftJoin('category.resources', 'resource')
        .where('category.categoryId = :categoryId', { categoryId })
        .getCount();

      if (resourceCount > 0) {
        throw new ConflictException(
          'Cannot delete category that is being used by resources',
        );
      }

      // Soft delete by setting isActive to false
      category.isActive = false;
      await this.categoryRepository.save(category);
    } catch (error) {
      this.logger.error(
        `Failed to delete category: ${error.message}`,
        error.stack,
      );
      if (
        error instanceof ConflictException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to delete category');
    }
  }

  async getByType(type: CategoryType): Promise<Category[]> {
    return this.findAll({ type, isActive: true });
  }
}
