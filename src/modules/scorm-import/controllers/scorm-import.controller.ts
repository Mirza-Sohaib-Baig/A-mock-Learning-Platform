import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Body,
  UseInterceptors,
  UploadedFile,
  Query,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiConsumes,
  ApiBearerAuth,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { ScormImportService } from '../services/scorm-import.service';
import {
  ImportCourseDto,
  RecentImportDto,
  ImportStatusDto,
} from '../dto/scorm-import.dto';

import { Logger } from '@nestjs/common';

@ApiTags('SCORM Import')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('scorm-import')
export class ScormImportController {
  private readonly logger = new Logger(ScormImportController.name);

  constructor(private readonly scormImportService: ScormImportService) {}

  @Post('upload')
  @HttpCode(HttpStatus.CREATED)
  @UseInterceptors(FileInterceptor('file'))
  @ApiOperation({
    summary: 'Upload and validate SCORM package',
    description:
      'Upload a SCORM package (.zip) and validate its structure and manifest',
  })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'SCORM package uploaded and validated successfully',
    schema: {
      type: 'object',
      properties: {
        importId: { type: 'string', description: 'Unique import identifier' },
        validationResult: {
          type: 'object',
          properties: {
            isValid: { type: 'boolean' },
            scormVersion: { type: 'string' },
            errors: { type: 'array', items: { type: 'string' } },
            preview: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                description: { type: 'string' },
                totalModules: { type: 'number' },
                totalLessons: { type: 'number' },
                estimatedDuration: { type: 'number' },
              },
            },
          },
        },
      },
    },
  })
  @ApiResponse({ status: 400, description: 'Invalid file or SCORM package' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async uploadScormPackage(
    @UploadedFile() file: Express.Multer.File,
    @Body() importSettings: ImportCourseDto,
    @Request() req: any,
  ) {
    if (!file) {
      throw new Error('No file uploaded');
    }

    return await this.scormImportService.startImport(
      file,
      req.user.userId,
      importSettings,
    );
  }

  @Post(':importId/complete')
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Complete SCORM import process',
    description:
      'Start the import process and create course from validated SCORM package. This operation runs asynchronously - use the status endpoint to check progress.',
  })
  @ApiResponse({
    status: 202,
    description: 'SCORM import accepted and processing started',
    schema: {
      type: 'object',
      properties: {
        importId: { type: 'string', description: 'Import ID' },
        status: { type: 'string', description: 'Current status (processing)' },
        message: {
          type: 'string',
          description: 'Information message about polling the status endpoint',
        },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Import not found' })
  @ApiResponse({
    status: 400,
    description: 'Import cannot be completed or file upload failed',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', description: 'Error message' },
        error: { type: 'string', description: 'Error details' },
        statusCode: { type: 'number', description: 'HTTP status code' },
      },
    },
  })
  async completeImport(
    @Param('importId') importId: string,
    @Request() req: any,
  ) {
    // Check if user is an instructor
    const isInstructor = req.user.roles?.includes('instructor');
    const instructorId = isInstructor ? req.user.userId : undefined;

    if (isInstructor && instructorId) {
      this.logger.log(
        `Instructor ${instructorId} is importing SCORM course ${importId} - will assign course to instructor`,
      );
    }

    return await this.scormImportService.completeImport(
      importId,
      req.user.userId,
      instructorId,
    );
  }

  @Get(':importId/status')
  @ApiOperation({
    summary: 'Get import status',
    description: 'Get the current status and progress of a SCORM import',
  })
  @ApiResponse({
    status: 200,
    description: 'Import status retrieved successfully',
    type: ImportStatusDto,
  })
  @ApiResponse({ status: 404, description: 'Import not found' })
  async getImportStatus(
    @Param('importId') importId: string,
    @Request() req: any,
  ) {
    return await this.scormImportService.getImportStatus(
      importId,
      req.user.userId,
    );
  }

  @Get('recent')
  @ApiOperation({
    summary: 'Get recent imports',
    description: 'Get list of recent SCORM imports for the current user',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of imports to return (default: 10)',
  })
  @ApiResponse({
    status: 200,
    description: 'Recent imports retrieved successfully',
    type: [RecentImportDto],
  })
  async getRecentImports(
    @Query('limit') limit: number = 10,
    @Request() req: any,
  ) {
    return await this.scormImportService.getRecentImports(
      req.user.userId,
      limit,
    );
  }

  @Get(':importId')
  @ApiOperation({
    summary: 'Get import details',
    description: 'Get detailed information about a specific SCORM import',
  })
  @ApiResponse({
    status: 200,
    description: 'Import details retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'Import not found' })
  async getImportDetails(
    @Param('importId') importId: string,
    @Request() req: any,
  ) {
    return await this.scormImportService.getImportDetails(
      importId,
      req.user.userId,
    );
  }

  @Delete(':importId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Cancel import',
    description: 'Cancel a pending or in-progress SCORM import',
  })
  @ApiResponse({ status: 204, description: 'Import cancelled successfully' })
  @ApiResponse({ status: 404, description: 'Import not found' })
  @ApiResponse({ status: 400, description: 'Import cannot be cancelled' })
  async cancelImport(@Param('importId') importId: string, @Request() req: any) {
    await this.scormImportService.cancelImport(importId, req.user.userId);
  }

  @Get('admin/all')
  @ApiOperation({
    summary: 'Get all imports (Admin)',
    description: 'Get all SCORM imports across all users (admin only)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of imports to return (default: 50)',
  })
  @ApiQuery({
    name: 'offset',
    required: false,
    type: Number,
    description: 'Number of imports to skip (default: 0)',
  })
  @ApiResponse({
    status: 200,
    description: 'All imports retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        imports: { type: 'array' },
        total: { type: 'number' },
      },
    },
  })
  async getAllImports(
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
  ) {
    return await this.scormImportService.getAllImports(limit, offset);
  }

  @Post(':importId/fix')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Fix stuck import (Debug)',
    description:
      'Fix imports that are stuck in pending status after validation',
  })
  @ApiResponse({
    status: 200,
    description: 'Import status fixed successfully',
  })
  async fixStuckImport(
    @Param('importId') importId: string,
    @Request() req: any,
  ) {
    await this.scormImportService.fixStuckImport(importId, req.user.userId);
    return { message: 'Import status fixed' };
  }
}
