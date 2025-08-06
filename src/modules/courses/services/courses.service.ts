import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from '../entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CreateCourseDto } from '../dto/create-course.dto';
import { UpdateCourseDto } from '../dto/update-course.dto';
import { UploadFileDto, FileType } from '../dto/upload-file.dto'; // Add FileType import
import { CourseRepository } from '../repositories/course.repository';
import { SpacesService } from './spaces.service';
import { FileResponseDto } from '../dto/file-response.dto';
import { MuxService } from './mux.service';

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly courseRepo: CourseRepository,
    private readonly spacesService: SpacesService,
    private readonly muxService: MuxService, // Add this line
  ) {}

  async create(createCourseDto: CreateCourseDto): Promise<Course> {
    // Extract instructorId from DTO
    const { instructorId, ...courseData } = createCourseDto;
    
    // Create course object
    const course = this.courseRepository.create(courseData);
    
    // If instructorId is provided, find and set the instructor
    if (instructorId) {
      const instructor = await this.userRepository.findOne({
        where: { userId: instructorId }
      });
      
      if (!instructor) {
        throw new NotFoundException(`Instructor with ID ${instructorId} not found`);
      }
      
      course.instructor = instructor;
    }
    
    // Save the course first to get the courseId
    const savedCourse = await this.courseRepository.save(course);
    
    try {
      // Create DigitalOcean Spaces bucket for the course
      const bucketName = await this.spacesService.createCourseBucket(
        savedCourse.courseId,
        savedCourse.title || 'Untitled Course'
      );
      
      // Update the course with bucket URL
      const bucketUrl = `https://${bucketName}.nyc3.digitaloceanspaces.com`;
      
      await this.courseRepository.update(savedCourse.courseId, {
        bucketUrl,
      });
      
      // Return the updated course
      return this.findOne(savedCourse.courseId);
    } catch (error) {
      // If bucket creation fails, delete the course and throw error
      await this.courseRepository.remove(savedCourse);
      throw new Error(`Failed to create course: ${error.message}`);
    }
  }

  async findAll(search?: string): Promise<Course[]> {
    return this.courseRepo.findAll(search);
  }

  async findOne(courseId: string): Promise<Course> {
    const course = await this.courseRepo.findOne(courseId);
    if (!course) {
      throw new NotFoundException('Course not found');
    }
    return course;
  }

  async update(courseId: string, updateCourseDto: UpdateCourseDto): Promise<Course> {
    const course = await this.findOne(courseId);
    
    // Extract instructorId from DTO
    const { instructorId, ...updateData } = updateCourseDto;
    
    // Create the update object with proper typing
    const updateObject: Partial<Course> = { ...updateData };
    
    // If instructorId is provided, find and set the instructor
    if (instructorId !== undefined) {
      if (instructorId) {
        const instructor = await this.userRepository.findOne({
          where: { userId: instructorId }
        });
        
        if (!instructor) {
          throw new NotFoundException(`Instructor with ID ${instructorId} not found`);
        }
        
        updateObject.instructor = instructor;
      } else {
        // If instructorId is null/empty, remove the instructor
        updateObject.instructor = undefined;
      }
    }
    
    const updatedCourse = await this.courseRepo.update(courseId, updateObject);
    if (!updatedCourse) {
      throw new NotFoundException('Course not found');
    }
    return updatedCourse;
  }

  async remove(courseId: string): Promise<void> {
    const course = await this.findOne(courseId);
    
    try {
      // Delete the DigitalOcean Spaces bucket if it exists
      if (course.bucketUrl) {
        const bucketName = this.spacesService.extractBucketNameFromUrl(course.bucketUrl);
        if (bucketName) {
          await this.spacesService.deleteCourseBucket(bucketName);
        }
      }
      
      // Delete the course from database
      const deleted = await this.courseRepo.delete(courseId);
      if (!deleted) {
        throw new NotFoundException('Course not found');
      }
    } catch (error) {
      throw new Error(`Failed to delete course: ${error.message}`);
    }
  }

  /**
   * Upload a file to a course's DigitalOcean bucket and update manifest
   */
  async uploadFile(courseId: string, uploadFileDto: UploadFileDto): Promise<FileResponseDto> {
    console.log('TEST LOG - SERVICE CALLED');
    console.log('=== DEBUG: uploadFile called ===');
    console.log('fileType:', uploadFileDto.fileType);
    console.log('fileType type:', typeof uploadFileDto.fileType);
    console.log('fileType === "video":', uploadFileDto.fileType === 'video');
    console.log('fileType === FileType.VIDEO:', uploadFileDto.fileType === FileType.VIDEO);
    console.log('FileType.VIDEO:', FileType.VIDEO);
    console.log('fileTitle:', uploadFileDto.fileTitle);
    console.log('original path:', uploadFileDto.path);
    console.log('content length:', uploadFileDto.content?.length || 0);
    
    // Add a simple test to see if we get here
    console.log('ABOUT TO FIND COURSE...');
    
    const course = await this.findOne(courseId);
    
    console.log('COURSE FOUND:', course.courseId);
    
    if (!course.bucketUrl) {
      console.log('NO BUCKET URL FOUND');
      throw new NotFoundException('Course bucket not configured');
    }

    console.log('BUCKET URL:', course.bucketUrl);
    
    const bucketName = this.spacesService.extractBucketNameFromUrl(course.bucketUrl);
    if (!bucketName) {
      console.log('INVALID BUCKET URL FORMAT');
      throw new Error('Invalid bucket URL format');
    }

    console.log('BUCKET NAME:', bucketName);

    // Generate the actual file path using fileTitle if provided
    let actualFilePath = uploadFileDto.path;
    if (uploadFileDto.fileTitle) {
      const pathParts = uploadFileDto.path.split('/');
      
      // Determine the correct extension
      let extension: string;
      if (uploadFileDto.fileType === 'video') {
        extension = '.json';
      } else {
        // For non-video files, preserve the original extension from the path
        const originalExtension = uploadFileDto.path.split('.').pop()?.toLowerCase();
        if (originalExtension && originalExtension !== 'html') {
          extension = `.${originalExtension}`;
        } else {
          extension = '.html'; // Default for HTML files
        }
      }
      
      const fileName = uploadFileDto.fileTitle.replace(/[^a-zA-Z0-9-]/g, '-').toLowerCase() + extension;
      pathParts[pathParts.length - 1] = fileName;
      actualFilePath = pathParts.join('/');
      console.log('extension chosen:', extension);
      console.log('fileName generated:', fileName);
      console.log('actualFilePath:', actualFilePath);
    }

    console.log('final actualFilePath:', actualFilePath);
    console.log('fileType comparison:', uploadFileDto.fileType === 'video');

    let fileUrl: string;
    let fileSize: number;
    let contentType: string;

    if (uploadFileDto.fileType === 'video') {
      console.log('=== Processing as VIDEO ===');
      // Handle video upload to MUX
      const videoBuffer = Buffer.from(uploadFileDto.content, 'base64');
      const fileName = actualFilePath.split('/').pop()?.replace('.json', '.mp4') || 'video.mp4';
      
      console.log('fileName for MUX:', fileName);
      console.log('videoBuffer length:', videoBuffer.length);
      
      try {
        const muxData = await this.muxService.uploadVideo(videoBuffer, fileName);
        console.log('MUX upload successful:', muxData);
        
        // Create video metadata JSON
        const videoMetadata = {
          playbackId: muxData.playbackId,
          assetId: muxData.assetId,
          status: muxData.status,
          duration: muxData.duration,
          aspectRatio: muxData.aspectRatio,
          mp4Url: muxData.mp4Url,
          uploadedAt: new Date().toISOString(),
          fileName: fileName,
        };

        // Upload metadata JSON to DigitalOcean
        const { url, size } = await this.spacesService.uploadFile(
          bucketName,
          actualFilePath,
          JSON.stringify(videoMetadata, null, 2),
          'application/json'
        );

        fileUrl = url;
        fileSize = size;
        contentType = 'application/json';
        console.log('Video metadata uploaded to DigitalOcean:', { fileUrl, fileSize, contentType });
      } catch (error) {
        console.error('MUX upload failed:', error);
        throw error;
      }
    } else {
      console.log('=== Processing as REGULAR FILE ===');
      // Handle regular file upload
      contentType = uploadFileDto.contentType || this.getContentTypeFromPath(actualFilePath);
      
      console.log('Content type detected:', contentType);
      
      const { url, size } = await this.spacesService.uploadFile(
        bucketName,
        actualFilePath,
        uploadFileDto.content, // Pass base64 content directly
        contentType
      );

      fileUrl = url;
      fileSize = size;
    }

    // Update manifest using the actual file path
    await this.updateFileInManifest(courseId, actualFilePath, fileUrl, fileSize, contentType, uploadFileDto);

    return {
      path: actualFilePath,
      url: fileUrl,
      size: fileSize,
      contentType,
    };
  }

  /**
   * Get a file from a course's DigitalOcean bucket
   */
  async getFile(courseId: string, filePath: string): Promise<{ content: string; contentType: string; size: number }> {
    const course = await this.findOne(courseId);
    
    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(course.bucketUrl);
    if (!bucketName) {
      throw new Error('Invalid bucket URL format');
    }

    return await this.spacesService.getFile(bucketName, filePath);
  }

  /**
   * Update file metadata in the course manifest using file path
   */
  private async updateFileInManifest(
    courseId: string, 
    filePath: string, 
    fileUrl: string, 
    fileSize: number, 
    contentType: string,
    uploadFileDto: UploadFileDto
  ): Promise<void> {
    const course = await this.findOne(courseId);
    
    if (!course.manifest) {
      throw new Error('Course manifest not found');
    }

    const manifest = course.manifest;
    
    // Parse file path: "module-1/lesson-1/lecture.html"
    const pathParts = filePath.split('/');
    if (pathParts.length < 3) {
      throw new Error('Invalid file path format. Expected: module-X/lesson-Y/filename');
    }

    const moduleSlug = pathParts[0]; // "module-1"
    const lessonSlug = pathParts[1]; // "lesson-1"
    const fileName = pathParts[2]; // "lecture.html"

    // Extract module and lesson numbers
    const moduleMatch = moduleSlug.match(/module-(\d+)/);
    const lessonMatch = lessonSlug.match(/lesson-(\d+)/);
    
    if (!moduleMatch || !lessonMatch) {
      throw new Error('Invalid module or lesson format in path');
    }

    const moduleOrder = parseInt(moduleMatch[1]);
    const lessonOrder = parseInt(lessonMatch[1]);

    // Find the module
    const moduleIndex = manifest.modules.findIndex(m => m.order === moduleOrder);
    if (moduleIndex === -1) {
      throw new Error(`Module with order ${moduleOrder} not found`);
    }

    // Find the lesson
    const lessonIndex = manifest.modules[moduleIndex].lessons.findIndex(l => l.order === lessonOrder);
    if (lessonIndex === -1) {
      throw new Error(`Lesson with order ${lessonOrder} not found`);
    }

    // Find existing file by path or create new one
    const fileIndex = manifest.modules[moduleIndex].lessons[lessonIndex].files.findIndex(f => f.path === filePath);
    
    const fileData = {
      order: fileIndex !== -1 ? manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex].order : 
             manifest.modules[moduleIndex].lessons[lessonIndex].files.length + 1,
      title: uploadFileDto.fileTitle || (fileIndex !== -1 ? manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex].title : `File ${fileName}`),
      type: uploadFileDto.fileType || 'lecture',
      path: filePath,
      url: fileUrl,
      size: fileSize,
      contentType: contentType,
      uploadedAt: new Date().toISOString()
    };

    if (fileIndex !== -1) {
      // Update existing file
      manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex] = {
        ...manifest.modules[moduleIndex].lessons[lessonIndex].files[fileIndex],
        ...fileData
      };
    } else {
      // Add new file
      manifest.modules[moduleIndex].lessons[lessonIndex].files.push(fileData);
    }

    // Save updated manifest
    await this.courseRepository.update(courseId, { manifest });
  }

  /**
   * Determine content type from file path
   */
  private getContentTypeFromPath(path: string): string {
    const extension = path.split('.').pop()?.toLowerCase() || '';
    console.log('=== getContentTypeFromPath ===');
    console.log('path:', path);
    console.log('extension:', extension);
    
    const contentTypes: { [key: string]: string } = {
      'html': 'text/html',
      'htm': 'text/html',
      'css': 'text/css',
      'js': 'application/javascript',
      'json': 'application/json',
      'txt': 'text/plain',
      'md': 'text/markdown',
      'xml': 'application/xml',
      'svg': 'image/svg+xml',
      'png': 'image/png',
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'gif': 'image/gif',
      'pdf': 'application/pdf',
      'mp4': 'video/mp4',
      'mp3': 'audio/mpeg',
      'wav': 'audio/wav',
      'vtt': 'text/vtt',
      // Add Office document extensions
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'xls': 'application/vnd.ms-excel',
      'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'ppt': 'application/vnd.ms-powerpoint',
      'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      // Add more common file types
      'zip': 'application/zip',
      'rar': 'application/x-rar-compressed',
      'avi': 'video/avi',
      'mov': 'video/mov',
    };

    const contentType = contentTypes[extension] || 'application/octet-stream';
    console.log('detected contentType:', contentType);
    return contentType;
  }

  async deleteFile(courseId: string, filePath: string): Promise<void> {
    const course = await this.findOne(courseId);
    
    if (!course.bucketUrl) {
      throw new NotFoundException('Course bucket not configured');
    }

    const bucketName = this.spacesService.extractBucketNameFromUrl(course.bucketUrl);
    if (!bucketName) {
      throw new Error('Invalid bucket URL format');
    }

    // Delete from DigitalOcean
    await this.spacesService.deleteFile(bucketName, filePath);
    
    // Remove from manifest
    await this.removeFileFromManifest(courseId, filePath);
  }

  private async removeFileFromManifest(courseId: string, filePath: string): Promise<void> {
    const course = await this.findOne(courseId);
    
    if (!course.manifest) {
      throw new Error('Course manifest not found');
    }

    const manifest = course.manifest;
    
    // Find and remove the file from manifest
    for (const module of manifest.modules) {
      for (const lesson of module.lessons) {
        const fileIndex = lesson.files.findIndex(f => f.path === filePath);
        if (fileIndex !== -1) {
          lesson.files.splice(fileIndex, 1);
          await this.courseRepository.update(courseId, { manifest });
          return;
        }
      }
    }
  }

  /**
   * Check if a content type represents a binary file
   */
  private isBinaryFile(contentType: string): boolean {
    const binaryTypes = [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-powerpoint',
      'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      'image/png',
      'image/jpeg',
      'image/gif',
      'image/svg+xml',
      'video/mp4',
      'video/avi',
      'video/mov',
      'audio/mpeg',
      'audio/wav',
      'application/zip',
      'application/x-rar-compressed',
      'application/octet-stream'
    ];
    
    return binaryTypes.includes(contentType);
  }
}