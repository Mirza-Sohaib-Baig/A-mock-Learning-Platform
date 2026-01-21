import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Put,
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
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { ResourcesService } from '../services/resources.service';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { SpacesService } from '../../courses/services/spaces.service';
import { MuxService } from '../../courses/services/mux.service';
import { CreateResourceDto } from '../dto/create-resource.dto';
import { UpdateResourceDto } from '../dto/update-resource.dto';
import { ResourceResponseDto } from '../dto/resource-response.dto';
import { ResourceFormat } from '../entities/resource.entity';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import { RESOURCE_PERMISSIONS } from '../../../common/constants/permissions.constants';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Resource } from '../entities/resource.entity';

@ApiTags('Resources')
@ApiBearerAuth()
@Controller('resources')
@UseGuards(JwtAuthGuard, PermissionsGuard)
export class ResourcesController {
  private readonly logger = new Logger(ResourcesController.name);

  constructor(
    private readonly resourcesService: ResourcesService,
    private readonly attachmentsService: AttachmentsService,
    private readonly spacesService: SpacesService,
    private readonly muxService: MuxService,
  ) {}

  /**
   * Process video file through MUX (same as course videos)
   */
  private async processVideoFile(
    fileKey: string,
    resourceId: string,
  ): Promise<{ url: string; key: string }> {
    const bucketName = process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
    
    // Ensure the resources container exists
    await this.spacesService.ensureContainerExists(bucketName);
    
    this.logger.log(
      `🪣 Using bucket: ${bucketName} (env var: ${process.env.RESOURCES_BUCKET_NAME})`,
    );
    const fileName = fileKey.split('/').pop() || 'video.mp4';
    const metadataPath = `resources/${resourceId}/${fileName.replace(/\.[^/.]+$/, '.json')}`;

    this.logger.log(
      `Initiating MUX processing for fileKey: ${fileKey}, resourceId: ${resourceId}`,
    );

    // Check if file exists in bucket first
    this.logger.log(`🔍 Checking if file exists in bucket ${bucketName}...`);
    try {
      const fileExists = await this.spacesService.fileExists(
        bucketName,
        fileKey,
      );
      this.logger.log(`🔍 File exists check: ${fileExists}`);
      if (!fileExists) {
        throw new BadRequestException(`File not found in bucket: ${fileKey}`);
      }
    } catch (existsError) {
      this.logger.error(
        `❌ Error checking file existence: ${existsError.message}`,
      );
    }

    // Test public URL first (simpler approach)
    const publicUrl = this.spacesService.generateBlobUrl(bucketName, fileKey);
    this.logger.log(`🔍 Testing public URL: ${publicUrl}`);

    let signedUrl: string;
    try {
      const publicResponse = await fetch(publicUrl, { method: 'HEAD' });
      const headers = Object.fromEntries(publicResponse.headers.entries());
      this.logger.log(`🔍 Public URL test - Status: ${publicResponse.status}`);
      this.logger.log(
        `🔍 File info - Content-Type: ${headers['content-type']}, Content-Length: ${headers['content-length']}, Last-Modified: ${headers['last-modified']}`,
      );

      if (publicResponse.ok) {
        this.logger.log(`✅ Public URL accessible! Using public URL for MUX.`);
        signedUrl = publicUrl;

        // Additional file integrity check
        if (headers['content-length'] === '0') {
          this.logger.error(`❌ File is empty! Content-Length: 0`);
          throw new BadRequestException(`Uploaded file is empty or corrupted`);
        }

        if (!headers['content-type']?.startsWith('video/')) {
          this.logger.warn(
            `⚠️ File content-type is not video: ${headers['content-type']} - this might indicate corruption`,
          );
        }
      } else {
        this.logger.log(
          `❌ Public URL failed (${publicResponse.status}), generating signed URL...`,
        );
        signedUrl = await this.spacesService.getDownloadUrl(
          bucketName,
          fileKey,
          3600,
        );
        this.logger.log(`Generated signed URL: ${signedUrl}`);
      }
    } catch (publicError) {
      this.logger.error(
        `❌ Public URL test failed: ${publicError.message}, generating signed URL...`,
      );
      signedUrl = await this.spacesService.getDownloadUrl(
        bucketName,
        fileKey,
        3600,
      );
      this.logger.log(`Generated signed URL: ${signedUrl}`);
    }

    try {
      // Send video to MUX for processing
      this.logger.log(
        `Sending video to MUX for processing from signed URL: ${signedUrl}`,
      );

      // Test if the signed URL is accessible
      this.logger.log(`🔍 Testing signed URL accessibility...`);
      try {
        const testResponse = await fetch(signedUrl, { method: 'HEAD' });
        const headers = Object.fromEntries(testResponse.headers.entries());
        this.logger.log(`🔍 Signed URL test - Status: ${testResponse.status}`);
        this.logger.log(
          `🔍 Content-Type: ${headers['content-type']}, Content-Length: ${headers['content-length']}`,
        );
        this.logger.log(`🔍 All headers: ${JSON.stringify(headers)}`);

        if (!testResponse.ok) {
          this.logger.error(
            `❌ Signed URL is not accessible: ${testResponse.status} ${testResponse.statusText}`,
          );
        } else if (headers['content-length'] === '0') {
          this.logger.error(`❌ File appears to be empty (Content-Length: 0)`);
        } else if (!headers['content-type']?.startsWith('video/')) {
          this.logger.warn(
            `⚠️ File content-type is not video: ${headers['content-type']}`,
          );
        }
      } catch (urlError) {
        this.logger.error(`❌ Failed to test signed URL: ${urlError.message}`);
      }

      const muxData = await this.muxService.createAssetFromUrl(
        signedUrl,
        fileName,
      );

      // ✅ SUCCESS: Video is now on MUX - clean up Digital Ocean
      this.logger.log(
        `MUX processing successful for ${fileKey}. Deleting original file from Digital Ocean.`,
      );
      await this.spacesService.deleteFile(bucketName, fileKey);
      this.logger.log(`Cleaned up temporary video file: ${fileKey}`);

      // Create video metadata JSON (same structure as courses)
      const videoMetadata = {
        playbackId: muxData.playbackId,
        assetId: muxData.assetId,
        status: muxData.status,
        duration: muxData.duration,
        aspectRatio: muxData.aspectRatio,
        mp4Url: muxData.mp4Url,
        muxUri: muxData.muxUri,
        uploadedAt: new Date().toISOString(),
        fileName: fileName,
      };

      // Upload metadata JSON to Digital Ocean
      this.logger.log(
        `Uploading MUX metadata JSON to Digital Ocean at: ${metadataPath}`,
      );
      const { url } = await this.spacesService.uploadFile(
        bucketName,
        metadataPath,
        JSON.stringify(videoMetadata, null, 2),
        'application/json',
        true, // makePublic
      );

      this.logger.log(`MUX metadata uploaded to: ${url}`);
      return { url, key: metadataPath };
    } catch (error) {
      this.logger.error('❌ MUX processing failed:', error);
      // Keep the original file on Digital Ocean for debugging
      this.logger.log(`Keeping temporary video file for debugging: ${fileKey}`);
      throw new BadRequestException(
        `Failed to process video: ${error.message}`,
      );
    }
  }

  /**
   * Upload non-video files (PDF, Document, Audio) to Digital Ocean
   */
  private async uploadNonVideoFileToDigitalOcean(
    file: Express.Multer.File,
    resourceId: string,
  ): Promise<{ url: string; key: string }> {
    this.logger.log(
      `Attempting to upload non-video file to Digital Ocean: ${file.originalname}`,
    );

    // CRITICAL: Double-check to ensure no video files slip through
    if (file.mimetype.startsWith('video/')) {
      this.logger.error(
        `❌ CRITICAL: Video file detected in non-video upload path: ${file.mimetype} - BLOCKED`,
      );
      throw new BadRequestException(
        'Video files must use multipart upload - detected video file in wrong upload path',
      );
    }

    const bucketName = process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
    
    // Ensure the resources container exists
    await this.spacesService.ensureContainerExists(bucketName);
    const fileName = `${file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const fileKey = `resources/${resourceId}/${fileName}`;

    this.logger.log(`Uploading file to Digital Ocean at key: ${fileKey}`);
    const { url } = await this.spacesService.uploadFileFromBuffer(
      bucketName,
      fileKey,
      file.buffer,
      file.mimetype,
      true, // makePublic
    );

    this.logger.log(`File uploaded to: ${url}`);
    return { url, key: fileKey };
  }

  /**
   * Process a file that was uploaded via multipart upload (using fileKey)
   */
  private async processMultipartFileForResource(
    fileKey: string,
    resourceId: string,
    format: string,
  ): Promise<{ url: string; key: string }> {
    this.logger.log(`Processing multipart uploaded ${format} file: ${fileKey}`);

    const bucketName = process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
    
    // Ensure the resources container exists
    await this.spacesService.ensureContainerExists(bucketName);

    // Extract original filename from fileKey (e.g., "uploads/1764101786078-document.pdf" -> "document.pdf")
    const originalFileName =
      fileKey.split('/').pop()?.replace(/^\d+-/, '') || `file.${format}`;
    const cleanFileName = originalFileName.replace(/[^a-zA-Z0-9.-]/g, '_');
    const finalFileKey = `resources/${resourceId}/${cleanFileName}`;

    this.logger.log(`Moving file from ${fileKey} to ${finalFileKey}`);

    // Copy file from uploads/ to resources/ location
    try {
      await this.spacesService.copyFile(bucketName, fileKey, finalFileKey);
      this.logger.log(`✅ File copied to final location: ${finalFileKey}`);

      // Try to make the copied file public, fallback to SAS URL if public access not available
      const isPublic = await this.spacesService.makeFilePublic(bucketName, finalFileKey);
      let url: string;
      if (isPublic) {
        this.logger.log(`✅ File made public: ${finalFileKey}`);
        // Generate the public URL
        url = this.spacesService.generateBlobUrl(bucketName, finalFileKey);
      } else {
        this.logger.log(`✅ Public access not available, generating SAS URL for: ${finalFileKey}`);
        // Generate SAS URL valid for 1 year when public access is not available
        url = await this.spacesService.getDownloadUrl(bucketName, finalFileKey, 31536000);
      }

      // Delete the temporary upload file
      await this.spacesService.deleteFile(bucketName, fileKey);
      this.logger.log(`✅ Temporary file deleted: ${fileKey}`);

      return { url, key: finalFileKey };
    } catch (error) {
      this.logger.error(
        `❌ Failed to move file from ${fileKey} to ${finalFileKey}:`,
        error.message,
      );
      throw new BadRequestException(
        `Failed to process uploaded file: ${error.message}`,
      );
    }
  }

  @Post()
  @RequirePermissions(
    RESOURCE_PERMISSIONS.RESOURCE_CREATE,
    RESOURCE_PERMISSIONS.RESOURCE_CREATE,
  )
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
    @Req() req: any,
  ): Promise<ResourceResponseDto> {
    // Check if user is super admin using permission-based detection
    const isSuperAdmin = TenantFilterUtils.isSuperadmin(req.user);

    // Extract form fields from request body
    const dtoData: any = {};
    if (req.body.title) dtoData.title = req.body.title;
    if (req.body.categoryId) dtoData.categoryId = req.body.categoryId;
    if (req.body.format) dtoData.format = req.body.format;
    if (req.body.courseId) dtoData.courseId = req.body.courseId;
    if (req.body.content) dtoData.content = req.body.content;
    if (req.body.fileKey) dtoData.fileKey = req.body.fileKey;

    // Handle organizationId based on user type
    if (isSuperAdmin) {
      // Super admin: Accept organizationId from request body (from dropdown selection)
      // Organization ID is required for super admins when creating resources
      if (createResourceDto.organizationId) {
        dtoData.organizationId = createResourceDto.organizationId;
      }
      // Note: organizationId is optional for super admin if resource is course-linked
      // (will be derived from course in service)
    } else {
      // Regular users: Ignore any organizationId in DTO (security: prevent org spoofing)
      // Organization will be auto-assigned from user's context or course in service
      dtoData.organizationId = undefined;
    }

    // CRITICAL: Block videos from this endpoint entirely
    if (dtoData.format === 'video') {
      this.logger.error(
        `❌ Video resource creation attempted via /resources endpoint - BLOCKED. Use /resources/video instead.`,
      );
      throw new BadRequestException(
        'Video resources must be created via the dedicated /resources/video endpoint.',
      );
    }

    // First create the resource
    const resource = await this.resourcesService.create(
      dtoData,
      req.user.userId,
      req.user,
    );

    // Handle file upload for single-file formats (PDF, Document, Audio)
    const format = dtoData.format;
    const fileKey = dtoData.fileKey;

    if (['pdf', 'document', 'audio', 'other', 'image'].includes(format)) {
      // Handle multipart upload (fileKey provided) or direct upload (file provided)
      if (fileKey) {
        // Frontend uploaded via multipart, we have fileKey
        try {
          const uploadResult = await this.processMultipartFileForResource(
            fileKey,
            resource.resourceId,
            format,
          );

          // Update the resource with Digital Ocean URLs
          const updatedResource = await this.resourcesService.update(
            resource.resourceId,
            {
              bucketUrl: uploadResult.url,
              fileKey: uploadResult.key,
            } as any,
          );

          return updatedResource;
        } catch (error) {
          this.logger.error(
            `❌ Failed to process ${format} from fileKey:`,
            error.message,
          );
          throw new BadRequestException(
            `Failed to process ${format}: ${error.message}`,
          );
        }
      } else if (file && file.buffer && file.buffer.length > 0) {
        // Direct file upload (legacy path)
        try {
          // Upload single file to Digital Ocean for direct access
          const uploadResult = await this.uploadNonVideoFileToDigitalOcean(
            file,
            resource.resourceId,
          );

          // Update the resource with Digital Ocean URLs
          const updatedResource = await this.resourcesService.update(
            resource.resourceId,
            {
              bucketUrl: uploadResult.url,
              fileKey: uploadResult.key,
            } as any,
          );

          this.logger.log(
            `✅ ${format} uploaded successfully: ${uploadResult.url}`,
          );

          // For images, also create an attachment record for backward compatibility
          if (format === 'image') {
            try {
              await this.attachmentsService.uploadAttachment({
                file,
                attachableType: 'Resource',
                attachableId: resource.resourceId,
                field: 'image',
                uploadedById: req.user.userId,
              });
            } catch (attachmentError) {
              this.logger.warn(
                '⚠️ Failed to create attachment record for image:',
                attachmentError.message,
              );
              // Don't fail the main upload if attachment creation fails
            }
          }

          return updatedResource;
        } catch (error) {
          this.logger.error(`❌ Failed to upload ${format}:`, error.message);
          throw new BadRequestException(
            `Failed to upload ${format}: ${error.message}`,
          );
        }
      }
    }

    return resource;
  }

  @Post('video')
  @RequirePermissions(
    RESOURCE_PERMISSIONS.RESOURCE_CREATE,
    RESOURCE_PERMISSIONS.RESOURCE_CREATE,
  )
  @ApiOperation({ summary: 'Create a new video resource (processed via MUX)' })
  @ApiResponse({
    status: HttpStatus.CREATED,
    description: 'Video resource created successfully',
    type: ResourceResponseDto,
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Course or user not found',
  })
  @ApiResponse({
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid format requirements or file type mismatch',
  })
  async createVideoResource(
    @Body() createResourceDto: CreateResourceDto,
    @Req() req: any,
  ): Promise<ResourceResponseDto> {
    this.logger.log(
      `Attempting to create video resource with DTO: ${JSON.stringify(createResourceDto)}`,
    );

    const dtoData: any = { ...createResourceDto };
    const format = dtoData.format;
    const fileKey = dtoData.fileKey;

    // Ensure format is 'video'
    if (format !== 'video') {
      this.logger.error(
        `❌ Non-video format (${format}) attempted via /resources/video endpoint - BLOCKED.`,
      );
      throw new BadRequestException(
        'This endpoint is only for video resources. Use /resources for other formats.',
      );
    }

    // Validate fileKey is provided
    if (!fileKey) {
      this.logger.error(
        `❌ Video resource creation attempted without fileKey - BLOCKED.`,
      );
      throw new BadRequestException(
        'Video resources require fileKey from multipart upload.',
      );
    }

    // For videos, we'll process through MUX after resource creation
    dtoData.bucketUrl = null; // Will be set after MUX processing

    // Create the resource first
    const resource = await this.resourcesService.create(
      dtoData,
      req.user.userId,
    );
    this.logger.log(
      `Initial video resource created with ID: ${resource.resourceId}`,
    );

    // Handle video processing for frontend uploads
    try {
      this.logger.log(
        `Initiating MUX processing for video resource ID: ${resource.resourceId}, fileKey: ${fileKey}`,
      );
      const muxResult = await this.processVideoFile(
        fileKey,
        resource.resourceId,
      );
      this.logger.log(
        `MUX processing completed for resource ID: ${resource.resourceId}. MUX URL: ${muxResult.url}`,
      );

      // Update the resource with MUX metadata URL
      const updatedResource = await this.resourcesService.update(
        resource.resourceId,
        {
          bucketUrl: muxResult.url,
          fileKey: muxResult.key,
        } as any,
      ); // Cast to any to allow partial update

      // Return the updated resource
      return updatedResource;
    } catch (error) {
      this.logger.error(
        `❌ Failed to process video through MUX for resource ${resource.resourceId}: ${error.message}`,
      );
      // Don't fail the resource creation if MUX processing fails, but log it.
      // The resource will exist, but without a valid video URL.
      throw new InternalServerErrorException(
        `Failed to process video for resource ${resource.resourceId}: ${error.message}`,
      );
    }
  }

  @Get()
  @RequirePermissions(RESOURCE_PERMISSIONS.RESOURCE_VIEW)
  @ApiOperation({ summary: 'Get all resources with pagination and filtering' })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page (default: 10)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search term for title or content',
  })
  @ApiQuery({
    name: 'categoryId',
    required: false,
    type: String,
    description: 'Filter by category ID',
  })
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
    @Req() req?: any,
  ) {
    return this.resourcesService.findAll(
      page || 1,
      limit || 10,
      categoryId,
      search,
      req?.user,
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
      { key: 'DOCUMENT', value: 'document', label: 'Document' },
      { key: 'IMAGE', value: 'image', label: 'Image' },
      { key: 'AUDIO', value: 'audio', label: 'Audio' },
      { key: 'LINK', value: 'link', label: 'Link' },
      { key: 'OTHER', value: 'other', label: 'Other' },
    ];
  }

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
    return this.resourcesService.getResourceCategories();
  }

  @Get(':id')
  @RequirePermissions(RESOURCE_PERMISSIONS.RESOURCE_VIEW)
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
  async findOne(
    @Param('id') id: string,
    @Req() req: any,
  ): Promise<ResourceResponseDto> {
    return this.resourcesService.findOne(id, req.user);
  }

  @Patch(':id')
  @RequirePermissions(
    RESOURCE_PERMISSIONS.RESOURCE_EDIT,
    RESOURCE_PERMISSIONS.RESOURCE_EDIT,
  )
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
    @Req() req: any,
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
    if (req.body.fileKey) dtoData.fileKey = req.body.fileKey;
    if (req.body.bucketUrl) dtoData.bucketUrl = req.body.bucketUrl;

    console.log('🚀 PATCH request to update resource:', id);
    console.log('🔍 DEBUG: Extracted DTO data:', dtoData);
    console.log('🔍 DEBUG: categoryId from form:', dtoData.categoryId);
    console.log('🔍 DEBUG: fileKey from form:', dtoData.fileKey);
    console.log('🔍 DEBUG: bucketUrl from form:', dtoData.bucketUrl);
    console.log(
      '🔍 DEBUG: Full request body:',
      JSON.stringify(req.body, null, 2),
    );

    // Get current resource for file cleanup
    const currentResource = await this.resourcesService.findOne(id, req.user);
    const format = dtoData.format || currentResource.format;

    // Handle fileKey from multipart upload BEFORE updating the resource
    if (dtoData.fileKey) {
      this.logger.log(
        `🔄 PATCH: Processing fileKey from multipart upload: ${dtoData.fileKey}`,
      );
      this.logger.log(
        `🔄 PATCH: Current resource bucketUrl: ${currentResource.bucketUrl}`,
      );
      this.logger.log(
        `🔄 PATCH: Current resource fileKey: ${currentResource.fileKey}`,
      );

      try {
        // 🗑️ CLEANUP: Delete old file if it exists
        if (
          currentResource.fileKey &&
          currentResource.fileKey !== dtoData.fileKey
        ) {
          const bucketName =
            process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
          this.logger.log(
            `🗑️ PATCH: Deleting old file: ${currentResource.fileKey}`,
          );
          try {
            await this.spacesService.deleteFile(
              bucketName,
              currentResource.fileKey,
            );
            this.logger.log(
              `✅ PATCH: Old file deleted: ${currentResource.fileKey}`,
            );
          } catch (deleteError) {
            this.logger.warn(
              `⚠️ PATCH: Failed to delete old file (continuing anyway): ${deleteError.message}`,
            );
          }
        }

        // 📁 PROCESS: Move new file to final location
        const processResult = await this.processMultipartFileForResource(
          dtoData.fileKey,
          id,
          format,
        );
        dtoData.bucketUrl = processResult.url;
        dtoData.fileKey = processResult.key;

        this.logger.log(
          `✅ PATCH: Multipart file processed for resource: ${id}`,
        );
        this.logger.log(`✅ PATCH: New bucketUrl: ${processResult.url}`);
        this.logger.log(`✅ PATCH: New fileKey: ${processResult.key}`);
      } catch (error) {
        this.logger.error(
          `❌ PATCH: Failed to process multipart file for resource ${id}:`,
          error.message,
        );
        throw new BadRequestException(
          `Failed to process multipart file: ${error.message}`,
        );
      }
    }

    // Update the resource with all data (including new file URLs)
    this.logger.log(`💾 PATCH: Updating resource ${id} with data:`, {
      title: dtoData.title,
      bucketUrl: dtoData.bucketUrl,
      fileKey: dtoData.fileKey,
      format: dtoData.format,
    });

    const resource = await this.resourcesService.update(id, dtoData);

    // Then handle file upload if present
    if (file && file.buffer && file.buffer.length > 0) {
      try {
        // Delete existing image attachment if any
        const existingAttachments =
          await this.attachmentsService.getAttachments('Resource', id);
        const existingImage = existingAttachments.find(
          (att) => att.field === 'image',
        );
        if (existingImage) {
          await this.attachmentsService.deleteAttachment(
            existingImage.attachmentId,
          );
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

    this.logger.log(`✅ PATCH: Resource updated successfully: ${id}`);
    this.logger.log(
      `✅ PATCH: Final resource bucketUrl: ${resource.bucketUrl}`,
    );
    this.logger.log(`✅ PATCH: Final resource fileKey: ${resource.fileKey}`);
    this.logger.log(
      `✅ PATCH: Final resource directUrl: ${resource.directUrl}`,
    );

    // 🔍 VERIFICATION: Double-check the database was actually updated
    try {
      const verificationResource = await this.resourcesService.findOne(
        id,
        req.user,
      );
      this.logger.log(
        `🔍 VERIFICATION: Database bucketUrl: ${verificationResource.bucketUrl}`,
      );
      this.logger.log(
        `🔍 VERIFICATION: Database fileKey: ${verificationResource.fileKey}`,
      );
      this.logger.log(
        `🔍 VERIFICATION: Database directUrl: ${verificationResource.directUrl}`,
      );

      if (
        dtoData.bucketUrl &&
        verificationResource.bucketUrl !== dtoData.bucketUrl
      ) {
        this.logger.error(
          `❌ DATABASE MISMATCH: Expected ${dtoData.bucketUrl}, got ${verificationResource.bucketUrl}`,
        );
      }
    } catch (verifyError) {
      this.logger.error(`❌ VERIFICATION FAILED: ${verifyError.message}`);
    }

    return resource;
  }

  @Put(':id')
  @RequirePermissions(
    RESOURCE_PERMISSIONS.RESOURCE_EDIT,
    RESOURCE_PERMISSIONS.RESOURCE_EDIT,
  )
  @UseInterceptors(FileInterceptor('images'))
  @ApiOperation({ summary: 'Update a resource (complete replacement)' })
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
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid input data',
  })
  async updateResource(
    @Param('id') id: string,
    @Body() updateResourceDto: UpdateResourceDto,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: any,
  ): Promise<ResourceResponseDto> {
    // Extract data from request body (multipart or JSON request)
    const dtoData: any = {
      ...updateResourceDto,
      ...(req.body || {}),
    };

    // Get the current resource format to determine file handling
    const currentResource = await this.resourcesService.findOne(id, req.user);
    const format = dtoData.format || currentResource.format;

    // Handle file upload (direct file or fileKey from previous multipart upload)
    if (file && file.buffer && file.buffer.length > 0) {
      // Direct file upload via multipart form
      try {
        // Delete old file if it exists
        if (currentResource.fileKey) {
          const bucketName =
            process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
          try {
            await this.spacesService.deleteFile(
              bucketName,
              currentResource.fileKey,
            );
          } catch (deleteError) {
            this.logger.warn(
              `Failed to delete old file: ${deleteError.message}`,
            );
          }
        }

        // Upload new file directly to Digital Ocean
        const uploadResult = await this.uploadNonVideoFileToDigitalOcean(
          file,
          id,
        );
        dtoData.bucketUrl = uploadResult.url;
        dtoData.fileKey = uploadResult.key;
      } catch (error) {
        this.logger.error(`Failed to upload file: ${error.message}`);
        throw new BadRequestException(
          `Failed to upload file: ${error.message}`,
        );
      }
    } else if (dtoData.fileKey) {
      // FileKey from previous multipart upload
      try {
        // Delete old file if it exists and is different
        if (
          currentResource.fileKey &&
          currentResource.fileKey !== dtoData.fileKey
        ) {
          const bucketName =
            process.env.RESOURCES_BUCKET_NAME || 'stellar-resources';
          try {
            await this.spacesService.deleteFile(
              bucketName,
              currentResource.fileKey,
            );
          } catch (deleteError) {
            this.logger.warn(
              `Failed to delete old file: ${deleteError.message}`,
            );
          }
        }

        // Move file from uploads/ to final location
        const processResult = await this.processMultipartFileForResource(
          dtoData.fileKey,
          id,
          format,
        );
        dtoData.bucketUrl = processResult.url;
        dtoData.fileKey = processResult.key;
      } catch (error) {
        this.logger.error(`Failed to process file: ${error.message}`);
        throw new BadRequestException(
          `Failed to process file: ${error.message}`,
        );
      }
    }

    // Update the resource with all data
    const resource = await this.resourcesService.update(id, dtoData);
    return resource;
  }

  @Delete(':id')
  @RequirePermissions(
    RESOURCE_PERMISSIONS.RESOURCE_DELETE,
    RESOURCE_PERMISSIONS.RESOURCE_DELETE,
  )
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
  @RequirePermissions(RESOURCE_PERMISSIONS.RESOURCE_VIEW)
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

  @Get(':id/download')
  @RequirePermissions(RESOURCE_PERMISSIONS.RESOURCE_VIEW)
  @ApiOperation({
    summary: 'Download resource file',
    description: 'Downloads the resource file with proper headers to force download instead of opening in browser',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'File downloaded successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async downloadFile(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    return this.resourcesService.downloadFile(id, res);
  }

  @Get(':id/download-package')
  @RequirePermissions(RESOURCE_PERMISSIONS.RESOURCE_VIEW)
  @ApiOperation({
    summary: 'Download complete resource package (PDF + Attachments as ZIP)',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resource package downloaded successfully',
  })
  @ApiResponse({
    status: HttpStatus.NOT_FOUND,
    description: 'Resource not found',
  })
  async downloadResourcePackage(
    @Param('id') id: string,
    @Res() res: Response,
  ): Promise<void> {
    return this.resourcesService.downloadResourcePackage(id, res);
  }
}
