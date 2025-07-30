import {
  Controller,
  Get,
  Param,
  Res,
  UseGuards,
  NotFoundException,
  InternalServerErrorException,
} from '@nestjs/common';
import { Response } from 'express';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { AttachmentsService } from '../services/attachments.service';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { Public } from '../../../common/decorators/public.decorator';
import { join } from 'path';
import { existsSync } from 'fs';

@ApiTags('Attachments')
@Controller('attachments')
export class AttachmentsController {
  constructor(
    private readonly attachmentsService: AttachmentsService,
  ) {}

  @Get('file/:fileName')
  @Public()
  @ApiOperation({ summary: 'Get attachment file by fileName' })
  @ApiResponse({
    status: 200,
    description: 'File served successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'File not found',
  })
  async getFileByFileName(@Param('fileName') fileName: string, @Res() res: Response) {
    try {
      // Construct file path - assuming it's in resource folder
      const filePath = join(process.cwd(), 'uploads', 'resource', fileName);
      
      console.log('🔍 DEBUG: Serving file by name:', filePath);
      
      // Check if file exists
      if (!existsSync(filePath)) {
        console.log('❌ File not found:', filePath);
        throw new NotFoundException('File not found on disk');
      }

      console.log('✅ File found, serving...');

      // Set appropriate headers
      res.setHeader('Content-Type', 'image/jpeg');
      res.setHeader('Cache-Control', 'public, max-age=31536000');

      // Serve the file
      res.sendFile(filePath);
    } catch (error) {
      console.error('❌ Error serving file:', error.message);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to serve file');
    }
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get attachment file by ID' })
  @ApiResponse({
    status: 200,
    description: 'File served successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Attachment not found',
  })
  async getAttachmentFile(@Param('id') id: string, @Res() res: Response) {
    try {
      const attachment = await this.attachmentsService.getAttachment(id);
      
      // Construct file path - normalize the path
      const filePath = join(process.cwd(), attachment.filePath.replace(/\\/g, '/'));
      
      console.log('🔍 DEBUG: Serving file:', filePath);
      
      // Check if file exists
      if (!existsSync(filePath)) {
        console.log('❌ File not found:', filePath);
        throw new NotFoundException('File not found on disk');
      }

      console.log('✅ File found, serving...');

      // Set appropriate headers
      res.setHeader('Content-Type', attachment.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${attachment.originalName}"`);
      res.setHeader('Cache-Control', 'public, max-age=31536000'); // Cache for 1 year

      // Serve the file
      res.sendFile(filePath);
    } catch (error) {
      console.error('❌ Error serving file:', error.message);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to serve file');
    }
  }

  @Get(':id/download')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Download attachment file' })
  @ApiResponse({
    status: 200,
    description: 'File downloaded successfully',
  })
  @ApiResponse({
    status: 404,
    description: 'Attachment not found',
  })
  async downloadAttachment(@Param('id') id: string, @Res() res: Response) {
    try {
      const attachment = await this.attachmentsService.getAttachment(id);
      
      // Increment download count
      await this.attachmentsService.incrementDownloadCount(id);
      
      // Construct file path
      const filePath = join(process.cwd(), attachment.filePath);
      
      // Check if file exists
      if (!existsSync(filePath)) {
        throw new NotFoundException('File not found on disk');
      }

      // Set appropriate headers for download
      res.setHeader('Content-Type', attachment.mimeType);
      res.setHeader('Content-Disposition', `attachment; filename="${attachment.originalName}"`);

      // Serve the file
      res.sendFile(filePath);
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to download file');
    }
  }
} 