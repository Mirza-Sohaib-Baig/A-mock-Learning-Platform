import { Injectable, Logger, NotFoundException, ConflictException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Resource } from '../entities/resource.entity';
import { CreateResourceDto } from '../dto/create-resource.dto';
import { UpdateResourceDto } from '../dto/update-resource.dto';
import { ResourceResponseDto } from '../dto/resource-response.dto';
import { Category } from '../../categories/entities/category.entity';
import { AttachmentsService } from '../../attachments/services/attachments.service';

@Injectable()
export class ResourcesService {
  private readonly logger = new Logger(ResourcesService.name);

  constructor(
    @InjectRepository(Resource)
    private readonly resourceRepository: Repository<Resource>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  async create(createResourceDto: CreateResourceDto, uploadedById: string): Promise<ResourceResponseDto> {
    try {
      // Validate category exists
      const category = await this.categoryRepository.findOne({
        where: { categoryId: createResourceDto.categoryId }
      });

      if (!category) {
        throw new NotFoundException(`Category with ID ${createResourceDto.categoryId} not found`);
      }

      // Check if resource with same title exists
      const existingResource = await this.resourceRepository.findOne({
        where: { title: createResourceDto.title }
      });

      if (existingResource) {
        throw new ConflictException('Resource with this title already exists');
      }

      const resource = this.resourceRepository.create({
        ...createResourceDto,
        uploadedById,
      });

      const savedResource = await this.resourceRepository.save(resource);
      
      // Increment view count
      await this.incrementViewCount(savedResource.resourceId);

      return this.formatResourceResponse(savedResource);
    } catch (error) {
      this.logger.error(`Failed to create resource: ${error.message}`);
      throw error;
    }
  }

  async findAll(page: number = 1, limit: number = 10, categoryId?: string, search?: string): Promise<{ items: ResourceResponseDto[]; total: number }> {
    try {
      const queryBuilder = this.resourceRepository
        .createQueryBuilder('resource')
        .leftJoinAndSelect('resource.category', 'category')
        .leftJoinAndSelect('resource.course', 'course')
        .leftJoinAndSelect('resource.uploadedBy', 'uploadedBy')
        .where('resource.isActive = :isActive', { isActive: true });

      if (categoryId) {
        queryBuilder.andWhere('resource.categoryId = :categoryId', { categoryId });
      }

      if (search) {
        queryBuilder.andWhere(
          '(resource.title ILIKE :search OR resource.content ILIKE :search)',
          { search: `%${search}%` }
        );
      }

      const [resources, total] = await queryBuilder
        .orderBy('resource.createdAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const formattedResources = await Promise.all(
        resources.map(resource => this.formatResourceResponse(resource))
      );

      return {
        items: formattedResources,
        total,
      };
    } catch (error) {
      this.logger.error(`Failed to fetch resources: ${error.message}`);
      throw new InternalServerErrorException('Failed to fetch resources');
    }
  }

  async findOne(id: string): Promise<ResourceResponseDto> {
    try {
      const resource = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });

      if (!resource) {
        throw new NotFoundException(`Resource with ID ${id} not found`);
      }

      // Increment view count
      await this.incrementViewCount(id);

      return this.formatResourceResponse(resource);
    } catch (error) {
      this.logger.error(`Failed to fetch resource: ${error.message}`);
      throw error;
    }
  }

  async update(id: string, updateResourceDto: UpdateResourceDto): Promise<ResourceResponseDto> {
    try {
      const resourceToUpdate = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });

      if (!resourceToUpdate) {
        throw new NotFoundException(`Resource with ID ${id} not found`);
      }

      // Validate category if being updated
      if (updateResourceDto.categoryId) {
        const category = await this.categoryRepository.findOne({
          where: { categoryId: updateResourceDto.categoryId }
        });

        if (!category) {
          throw new NotFoundException(`Category with ID ${updateResourceDto.categoryId} not found`);
        }
      }

      // Check for title conflict if title is being updated
      if (updateResourceDto.title && updateResourceDto.title !== resourceToUpdate.title) {
        const existingResource = await this.resourceRepository.findOne({
          where: { title: updateResourceDto.title }
        });

        if (existingResource) {
          throw new ConflictException('Resource with this title already exists');
        }
      }

      Object.assign(resourceToUpdate, updateResourceDto);
      const updatedResource = await this.resourceRepository.save(resourceToUpdate);

      return this.formatResourceResponse(updatedResource);
    } catch (error) {
      this.logger.error(`Failed to update resource: ${error.message}`);
      throw error;
    }
  }

  async remove(id: string): Promise<void> {
    try {
      const resource = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
      });

      if (!resource) {
        throw new NotFoundException(`Resource with ID ${id} not found`);
      }

      resource.isActive = false;
      await this.resourceRepository.save(resource);

      this.logger.log(`Resource deleted successfully: ${id}`);
    } catch (error) {
      this.logger.error(`Failed to delete resource: ${error.message}`);
      throw error;
    }
  }

  async incrementViewCount(id: string): Promise<void> {
    try {
      await this.resourceRepository
        .createQueryBuilder()
        .update(Resource)
        .set({ viewCount: () => 'view_count + 1' })
        .where('resourceId = :id', { id })
        .execute();
    } catch (error) {
      this.logger.error(`Failed to increment view count: ${error.message}`);
    }
  }

  async incrementDownloadCount(id: string): Promise<void> {
    try {
      await this.resourceRepository
        .createQueryBuilder()
        .update(Resource)
        .set({ downloadCount: () => 'download_count + 1' })
        .where('resourceId = :id', { id })
        .execute();
    } catch (error) {
      this.logger.error(`Failed to increment download count: ${error.message}`);
    }
  }

  private async formatResourceResponse(resource: Resource): Promise<ResourceResponseDto> {
    // Fetch attachments for this resource
    let attachments: any[] = [];
    try {
      console.log('🔍 DEBUG: Fetching attachments for resource:', resource.resourceId);
      // Don't filter by field to get all attachments
      attachments = await this.attachmentsService.getAttachments('Resource', resource.resourceId);
      console.log('🔍 DEBUG: Found attachments count:', attachments.length);
    } catch (error) {
      console.error('❌ Error fetching attachments:', error.message);
      this.logger.warn(`Failed to fetch attachments for resource ${resource.resourceId}: ${error.message}`);
    }

    return {
      resourceId: resource.resourceId,
      title: resource.title,
      categoryId: resource.categoryId,
      format: resource.format,
      courseId: resource.courseId,
      uploadedById: resource.uploadedById,
      content: resource.content,
      isActive: resource.isActive,
      downloadCount: resource.downloadCount,
      viewCount: resource.viewCount,
      createdAt: resource.createdAt,
      updatedAt: resource.updatedAt,
      category: resource.category ? {
        categoryId: resource.category.categoryId,
        name: resource.category.name,
        description: resource.category.description,
        color: resource.category.color,
        icon: resource.category.icon,
      } : {
        categoryId: resource.categoryId,
        name: 'Unknown Category',
        description: 'Unknown category',
        color: '#6B7280',
        icon: 'question',
      },
      course: resource.course ? {
        courseId: resource.course.courseId,
        title: resource.course.title || 'Untitled Course',
      } : undefined,
      uploadedBy: resource.uploadedBy ? {
        userId: resource.uploadedBy.userId,
        firstName: resource.uploadedBy.firstName,
        lastName: resource.uploadedBy.lastName,
        email: resource.uploadedBy.email,
      } : {
        userId: resource.uploadedById,
        firstName: 'Unknown',
        lastName: 'User',
        email: 'unknown@example.com',
      },
      attachments: attachments.map(attachment => ({
        attachmentId: attachment.attachmentId,
        originalName: attachment.originalName,
        fileName: attachment.fileName,
        filePath: attachment.filePath,
        mimeType: attachment.mimeType,
        fileSize: attachment.fileSize,
        type: attachment.type,
        field: attachment.field,
        downloadCount: attachment.downloadCount,
        createdAt: attachment.createdAt,
        url: `http://localhost:3000/api/attachments/${attachment.attachmentId}`, // API endpoint
        directUrl: `http://localhost:3000/api/attachments/file/${attachment.fileName}`, // Direct file access
        staticUrl: `http://localhost:3000/uploads/resource/${attachment.fileName}`, // Static file access
      })),
    };
  }
} 