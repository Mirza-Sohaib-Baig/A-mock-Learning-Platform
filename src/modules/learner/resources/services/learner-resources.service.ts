import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder, In } from 'typeorm';
import { Resource } from '../../../resources/entities/resource.entity';
import {
  UserResourceInteraction,
  InteractionType,
} from '../entities/user-resource-interaction.entity';
import { User } from '../../../users/entities/user.entity';
import { Course } from '../../../courses/entities/course.entity';
import { CourseProgress } from '../entities/course-progress.entity';
import {
  Category,
  CategoryType,
} from '../../../categories/entities/category.entity';
import { Attachment } from '../../../attachments/entities/attachment.entity';
import { LearnerResourceResponseDto } from '../dto/learner-resource-response.dto';
import { CreateResourceInteractionDto } from '../dto/resource-interaction.dto';
import { AttachmentsService } from '../../../attachments/services/attachments.service';
import { SpacesService } from '../../../courses/services/spaces.service';
import { Response } from 'express';
import { ResourceFormat } from '../../../resources/entities/resource.entity';

@Injectable()
export class LearnerResourcesService {
  private readonly logger = new Logger(LearnerResourcesService.name);
  constructor(
    @InjectRepository(Resource)
    private readonly resourceRepository: Repository<Resource>,
    @InjectRepository(UserResourceInteraction)
    private readonly interactionRepository: Repository<UserResourceInteraction>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Attachment)
    private readonly attachmentRepository: Repository<Attachment>,
    @InjectRepository(CourseProgress)
    private readonly courseProgressRepository: Repository<CourseProgress>,
    private readonly attachmentsService: AttachmentsService,
    private readonly spacesService: SpacesService,
  ) {}

  async findAll(
    userId: string,
    page: number = 1,
    limit: number = 10,
    categoryId?: string,
    search?: string,
    format?: string,
    courseId?: string,
    showFavoritesOnly: boolean = false,
    sortBy?: string,
    sortOrder?: string,
  ): Promise<{
    items: LearnerResourceResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const queryBuilder = this.resourceRepository
      .createQueryBuilder('resource')
      .select([
        'resource.resourceId',
        'resource.title',
        'resource.categoryId',
        'resource.format',
        'resource.courseId',
        'resource.uploadedById',
        'resource.content',
        'resource.isActive',
        'resource.downloadCount',
        'resource.viewCount',
        'resource.createdAt',
        'resource.updatedAt',
        'resource.bucketUrl', // Explicitly select this
        'resource.fileKey', // Explicitly select this
      ])
      .leftJoinAndSelect('resource.category', 'category')
      .leftJoinAndSelect('resource.course', 'course')
      .leftJoinAndSelect('resource.uploadedBy', 'uploadedBy')
      .where('resource.isActive = :isActive', { isActive: true });

    // Apply filters
    if (categoryId) {
      queryBuilder.andWhere('resource.categoryId = :categoryId', {
        categoryId,
      });
    }

    if (search) {
      queryBuilder.andWhere(
        '(resource.title ILIKE :search OR resource.content ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    if (format) {
      queryBuilder.andWhere('resource.format = :format', { format });
    }

    if (courseId) {
      queryBuilder.andWhere('resource.courseId = :courseId', { courseId });
    }

    // Handle favorites filter
    if (showFavoritesOnly) {
      queryBuilder.innerJoin(
        UserResourceInteraction,
        'interaction',
        'interaction.resourceId = resource.resourceId AND interaction.userId = :userId AND interaction.interactionType = :favoriteType AND interaction.isActive = :isActive',
        { userId, favoriteType: InteractionType.FAVORITE, isActive: true },
      );
    }

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply sorting
    const validSortFields = [
      'title',
      'createdAt',
      'updatedAt',
      'downloadCount',
      'viewCount',
    ];
    const validSortOrders = ['asc', 'desc'];

    if (sortBy && validSortFields.includes(sortBy)) {
      const order =
        sortOrder && validSortOrders.includes(sortOrder.toLowerCase())
          ? sortOrder.toUpperCase()
          : 'DESC';
      queryBuilder.orderBy(`resource.${sortBy}`, order as any);
    } else {
      queryBuilder.orderBy('resource.createdAt', 'DESC');
    }

    // Apply pagination
    const offset = (page - 1) * limit;
    queryBuilder.skip(offset).take(limit);

    const resources = await queryBuilder.getMany();

    // If no resources found, return empty result
    if (resources.length === 0) {
      return {
        items: [],
        total: 0,
        page,
        limit,
        totalPages: 0,
      };
    }

    // Get user interactions for all resources
    const resourceIds = resources.map((r) => r.resourceId);
    const userInteractions = await this.getUserInteractions(
      userId,
      resourceIds,
    );

    // Get course enrollment status for the user
    const userEnrolledCourses = await this.getUserEnrolledCourses(userId);

    // Transform to response DTOs
    const items = await Promise.all(
      resources.map((resource) =>
        this.transformToLearnerResponse(
          resource,
          userInteractions[resource.resourceId] || {},
          userEnrolledCourses,
        ),
      ),
    );

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(
    resourceId: string,
    userId: string,
  ): Promise<LearnerResourceResponseDto> {
    const resource = await this.resourceRepository.findOne({
      where: { resourceId, isActive: true },
      relations: ['category', 'course', 'uploadedBy'],
      select: {
        resourceId: true,
        title: true,
        categoryId: true,
        format: true,
        courseId: true,
        uploadedById: true,
        content: true,
        isActive: true,
        downloadCount: true,
        viewCount: true,
        createdAt: true,
        updatedAt: true,
        bucketUrl: true, // Explicitly select this
        fileKey: true, // Explicitly select this
      },
    });

    if (!resource) {
      throw new NotFoundException('Resource not found');
    }

    // Increment view count
    await this.incrementViewCount(resourceId);

    // Get user interactions
    const userInteractions = await this.getUserInteractions(userId, [
      resourceId,
    ]);

    // Get course enrollment status
    const userEnrolledCourses = await this.getUserEnrolledCourses(userId);

    return this.transformToLearnerResponse(
      resource,
      userInteractions[resourceId] || {},
      userEnrolledCourses,
    );
  }

  /**
   * Get a file from a resource's DigitalOcean Spaces bucket
   * This allows server-side fetching to avoid CORS issues
   */
  async getResourceFile(
    resourceId: string,
    filePath: string,
  ): Promise<{ content: string; contentType: string; size: number }> {
    // First, verify the resource exists
    const resource = await this.resourceRepository.findOne({
      where: { resourceId, isActive: true },
      select: ['resourceId', 'bucketUrl', 'fileKey'],
    });

    if (!resource) {
      throw new NotFoundException('Resource not found');
    }

    // Determine bucket name
    const bucketName =
      (resource.bucketUrl &&
        this.spacesService.extractBucketNameFromUrl(resource.bucketUrl)) ||
      process.env.RESOURCES_BUCKET_NAME ||
      'stellar-resources';

    // Extract file key from filePath
    // filePath can be:
    // 1. A full DigitalOcean Spaces URL: https://bucket.nyc3.digitaloceanspaces.com/path/to/file.json
    // 2. A path with bucket prefix: stellar-resources/resources/resourceId/file.json
    // 3. A relative path: resources/resourceId/file.json
    // 4. Just the filename: file.json (we'll use resource.fileKey as base)
    let fileKey = filePath;

    // If filePath is a full URL, extract the path
    if (filePath.startsWith('http://') || filePath.startsWith('https://')) {
      try {
        const url = new URL(filePath);
        fileKey = url.pathname.substring(1); // Remove leading slash
        this.logger.log(
          `Extracted file key from URL: ${filePath} -> ${fileKey}`,
        );
      } catch (urlError) {
        // If URL parsing fails, use the original filePath
        this.logger.warn(
          `Failed to parse URL ${filePath}, using as-is: ${urlError.message}`,
        );
      }
    }

    // Remove bucket name prefix if present (e.g., "stellar-resources/resources/..." -> "resources/...")
    if (fileKey.startsWith(`${bucketName}/`)) {
      fileKey = fileKey.substring(bucketName.length + 1); // Remove "bucketName/"
      this.logger.log(
        `Removed bucket prefix from file path: ${filePath} -> ${fileKey}`,
      );
    }

    // If the path doesn't start with 'resources/', construct it
    if (!fileKey.startsWith('resources/')) {
      // If it's a relative path that doesn't start with 'resources/',
      // try to construct it from resource.fileKey or use the resourceId
      if (resource.fileKey) {
        // Extract directory from resource.fileKey and append the filename
        const resourceDir = resource.fileKey.substring(
          0,
          resource.fileKey.lastIndexOf('/') + 1,
        );
        fileKey = resourceDir + fileKey;
      } else {
        // Fallback: construct path from resourceId
        fileKey = `resources/${resourceId}/${fileKey}`;
      }
    }

    this.logger.log(
      `Fetching file for resource ${resourceId}: bucket=${bucketName}, key=${fileKey}`,
    );

    try {
      const fileContent = await this.spacesService.getFile(bucketName, fileKey);
      return fileContent;
    } catch (error) {
      // Handle specific error types
      if (error.name === 'FileNotFound') {
        throw new NotFoundException(`File not found: ${fileKey}`);
      }
      if (error.name === 'BucketNotFound') {
        throw new NotFoundException(`Bucket not found: ${bucketName}`);
      }
      this.logger.error(
        `Failed to get file for resource ${resourceId}: ${error.message}`,
      );
      throw error;
    }
  }

  async toggleInteraction(
    userId: string,
    createInteractionDto: CreateResourceInteractionDto,
  ): Promise<{ message: string; isActive: boolean }> {
    const { resourceId, interactionType } = createInteractionDto;

    // Verify resource exists and is active
    const resource = await this.resourceRepository.findOne({
      where: { resourceId, isActive: true },
    });

    if (!resource) {
      throw new NotFoundException('Resource not found');
    }

    // Check if interaction already exists
    let interaction = await this.interactionRepository.findOne({
      where: {
        userId,
        resourceId,
        interactionType,
      },
    });

    if (interaction) {
      // Toggle the interaction
      interaction.isActive = !interaction.isActive;
      await this.interactionRepository.save(interaction);
      return {
        message: `${interactionType} ${interaction.isActive ? 'added' : 'removed'} successfully`,
        isActive: interaction.isActive,
      };
    } else {
      // Create new interaction
      interaction = this.interactionRepository.create({
        userId,
        resourceId,
        interactionType,
        isActive: true,
      });
      await this.interactionRepository.save(interaction);
      return {
        message: `${interactionType} added successfully`,
        isActive: true,
      };
    }
  }

  async getUserInteractions(
    userId: string,
    resourceIds: string[],
  ): Promise<Record<string, any>> {
    if (resourceIds.length === 0) return {};

    const interactions = await this.interactionRepository.find({
      where: {
        userId,
        resourceId: In(resourceIds),
        isActive: true,
      },
    });

    const result: Record<string, any> = {};
    resourceIds.forEach((resourceId) => {
      result[resourceId] = {
        isFavorited: false,
        isLiked: false,
        isDisliked: false,
      };
    });

    interactions.forEach((interaction) => {
      if (result[interaction.resourceId]) {
        // Map interaction types to their correct property names
        const propertyMap = {
          [InteractionType.FAVORITE]: 'isFavorited',
          [InteractionType.LIKE]: 'isLiked',
          [InteractionType.DISLIKE]: 'isDisliked',
        };

        const propertyName = propertyMap[interaction.interactionType];
        if (propertyName) {
          result[interaction.resourceId][propertyName] = true;
        }
      }
    });

    return result;
  }

  async getResourceStatistics(resourceId: string): Promise<{
    totalLikes: number;
    totalDislikes: number;
    totalFavorites: number;
  }> {
    const [likes, dislikes, favorites] = await Promise.all([
      this.interactionRepository.count({
        where: {
          resourceId,
          interactionType: InteractionType.LIKE,
          isActive: true,
        },
      }),
      this.interactionRepository.count({
        where: {
          resourceId,
          interactionType: InteractionType.DISLIKE,
          isActive: true,
        },
      }),
      this.interactionRepository.count({
        where: {
          resourceId,
          interactionType: InteractionType.FAVORITE,
          isActive: true,
        },
      }),
    ]);

    return {
      totalLikes: likes,
      totalDislikes: dislikes,
      totalFavorites: favorites,
    };
  }

  async getUserEnrolledCourses(userId: string): Promise<string[]> {
    const progresses = await this.courseProgressRepository.find({
      where: { userId },
      select: ['courseId'],
    });
    return progresses
      .filter((p) => !!p.courseId)
      .map((p) => p.courseId as string);
  }

  async getLearnerCourses(
    userId: string,
    search?: string,
  ): Promise<
    Array<{ courseId: string; title: string; imageUrl: string | null }>
  > {
    const subQuery = this.courseProgressRepository
      .createQueryBuilder('cp')
      .select('cp.courseId', 'courseId')
      .where('cp.userId = :userId', { userId });

    const qb = this.courseRepository
      .createQueryBuilder('course')
      .where(`course.courseId IN (${subQuery.getQuery()})`)
      .setParameters(subQuery.getParameters());

    if (search) {
      qb.andWhere(
        'course.title ILIKE :search OR course.description ILIKE :search',
        { search: `%${search}%` },
      );
    }

    qb.orderBy('course.title', 'ASC');
    const courses = await qb.getMany();
    return courses.map((c) => ({
      courseId: c.courseId,
      title: c.title ?? 'Untitled',
      imageUrl: c.imageUrl ?? null,
    }));
  }

  async getLearnerCourseDetail(
    userId: string,
    courseId: string,
  ): Promise<{
    courseId: string;
    title: string;
    description: string | null;
    imageUrl: string | null;
    duration: number | null;
    level: string | null;
    language: string | null;
  } | null> {
    const enrolled = await this.courseProgressRepository.findOne({
      where: { userId, courseId },
    });
    if (!enrolled) {
      throw new ForbiddenException('You are not enrolled in this course');
    }
    const course = await this.courseRepository.findOne({ where: { courseId } });
    if (!course) throw new NotFoundException('Course not found');
    const anyCourse = course as any;
    return {
      courseId: course.courseId,
      title: course.title ?? 'Untitled',
      description: course.description ?? null,
      imageUrl: course.imageUrl ?? null,
      duration: (course as any).duration ?? null,
      level: (course as any).level ?? null,
      language: (course as any).language ?? null,
    };
  }

  async incrementViewCount(resourceId: string): Promise<void> {
    await this.resourceRepository.increment({ resourceId }, 'viewCount', 1);
  }

  async incrementDownloadCount(resourceId: string): Promise<void> {
    await this.resourceRepository.increment({ resourceId }, 'downloadCount', 1);
  }

  async downloadResourcePackage(id: string, res: Response): Promise<void> {
    try {
      // Get the resource with all details
      const resource = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });

      if (!resource) {
        throw new NotFoundException(`Resource with ID ${id} not found`);
      }

      // Get attachments
      const attachments = await this.attachmentsService.getAttachments(
        'Resource',
        id,
      );

      // Create PDF content with attachments info
      const pdfContent = await this.generatePDFContent(resource, attachments);

      // Create ZIP file with PDF and attachments
      const zipBuffer = await this.createResourcePackage(
        resource,
        pdfContent,
        attachments,
      );

      // Increment download count
      await this.incrementDownloadCount(id);

      // Set response headers
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${resource.title.replace(/[^a-zA-Z0-9]/g, '_')}_package.zip"`,
      );
      res.setHeader('Content-Length', zipBuffer.length);

      // Send the ZIP file
      res.send(zipBuffer);
    } catch (error) {
      this.logger.error(
        `Failed to download resource package: ${error.message}`,
      );
      throw error;
    }
  }

  async getAllCategories(): Promise<
    Array<{
      categoryId: string;
      name: string;
      description: string;
      color: string;
      icon: string;
      sortOrder: number;
    }>
  > {
    const categories = await this.categoryRepository.find({
      where: {
        isActive: true,
        type: CategoryType.RESOURCE, // Only fetch resource categories
      },
      order: { sortOrder: 'ASC' }, // Sort by sort_order field
    });

    return categories.map((category) => ({
      categoryId: category.categoryId,
      name: category.name,
      description: category.description,
      color: category.color || '#6B7280',
      icon: category.icon || 'folder',
      sortOrder: category.sortOrder || 0,
    }));
  }

  async getResourceAttachments(resourceId: string): Promise<
    Array<{
      attachmentId: string;
      originalName: string;
      fileName: string;
      filePath: string;
      mimeType: string;
      fileSize: number;
      type: string;
      field: string;
      downloadCount: number;
      url: string;
      directUrl: string;
      staticUrl: string;
    }>
  > {
    const attachments = await this.attachmentRepository.find({
      where: {
        attachableType: 'Resource',
        attachableId: resourceId,
        isActive: true,
      },
      order: {
        createdAt: 'ASC',
      },
    });

    return attachments.map((attachment) => ({
      attachmentId: attachment.attachmentId,
      originalName: attachment.originalName,
      fileName: attachment.fileName,
      filePath: attachment.filePath,
      mimeType: attachment.mimeType,
      fileSize: attachment.fileSize,
      type: attachment.type,
      field: attachment.field,
      downloadCount: attachment.downloadCount,
      url: `http://localhost:3000/api/attachments/${attachment.attachmentId}`, // API endpoint
      directUrl: `http://localhost:3000/api/attachments/file/${attachment.fileName}`, // Direct file access
      staticUrl: `http://localhost:3000/uploads/resource/${attachment.fileName}`, // Static file access
    }));
  }

  private async transformToLearnerResponse(
    resource: Resource,
    userInteractions: any,
    userEnrolledCourses: string[],
  ): Promise<LearnerResourceResponseDto> {
    try {
      const [statistics, attachments] = await Promise.all([
        this.getResourceStatistics(resource.resourceId),
        this.getResourceAttachments(resource.resourceId),
      ]);

      // Parse video metadata if this is a video resource with a JSON file
      let videoMetadata: {
        playbackId: string;
        muxUri: string;
        assetId?: string;
        status?: string;
        duration?: number;
        aspectRatio?: string;
        mp4Url?: string;
        fileName?: string;
        uploadedAt?: string;
      } | null = null;
      if (
        resource.format === ResourceFormat.VIDEO &&
        (resource.bucketUrl || resource.fileKey)
      ) {
        try {
          const jsonUrl = resource.bucketUrl || resource.fileKey;
          const isJsonFile =
            jsonUrl?.endsWith('.json') || resource.fileKey?.endsWith('.json');

          if (isJsonFile && jsonUrl) {
            // Extract bucket name and file key
            const bucketName =
              this.spacesService.extractBucketNameFromUrl(jsonUrl) ||
              process.env.RESOURCES_BUCKET_NAME ||
              'stellar-resources';

            // Extract file key from URL or use the stored fileKey
            let fileKey = resource.fileKey;
            if (!fileKey && jsonUrl) {
              // Extract file key from bucketUrl
              // URL format: https://bucket-name.nyc3.digitaloceanspaces.com/path/to/file.json
              try {
                const url = new URL(jsonUrl);
                fileKey = url.pathname.substring(1); // Remove leading slash
              } catch (urlError) {
                // If it's not a full URL, assume it's already a file key
                fileKey = jsonUrl;
              }
            }

            if (fileKey) {
              this.logger.log(
                `Fetching video metadata for resource ${resource.resourceId} from bucket: ${bucketName}, key: ${fileKey}`,
              );

              // Fetch and parse the JSON metadata file
              const fileContent = await this.spacesService.getFile(
                bucketName,
                fileKey,
              );

              if (fileContent.contentType === 'application/json') {
                const metadata = JSON.parse(fileContent.content) as {
                  playbackId: string;
                  muxUri: string;
                  assetId?: string;
                  status?: string;
                  duration?: number;
                  aspectRatio?: string;
                  mp4Url?: string;
                  fileName?: string;
                  uploadedAt?: string;
                };
                videoMetadata = {
                  playbackId: metadata.playbackId,
                  muxUri: metadata.muxUri,
                  assetId: metadata.assetId,
                  status: metadata.status,
                  duration: metadata.duration,
                  aspectRatio: metadata.aspectRatio,
                  mp4Url: metadata.mp4Url,
                  fileName: metadata.fileName,
                  uploadedAt: metadata.uploadedAt,
                };
                this.logger.log(
                  `Successfully parsed video metadata for resource ${resource.resourceId}: playbackId=${metadata.playbackId}`,
                );
              }
            }
          }
        } catch (videoError) {
          // Log error but don't fail the entire request
          this.logger.warn(
            `Failed to parse video metadata for resource ${resource.resourceId}: ${videoError.message}`,
          );
        }
      }

      return {
        resourceId: resource.resourceId,
        title: resource.title || 'Untitled Resource',
        format: resource.format,
        content: resource.content,
        isActive: resource.isActive,
        downloadCount: resource.downloadCount || 0,
        viewCount: resource.viewCount || 0,
        createdAt: resource.createdAt,
        updatedAt: resource.updatedAt,
        bucketUrl: resource.bucketUrl,
        fileKey: resource.fileKey,
        directUrl: resource.bucketUrl, // Use bucketUrl as directUrl for Digital Ocean files
        category: resource.category
          ? {
              categoryId: resource.category.categoryId,
              name: resource.category.name,
              description: resource.category.description,
            }
          : {
              categoryId: '',
              name: 'Uncategorized',
              description: 'No category assigned',
            },
        course: resource.course
          ? {
              courseId: resource.course.courseId,
              title: resource.course.title,
            }
          : null,
        uploadedBy: resource.uploadedBy
          ? {
              userId: resource.uploadedBy.userId,
              firstName: resource.uploadedBy.firstName,
              lastName: resource.uploadedBy.lastName,
              email: resource.uploadedBy.email,
            }
          : {
              userId: '',
              firstName: 'Unknown',
              lastName: 'User',
              email: 'unknown@example.com',
            },
        userInteractions: {
          isFavorited: userInteractions.isFavorited || false,
          isLiked: userInteractions.isLiked || false,
          isDisliked: userInteractions.isDisliked || false,
        },
        isEnrolledInCourse: resource.courseId
          ? userEnrolledCourses.includes(resource.courseId)
          : null,
        statistics,
        attachments,
        videoMetadata,
      };
    } catch (error) {
      console.error('Error transforming resource:', error);
      throw error;
    }
  }

  private async generatePDFContent(
    resource: Resource,
    attachments: any[],
  ): Promise<Buffer> {
    const puppeteer = require('puppeteer');

    // Generate HTML content similar to detail page
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>${resource.title}</title>
        <style>
          * { margin: 0; padding: 0; box-sizing: border-box; }
          body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            line-height: 1.6; 
            color: #333;
            background: #fff;
          }
          .container { max-width: 800px; margin: 0 auto; padding: 40px 20px; }
          .header { 
            text-align: center;
            margin-bottom: 40px; 
            padding-bottom: 20px;
            border-bottom: 2px solid #e5e7eb;
          }
          .title { 
            font-size: 28px; 
            font-weight: bold; 
            margin-bottom: 15px; 
            color: #1f2937;
          }
          .tags { margin-bottom: 20px; }
          .tag { 
            display: inline-block; 
            padding: 4px 12px; 
            margin: 0 5px 5px 0; 
            border-radius: 20px; 
            font-size: 12px; 
            font-weight: 500;
          }
          .tag.category { background: #dbeafe; color: #1e40af; }
          .tag.format { background: #fef3c7; color: #92400e; }
          .tag.status { background: #dcfce7; color: #166534; }
          .meta { 
            color: #6b7280; 
            margin-bottom: 30px; 
            font-size: 14px;
          }
          .content { 
            line-height: 1.8; 
            font-size: 16px;
            margin-bottom: 40px;
          }
          .content h1, .content h2, .content h3 { 
            margin: 25px 0 15px 0; 
            color: #1f2937;
          }
          .attachments { 
            margin-top: 40px; 
            padding-top: 20px;
            border-top: 1px solid #e5e7eb;
          }
          .attachment-item { 
            padding: 10px; 
            margin: 10px 0; 
            background: #f9fafb; 
            border-radius: 8px;
            border: 1px solid #e5e7eb;
          }
          .attachment-name { font-weight: 600; color: #1f2937; }
          .attachment-size { color: #6b7280; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1 class="title">${resource.title}</h1>
            <div class="tags">
              ${resource.category ? `<span class="tag category">${resource.category.name}</span>` : ''}
              <span class="tag format">${resource.format}</span>
              <span class="tag status">${resource.isActive ? 'Active' : 'Inactive'}</span>
            </div>
          </div>
          
          <div class="meta">
            <p><strong>Created:</strong> ${resource.createdAt.toLocaleDateString()}</p>
            <p><strong>Updated:</strong> ${resource.updatedAt.toLocaleDateString()}</p>
            ${resource.uploadedBy ? `<p><strong>Uploaded by:</strong> ${resource.uploadedBy.firstName} ${resource.uploadedBy.lastName}</p>` : ''}
            ${resource.course ? `<p><strong>Course:</strong> ${resource.course.title}</p>` : ''}
          </div>
          
          <div class="content">
            ${resource.content || 'No content available'}
          </div>
          
          ${
            attachments.length > 0
              ? `
            <div class="attachments">
              <h2>Attachments (${attachments.length})</h2>
              ${attachments
                .map(
                  (att) => `
                <div class="attachment-item">
                  <div class="attachment-name">${att.originalName}</div>
                  <div class="attachment-size">${(att.fileSize / 1024).toFixed(2)} KB</div>
                </div>
              `,
                )
                .join('')}
            </div>
          `
              : ''
          }
        </div>
      </body>
      </html>
    `;

    try {
      const browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });
      const page = await browser.newPage();
      await page.setContent(htmlContent);

      const pdfBuffer = await page.pdf({
        format: 'A4',
        printBackground: true,
        margin: {
          top: '20mm',
          right: '20mm',
          bottom: '20mm',
          left: '20mm',
        },
      });

      await browser.close();
      return pdfBuffer;
    } catch (error) {
      this.logger.error(`Failed to generate PDF: ${error.message}`);
      throw new Error('Failed to generate PDF content');
    }
  }

  private async createResourcePackage(
    resource: Resource,
    pdfContent: Buffer,
    attachments: any[],
  ): Promise<Buffer> {
    const archiver = require('archiver');
    const fs = require('fs');
    const path = require('path');

    return new Promise((resolve, reject) => {
      const archive = archiver('zip', { zlib: { level: 9 } });
      const chunks: Buffer[] = [];

      archive.on('data', (chunk: Buffer) => chunks.push(chunk));
      archive.on('end', () => resolve(Buffer.concat(chunks)));
      archive.on('error', reject);

      try {
        // Add PDF content as buffer using stream
        const pdfFileName = `${resource.title.replace(/[^a-zA-Z0-9]/g, '_')}.pdf`;
        const { Readable } = require('stream');

        // Create a readable stream from buffer
        const pdfStream = new Readable();
        pdfStream.push(pdfContent);
        pdfStream.push(null); // End the stream

        archive.append(pdfStream, { name: pdfFileName });
        this.logger.log(`✅ Added PDF: ${pdfFileName}`);

        // Add attachments
        attachments.forEach((attachment) => {
          const filePath = path.join(process.cwd(), attachment.filePath);

          // Check if file exists before adding
          if (fs.existsSync(filePath)) {
            archive.file(filePath, {
              name: `attachments/${attachment.originalName}`,
            });
            this.logger.log(`✅ Added attachment: ${attachment.originalName}`);
          } else {
            this.logger.warn(`❌ File not found: ${filePath}`);
          }
        });

        archive.finalize();
      } catch (error) {
        this.logger.error('❌ Error creating ZIP:', error);
        reject(error);
      }
    });
  }
}
