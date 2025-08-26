import {
  Controller,
  Get,
  Query,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { CategoriesService } from '../services/categories.service';
import { Category, CategoryType } from '../entities/category.entity';

@ApiTags('Public Categories')
@Controller('public/categories')
export class PublicCategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'Get all categories with optional filtering (public access)' })
  @ApiQuery({ name: 'type', required: false, enum: ['resource', 'exam', 'course', 'general'], description: 'Filter by category type' })
  @ApiQuery({ name: 'isActive', required: false, type: Boolean, description: 'Filter by active status' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Categories retrieved successfully',
    type: [Category],
  })
  async findAll(
    @Query('type') type?: CategoryType,
    @Query('isActive') isActive?: boolean,
  ): Promise<Category[]> {
    return this.categoriesService.findAll({ type, isActive });
  }

  @Get('resource')
  @ApiOperation({ summary: 'Get all resource categories (public access)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource categories retrieved successfully',
    type: [Category],
  })
  async getResourceCategories(): Promise<Category[]> {
    return this.categoriesService.getByType(CategoryType.RESOURCE);
  }

  @Get('resources')
  @ApiOperation({ summary: 'Get all resource categories (alternative endpoint, public access)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource categories retrieved successfully',
    type: [Category],
  })
  async getResourceCategoriesAlt(): Promise<Category[]> {
    return this.categoriesService.getByType(CategoryType.RESOURCE);
  }
}




