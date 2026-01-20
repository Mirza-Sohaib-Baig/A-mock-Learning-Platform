import {
  Injectable,
  Logger,
  NotFoundException,
  ConflictException,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Response } from 'express';
import { Resource } from '../entities/resource.entity';
import { CreateResourceDto } from '../dto/create-resource.dto';
import { UpdateResourceDto } from '../dto/update-resource.dto';
import { ResourceResponseDto } from '../dto/resource-response.dto';
import {
  Category,
  CategoryType,
} from '../../categories/entities/category.entity';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { User } from '../../users/entities/user.entity';
import { UserFilterUtils } from '../../../common/utils/user-filter.utils';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { Course } from '../../courses/entities/course.entity';
import { BadRequestException } from '@nestjs/common';
import { SpacesService } from '../../courses/services/spaces.service';

@Injectable()
export class ResourcesService {
  private readonly logger = new Logger(ResourcesService.name);

  constructor(
    @InjectRepository(Resource)
    private readonly resourceRepository: Repository<Resource>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    private readonly attachmentsService: AttachmentsService,
    private readonly dataSource: DataSource,
    private readonly spacesService: SpacesService,
  ) {}

  async create(
    createResourceDto: CreateResourceDto,
    uploadedById: string,
    user?: any,
  ): Promise<ResourceResponseDto> {
    try {
      let categoryId = createResourceDto.categoryId;

      // If no categoryId provided or it's "undefined", find or create a default "General" category
      if (!categoryId || categoryId === 'undefined') {
        let defaultCategory = await this.categoryRepository.findOne({
          where: {
            name: 'General',
            type: CategoryType.RESOURCE,
          },
        });

        if (!defaultCategory) {
          // Create default category if it doesn't exist
          defaultCategory = await this.categoryRepository.save({
            name: 'General',
            description: 'Default category for resources',
            type: CategoryType.RESOURCE,
            color: '#6B7280',
            icon: 'folder',
            sortOrder: 0,
            isActive: true,
          });
        }

        categoryId = defaultCategory.categoryId;
      } else {
        // Validate provided category exists
        const category = await this.categoryRepository.findOne({
          where: { categoryId: createResourceDto.categoryId },
        });

        if (!category) {
          throw new NotFoundException(
            `Category with ID ${createResourceDto.categoryId} not found`,
          );
        }
      }

      // Note: Removed title uniqueness constraint to allow multiple resources with same title

      // Handle organizationId assignment
      let organizationId: string | null = null;
      const courseId =
        createResourceDto.courseId === 'undefined'
          ? null
          : createResourceDto.courseId;

      // If courseId is provided, get organizationId from course
      if (courseId) {
        const course = await this.courseRepository.findOne({
          where: { courseId },
          select: ['courseId', 'organizationId'],
        });

        if (!course) {
          throw new NotFoundException(`Course with ID ${courseId} not found`);
        }

        // If organizationId is provided in DTO (super admin), validate it matches course's organizationId
        if (createResourceDto.organizationId) {
          if (
            course.organizationId &&
            createResourceDto.organizationId !== course.organizationId
          ) {
            throw new BadRequestException(
              "Organization ID must match the course's organization ID",
            );
          }
          organizationId = createResourceDto.organizationId;
        } else {
          // Use course's organizationId if not provided
          organizationId = course.organizationId;
        }
      } else {
        // Resource is not course-linked
        if (createResourceDto.organizationId) {
          // Super admin provided organizationId
          organizationId = createResourceDto.organizationId;
        } else if (user && !TenantFilterUtils.isSuperadmin(user)) {
          // Regular user: extract from user's organizations
          const organizationIds =
            TenantFilterUtils.getUserOrganizationIds(user);
          if (organizationIds.length > 0) {
            organizationId = organizationIds[0];
          }
        }
        // If super admin and no organizationId provided, leave it null (optional)
      }
      const resource = this.resourceRepository.create({
        title: createResourceDto.title,
        categoryId,
        format: createResourceDto.format,
        courseId: createResourceDto.courseId || null,
        content: createResourceDto.content,
        uploadedById,
        bucketUrl: createResourceDto.bucketUrl || null,
        fileKey: createResourceDto.fileKey || null,
        organizationId: createResourceDto.organizationId || null,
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

  async findAll(
    page: number = 1,
    limit: number = 10,
    categoryId?: string,
    search?: string,
    user?: User,
  ): Promise<{ items: ResourceResponseDto[]; total: number }> {
    try {
      // Note: user parameter kept for future subscription-based access control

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

      // All authenticated users can view all active resources
      // Future: Add subscription-based filtering here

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

      const [resources, total] = await queryBuilder
        .orderBy('resource.createdAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit)
        .getManyAndCount();

      const formattedResources = await Promise.all(
        resources.map((resource) => this.formatResourceResponse(resource)),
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

  async findOne(id: string, user?: User): Promise<ResourceResponseDto> {
    try {
      const resource = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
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
        throw new NotFoundException(`Resource with ID ${id} not found`);
      }

      // All authenticated users can view all active resources
      // Future: Add subscription-based access control here

      // Increment view count
      await this.incrementViewCount(id);

      return this.formatResourceResponse(resource);
    } catch (error) {
      this.logger.error(`Failed to fetch resource: ${error.message}`);
      throw error;
    }
  }

  async update(
    id: string,
    updateResourceDto: UpdateResourceDto,
  ): Promise<ResourceResponseDto> {
    try {
      console.log('🔍 DEBUG: Service received DTO:', updateResourceDto);
      console.log(
        '🔍 DEBUG: Service DTO categoryId:',
        updateResourceDto.categoryId,
      );
      console.log(
        '🔍 DEBUG: Service DTO type:',
        typeof updateResourceDto.categoryId,
      );
      console.log(
        '🔍 DEBUG: Service DTO keys:',
        Object.keys(updateResourceDto),
      );
      console.log(
        '🔍 DEBUG: Service DTO isActive:',
        (updateResourceDto as any).isActive,
      );

      console.log('🔍 DEBUG: Looking for resource with ID:', id);

      // First check with raw query to see if resource exists
      const rawResourceCheck = await this.resourceRepository.query(
        'SELECT resource_id, is_active FROM resources WHERE resource_id = $1',
        [id],
      );
      console.log('🔍 DEBUG: Raw resource check:', rawResourceCheck);

      // Let's also check what resources exist in the database
      const allResources = await this.resourceRepository.query(
        'SELECT resource_id, title, is_active FROM resources LIMIT 5',
      );
      console.log('🔍 DEBUG: Available resources:', allResources);

      // Let's also check the total count and table structure
      const totalCount = await this.resourceRepository.query(
        'SELECT COUNT(*) as count FROM resources',
      );
      console.log('🔍 DEBUG: Total resources count:', totalCount);

      // Check if the table exists and has the right structure
      const tableInfo = await this.resourceRepository.query(
        "SELECT column_name, data_type FROM information_schema.columns WHERE table_name = 'resources' ORDER BY ordinal_position",
      );
      console.log('🔍 DEBUG: Table structure:', tableInfo);

      const resourceToUpdate = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });

      console.log('🔍 DEBUG: Found resource:', resourceToUpdate ? 'YES' : 'NO');

      if (!resourceToUpdate) {
        // Let's check if the resource exists but is inactive
        const inactiveResource = await this.resourceRepository.findOne({
          where: { resourceId: id },
        });

        if (inactiveResource) {
          console.log(
            '🔍 DEBUG: Resource exists but is inactive:',
            inactiveResource.isActive,
          );
          throw new NotFoundException(`Resource with ID ${id} is inactive`);
        } else {
          console.log('🔍 DEBUG: Resource does not exist at all');
          throw new NotFoundException(`Resource with ID ${id} not found`);
        }
      }

      console.log(
        '🔍 DEBUG: Current resource categoryId:',
        resourceToUpdate.categoryId,
      );
      console.log(
        '🔍 DEBUG: Current resource isActive:',
        resourceToUpdate.isActive,
      );

      // Validate category if being updated
      if (updateResourceDto.categoryId) {
        const category = await this.categoryRepository.findOne({
          where: { categoryId: updateResourceDto.categoryId },
        });

        if (!category) {
          throw new NotFoundException(
            `Category with ID ${updateResourceDto.categoryId} not found`,
          );
        }
        console.log(
          '🔍 DEBUG: Category validation passed for:',
          updateResourceDto.categoryId,
        );
      }

      // Note: Removed title uniqueness constraint to allow multiple resources with same title

      console.log(
        '🔍 DEBUG: Before Object.assign - categoryId:',
        resourceToUpdate.categoryId,
      );
      console.log('🔍 DEBUG: Object.assign with:', updateResourceDto);

      // Explicitly set the categoryId if it's provided
      if (updateResourceDto.categoryId) {
        resourceToUpdate.categoryId = updateResourceDto.categoryId;
        console.log(
          '🔍 DEBUG: Explicitly set categoryId to:',
          resourceToUpdate.categoryId,
        );
      }

      // Apply other updates
      Object.assign(resourceToUpdate, updateResourceDto);

      // 🔍 DEBUG: Log what we're about to save
      console.log(
        '🔍 DEBUG SERVICE: About to update with bucketUrl:',
        resourceToUpdate.bucketUrl,
      );
      console.log(
        '🔍 DEBUG SERVICE: About to update with fileKey:',
        resourceToUpdate.fileKey,
      );
      console.log(
        '🔍 DEBUG SERVICE: updateResourceDto bucketUrl:',
        updateResourceDto.bucketUrl,
      );
      console.log(
        '🔍 DEBUG SERVICE: updateResourceDto fileKey:',
        updateResourceDto.fileKey,
      );

      // Ensure isActive is not accidentally set to false during updates
      resourceToUpdate.isActive = true;

      console.log(
        '🔍 DEBUG: After Object.assign - categoryId:',
        resourceToUpdate.categoryId,
      );
      console.log(
        '🔍 DEBUG: After Object.assign - isActive:',
        resourceToUpdate.isActive,
      );

      // Use a direct update query to avoid transaction issues
      console.log('🔍 DEBUG: About to update resource with ID:', id);

      const updateResult = await this.resourceRepository
        .createQueryBuilder()
        .update(Resource)
        .set({
          title: resourceToUpdate.title,
          categoryId: resourceToUpdate.categoryId,
          format: resourceToUpdate.format,
          courseId: resourceToUpdate.courseId,
          content: resourceToUpdate.content,
          bucketUrl: resourceToUpdate.bucketUrl,
          fileKey: resourceToUpdate.fileKey,
          isActive: true,
          updatedAt: new Date(),
        })
        .where('resourceId = :id', { id })
        .execute();

      console.log('🔍 DEBUG: Update query result:', updateResult);

      // Verify the update with a raw query
      const rawResult = await this.resourceRepository.query(
        'SELECT resource_id, category_id, title, is_active, bucket_url, file_key FROM resources WHERE resource_id = $1',
        [id],
      );
      console.log(
        '🔍 DEBUG: Raw database query result after update:',
        rawResult,
      );
      console.log(
        '🔍 DEBUG: Database bucketUrl after update:',
        rawResult[0]?.bucket_url,
      );
      console.log(
        '🔍 DEBUG: Database fileKey after update:',
        rawResult[0]?.file_key,
      );

      if (rawResult.length === 0) {
        throw new NotFoundException(
          `Resource with ID ${id} was deleted during update`,
        );
      }

      if (!rawResult[0].is_active) {
        throw new NotFoundException(
          `Resource with ID ${id} was deactivated during update`,
        );
      }

      // Fetch the updated resource with relations
      const freshResource = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
        relations: ['category', 'course', 'uploadedBy'],
      });

      if (!freshResource) {
        throw new NotFoundException(
          `Resource with ID ${id} not found after update`,
        );
      }

      console.log(
        '🔍 DEBUG: Fresh resource categoryId:',
        freshResource.categoryId,
      );
      console.log('🔍 DEBUG: Fresh resource category:', freshResource.category);

      return this.formatResourceResponse(freshResource);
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

  async downloadFile(id: string, res: Response): Promise<void> {
    try {
      // Get the resource
      const resource = await this.resourceRepository.findOne({
        where: { resourceId: id, isActive: true },
      });

      if (!resource) {
        throw new NotFoundException(`Resource with ID ${id} not found`);
      }

      if (!resource.bucketUrl || !resource.fileKey) {
        throw new NotFoundException(
          `Resource file not found for resource ${id}`,
        );
      }

      const bucketName =
        process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';

      // Ensure the resources container exists
      await this.spacesService.ensureContainerExists(bucketName);

      // Get file as buffer from Digital Ocean Spaces
      const fileData = await this.spacesService.getFileAsBuffer(
        bucketName,
        resource.fileKey,
      );

      // Extract file extension from fileKey or bucketUrl
      const fileExtension = resource.fileKey.split('.').pop() || 'bin';
      const fileName = `${resource.title.replace(/[^a-zA-Z0-9]/g, '_')}.${fileExtension}`;

      // Use content type from file data
      const contentType = fileData.contentType || 'application/octet-stream';
      const fileBuffer = fileData.buffer;

      // Increment download count
      await this.incrementDownloadCount(id);

      // Set response headers to force download
      res.setHeader('Content-Type', contentType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${encodeURIComponent(fileName)}"`,
      );
      res.setHeader('Content-Length', fileBuffer.length.toString());
      res.setHeader('Cache-Control', 'no-cache');

      // Send the file buffer
      res.send(fileBuffer);
    } catch (error) {
      this.logger.error(
        `Failed to download file for resource ${id}: ${error.message}`,
      );
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException(
        `Failed to download file: ${error.message}`,
      );
    }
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
          .content p { margin-bottom: 15px; }
          .content ul, .content ol { margin: 15px 0; padding-left: 30px; }
          .content li { margin-bottom: 8px; }
          .attachments { 
            margin-top: 40px; 
            border-top: 2px solid #e5e7eb; 
            padding-top: 30px;
          }
          .attachments h3 { 
            margin-bottom: 20px; 
            color: #1f2937;
            font-size: 20px;
          }
          .attachment-list { list-style: none; }
          .attachment-item { 
            padding: 10px 0; 
            border-bottom: 1px solid #f3f4f6;
          }
          .attachment-name { font-weight: 500; color: #374151; }
          .attachment-size { color: #6b7280; font-size: 14px; }
          .footer { 
            margin-top: 40px; 
            padding-top: 20px; 
            border-top: 1px solid #e5e7eb;
            text-align: center;
            color: #6b7280;
            font-size: 14px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <div class="title">${resource.title}</div>
            <div class="tags">
              <span class="tag category">${resource.category?.name || 'Unknown Category'}</span>
              <span class="tag format">${resource.format}</span>
              <span class="tag status">Active</span>
            </div>
            <div class="meta">
              <strong>Uploaded By:</strong> ${resource.uploadedBy?.firstName} ${resource.uploadedBy?.lastName} (${resource.uploadedBy?.email})<br>
              <strong>Category:</strong> ${resource.category?.name} - ${resource.category?.description}<br>
              <strong>Format:</strong> ${resource.format}<br>
              <strong>Created:</strong> ${resource.createdAt.toLocaleDateString()}<br>
              <strong>Last Updated:</strong> ${resource.updatedAt.toLocaleDateString()}<br>
              <strong>Resource ID:</strong> ${resource.resourceId}
            </div>
          </div>
          
          <div class="content">
            ${resource.content || '<p>No content available for this resource.</p>'}
          </div>
          
          <div class="attachments">
            <h3>📎 Attachments</h3>
            <p>The following files are included in this resource package:</p>
            <ul class="attachment-list">
              ${
                attachments.length > 0
                  ? attachments
                      .map(
                        (att) =>
                          `<li class="attachment-item">
                  <div class="attachment-name">📄 ${att.originalName}</div>
                  <div class="attachment-size">${(att.fileSize / 1024).toFixed(2)} KB</div>
                </li>`,
                      )
                      .join('')
                  : '<li>No attachments available</li>'
              }
            </ul>
          </div>
          
          <div class="footer">
            <p>Generated by STELLAR LMS on ${new Date().toLocaleDateString()}</p>
            <p>This document contains the complete resource information and related attachments.</p>
          </div>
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

      // Set content and wait for rendering
      await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

      // Generate PDF
      const pdf = await page.pdf({
        format: 'A4',
        margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' },
        printBackground: true,
        displayHeaderFooter: false,
      });

      await browser.close();
      return pdf;
    } catch (error) {
      this.logger.error(`Failed to generate PDF: ${error.message}`);
      throw new InternalServerErrorException('Failed to generate PDF');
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
        console.log(`✅ Added PDF: ${pdfFileName}`);

        // Add attachments
        attachments.forEach((attachment) => {
          const filePath = path.join(process.cwd(), attachment.filePath);

          // Check if file exists before adding
          if (fs.existsSync(filePath)) {
            archive.file(filePath, {
              name: `attachments/${attachment.originalName}`,
            });
            console.log(`✅ Added attachment: ${attachment.originalName}`);
          } else {
            console.log(`❌ File not found: ${filePath}`);
          }
        });

        archive.finalize();
      } catch (error) {
        console.error('❌ Error creating ZIP:', error);
        reject(error);
      }
    });
  }

  private async formatResourceResponse(
    resource: Resource,
  ): Promise<ResourceResponseDto> {
    // DEBUG: Log the raw resource data
    console.log(`🔍 DEBUG formatResourceResponse for ${resource.resourceId}:`);
    console.log(`  - bucketUrl: ${resource.bucketUrl}`);
    console.log(`  - fileKey: ${resource.fileKey}`);
    console.log(`  - title: ${resource.title}`);

    // Fetch attachments for this resource
    let attachments: any[] = [];
    try {
      // Don't filter by field to get all attachments
      attachments = await this.attachmentsService.getAttachments(
        'Resource',
        resource.resourceId,
      );
    } catch (error) {
      this.logger.warn(
        `Failed to fetch attachments for resource ${resource.resourceId}: ${error.message}`,
      );
    }

    // Always fetch the category to ensure we have the latest data
    let category: any = null;
    if (resource.categoryId) {
      try {
        category = await this.categoryRepository.findOne({
          where: { categoryId: resource.categoryId },
        });
      } catch (error) {
        this.logger.warn(
          `Failed to fetch category for resource ${resource.resourceId}: ${error.message}`,
        );
      }
    }

    // Generate download URL if bucketUrl and fileKey are available
    let downloadUrl: string | null = null;
    if (resource.bucketUrl && resource.fileKey) {
      try {
        const bucketName =
          process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
        
        // Ensure the resources container exists
        await this.spacesService.ensureContainerExists(bucketName);
        
        // Generate signed download URL valid for 1 hour (3600 seconds)
        downloadUrl = await this.spacesService.getDownloadUrl(
          bucketName,
          resource.fileKey,
          3600,
        );
      } catch (error) {
        this.logger.warn(
          `Failed to generate download URL for resource ${resource.resourceId}: ${error.message}`,
        );
        // Fallback to bucketUrl if signed URL generation fails
        downloadUrl = resource.bucketUrl;
      }
    } else if (resource.bucketUrl) {
      // If only bucketUrl is available, use it as download URL
      downloadUrl = resource.bucketUrl;
    }

    const responseObj = {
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
      bucketUrl: resource.bucketUrl,
      fileKey: resource.fileKey,
      directUrl: resource.bucketUrl, // Use bucketUrl as directUrl for Digital Ocean files
      downloadUrl: downloadUrl, // Signed download URL for file download
      category: category
        ? {
            categoryId: category.categoryId,
            name: category.name,
            description: category.description,
            color: category.color,
            icon: category.icon,
          }
        : {
            categoryId: resource.categoryId,
            name: 'Unknown Category',
            description: 'Unknown category',
            color: '#6B7280',
            icon: 'question',
          },
      course: resource.course
        ? {
            courseId: resource.course.courseId,
            title: resource.course.title || 'Untitled Course',
          }
        : undefined,
      uploadedBy: resource.uploadedBy
        ? {
            userId: resource.uploadedBy.userId,
            firstName: resource.uploadedBy.firstName,
            lastName: resource.uploadedBy.lastName,
            email: resource.uploadedBy.email,
          }
        : {
            userId: resource.uploadedById,
            firstName: 'Unknown',
            lastName: 'User',
            email: 'unknown@example.com',
          },
      attachments: attachments.map((attachment) => ({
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

    // DEBUG: Log the final response object
    console.log(`🔍 DEBUG Final response object for ${resource.resourceId}:`);
    console.log(`  - responseObj.bucketUrl: ${responseObj.bucketUrl}`);
    console.log(`  - responseObj.fileKey: ${responseObj.fileKey}`);
    console.log(`  - responseObj.directUrl: ${responseObj.directUrl}`);

    return responseObj;
  }

  async getResourceCategories(): Promise<Category[]> {
    try {
      const categories = await this.categoryRepository.find({
        where: {
          type: CategoryType.RESOURCE,
          isActive: true,
        },
        order: {
          sortOrder: 'ASC',
          name: 'ASC',
        },
      });

      return categories;
    } catch (error) {
      this.logger.error(
        `Failed to fetch resource categories: ${error.message}`,
      );
      throw new InternalServerErrorException(
        'Failed to fetch resource categories',
      );
    }
  }
}
