import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { CategoriesService } from '../services/categories.service';
import { Category, CategoryType } from '../entities/category.entity';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import {
  COURSE_PERMISSIONS,
  USER_PERMISSIONS,
} from '../../../common/constants/permissions.constants';

@ApiTags('Categories')
@Controller('categories')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@ApiBearerAuth()
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Post()
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_EDIT,
    USER_PERMISSIONS.ACCOUNT_EDIT,
  )
  @ApiOperation({ summary: 'Create a new category' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Category created successfully',
    type: Category,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Category with this name already exists',
  })
  async create(
    @Body()
    createCategoryDto: {
      name: string;
      description?: string;
      type: CategoryType;
      color?: string;
      icon?: string;
      sortOrder?: number;
    },
  ): Promise<Category> {
    return this.categoriesService.create(createCategoryDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all categories with optional filtering' })
  @ApiQuery({
    name: 'type',
    required: false,
    enum: ['resource', 'exam', 'course', 'general'],
    description: 'Filter by category type',
  })
  @ApiQuery({
    name: 'isActive',
    required: false,
    type: Boolean,
    description: 'Filter by active status',
  })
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
  @ApiOperation({ summary: 'Get all resource categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource categories retrieved successfully',
    type: [Category],
  })
  async getResourceCategories(): Promise<Category[]> {
    return this.categoriesService.getByType(CategoryType.RESOURCE);
  }

  @Get('resources')
  @ApiOperation({
    summary: 'Get all resource categories (alternative endpoint)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource categories retrieved successfully',
    type: [Category],
  })
  async getResourceCategoriesAlt(): Promise<Category[]> {
    return this.categoriesService.getByType(CategoryType.RESOURCE);
  }

  @Get('exam')
  @ApiOperation({ summary: 'Get all exam categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Exam categories retrieved successfully',
    type: [Category],
  })
  async getExamCategories(): Promise<Category[]> {
    return this.categoriesService.getByType(CategoryType.EXAM);
  }

  @Get('course')
  @ApiOperation({ summary: 'Get all course categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Course categories retrieved successfully',
    type: [Category],
  })
  async getCourseCategories(): Promise<Category[]> {
    return this.categoriesService.getByType(CategoryType.COURSE);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a category by ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Category retrieved successfully',
    type: Category,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Category not found',
  })
  async findOne(@Param('id') id: string): Promise<Category> {
    return this.categoriesService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_EDIT,
    USER_PERMISSIONS.ACCOUNT_EDIT,
  )
  @ApiOperation({ summary: 'Update a category' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Category updated successfully',
    type: Category,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Category not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Category with this name already exists',
  })
  async update(
    @Param('id') id: string,
    @Body()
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
    return this.categoriesService.update(id, updateCategoryDto);
  }

  @Delete(':id')
  @RequirePermissions(
    COURSE_PERMISSIONS.COURSE_EDIT,
    USER_PERMISSIONS.ACCOUNT_EDIT,
  )
  @ApiOperation({ summary: 'Delete a category (soft delete)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Category deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Category not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Cannot delete category that is being used by resources',
  })
  async remove(@Param('id') id: string): Promise<void> {
    return this.categoriesService.remove(id);
  }
}
