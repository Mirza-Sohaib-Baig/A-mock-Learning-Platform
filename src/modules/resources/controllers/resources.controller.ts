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
  Req,
  Res,
  HttpStatus,
  UseInterceptors,
  UploadedFile,
  InternalServerErrorException,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiBearerAuth } from '@nestjs/swagger';
import { ResourcesService } from '../services/resources.service';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { CreateResourceDto } from '../dto/create-resource.dto';
import { UpdateResourceDto } from '../dto/update-resource.dto';
import { ResourceResponseDto } from '../dto/resource-response.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { diskStorage } from 'multer';
import { extname } from 'path';

@ApiTags('Resources')
@ApiBearerAuth()
@Controller('resources')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ResourcesController {
  constructor(
    private readonly resourcesService: ResourcesService,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  @Post()
  @Roles(Role.Admin) // Temporarily commented out for testing
  @UseInterceptors(FileInterceptor('images'))
  @ApiOperation({ summary: 'Create a new resource' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Resource created successfully',
    type: ResourceResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Resource with this title already exists',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or user not found',
  })
  async create(
    @Body() createResourceDto: CreateResourceDto, 
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any
  ): Promise<ResourceResponseDto> {
    console.log('🔍 DEBUG: Create - Controller received body:', req.body);
    console.log('🔍 DEBUG: Create - Controller received DTO:', createResourceDto);
    
    // Create a proper DTO object from the request body
    const dtoData: any = {};
    
    // Extract all form fields from request body
    if (req.body.title) dtoData.title = req.body.title;
    if (req.body.categoryId) dtoData.categoryId = req.body.categoryId;
    if (req.body.format) dtoData.format = req.body.format;
    if (req.body.courseId) dtoData.courseId = req.body.courseId;
    if (req.body.content) dtoData.content = req.body.content;
    
    console.log('🔍 DEBUG: Create - Extracted DTO data:', dtoData);
    
    // First create the resource
    const resource = await this.resourcesService.create(dtoData, req.user.userId);
    
    // Then handle file upload if present
    if (file && file.buffer && file.buffer.length > 0) {
      try {
        const attachment = await this.attachmentsService.uploadAttachment({
          file,
          attachableType: 'Resource',
          attachableId: resource.resourceId,
          field: 'image',
          uploadedById: req.user.userId,
        });
        console.log('✅ Image uploaded successfully for resource:', resource.resourceId);
      } catch (error) {
        console.error('❌ Failed to upload image:', error.message);
        // Don't fail the resource creation if image upload fails
      }
    }
    
    return resource;
  }

  @Get()
  // @Roles(Role.Admin)
  @ApiOperation({ summary: 'Get all resources with pagination and filtering' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number (default: 1)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Items per page (default: 10)' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Search term for title or content' })
  @ApiQuery({ name: 'categoryId', required: false, type: String, description: 'Filter by category ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resources retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        items: {
          type: 'array',
          items: { $ref: '#/components/schemas/ResourceResponseDto' },
        },
        total: { type: 'number' },
      },
    },
  })
  async findAll(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.resourcesService.findAll(
      page || 1,
      limit || 10,
      categoryId,
      search,
    );
  }

  @Get('formats')
  @ApiOperation({ summary: 'Get all available resource formats' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Formats retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          key: { type: 'string' },
          value: { type: 'string' },
          label: { type: 'string' },
        },
      },
    },
  })
  async getFormats() {
    return [
      { key: 'ARTICLE', value: 'article', label: 'Article' },
      { key: 'VIDEO', value: 'video', label: 'Video' },
      { key: 'PDF', value: 'pdf', label: 'PDF' },

  @Get('categories')
  @ApiOperation({ summary: 'Get all resource categories' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource categories retrieved successfully',
    schema: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          categoryId: { type: 'string' },
          name: { type: 'string' },
          description: { type: 'string' },
          type: { type: 'string' },
          color: { type: 'string' },
          icon: { type: 'string' },
          sortOrder: { type: 'number' },
          isActive: { type: 'boolean' },
        },
      },
    },
  })
  async getCategories() {
    // Import the categories service or use a direct query
    // For now, let's return a simple response
    return this.resourcesService.getResourceCategories();
  }
      { key: 'DOCUMENT', value: 'document', label: 'Document' },
      { key: 'IMAGE', value: 'image', label: 'Image' },
      { key: 'AUDIO', value: 'audio', label: 'Audio' },
      { key: 'LINK', value: 'link', label: 'Link' },
      { key: 'OTHER', value: 'other', label: 'Other' },
    ];
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a resource by ID' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource retrieved successfully',
    type: ResourceResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async findOne(@Param('id') id: string): Promise<ResourceResponseDto> {
    return this.resourcesService.findOne(id);
  }

  @Patch(':id')
  @Roles(Role.Admin, Role.Editor)
  @UseInterceptors(FileInterceptor('images'))
  @ApiOperation({ summary: 'Update a resource' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource updated successfully',
    type: ResourceResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  @ApiResponse({
    status: HttpStatus.CONFLICT,
    description: 'Resource with this title already exists',
  })
  async update(
    @Param('id') id: string,
    @Body() updateResourceDto: UpdateResourceDto,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any
  ): Promise<ResourceResponseDto> {
    console.log('🔍 DEBUG: Controller received body:', req.body);
    console.log('🔍 DEBUG: Controller received DTO:', updateResourceDto);
    
    // Create a proper DTO object from the request body
    const dtoData: any = {};
    
    // Extract all form fields from request body
    if (req.body.title) dtoData.title = req.body.title;
    if (req.body.categoryId) dtoData.categoryId = req.body.categoryId;
    if (req.body.format) dtoData.format = req.body.format;
    if (req.body.courseId) dtoData.courseId = req.body.courseId;
    if (req.body.content) dtoData.content = req.body.content;
    
    console.log('🔍 DEBUG: Extracted DTO data:', dtoData);
    console.log('🔍 DEBUG: categoryId from form:', dtoData.categoryId);
    
    // First update the resource
    const resource = await this.resourcesService.update(id, dtoData);
    
    // Then handle file upload if present
    if (file && file.buffer && file.buffer.length > 0) {
      try {
        // Delete existing image attachment if any
        const existingAttachments = await this.attachmentsService.getAttachments('Resource', id);
        const existingImage = existingAttachments.find(att => att.field === 'image');
        if (existingImage) {
          await this.attachmentsService.deleteAttachment(existingImage.attachmentId);
        }
        
        // Upload new image
        const attachment = await this.attachmentsService.uploadAttachment({
          file,
          attachableType: 'Resource',
          attachableId: id,
          field: 'image',
          uploadedById: req.user.userId,
        });
        console.log('✅ Image updated successfully for resource:', id);
      } catch (error) {
        console.error('❌ Failed to update image:', error.message);
        // Don't fail the resource update if image upload fails
      }
    }
    
    return resource;
  }

  @Delete(':id')
  @Roles(Role.Admin, Role.Editor)
  @ApiOperation({ summary: 'Delete a resource (soft delete)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource deleted successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async remove(@Param('id') id: string): Promise<void> {
    return this.resourcesService.remove(id);
  }

  @Post(':id/download')
  @ApiOperation({ summary: 'Increment download count for a resource' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Download count incremented successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async incrementDownloadCount(@Param('id') id: string): Promise<void> {
    return this.resourcesService.incrementDownloadCount(id);
  }

  @Get(':id/download-package')
  @ApiOperation({ summary: 'Download complete resource package (PDF + Attachments as ZIP)' })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource package downloaded successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async downloadResourcePackage(@Param('id') id: string, @Res() res: Response): Promise<void> {
    return this.resourcesService.downloadResourcePackage(id, res);
  }
} 