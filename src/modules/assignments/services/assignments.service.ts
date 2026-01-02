import {
  Injectable,
  Logger,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AssignmentInstance } from '../entities/assignment-instance.entity';
import {
  SubmitAssignmentFormDataDto,
  RequirementSubmissionDto,
  AssignmentSubmissionResponseDto,
  RequirementSubmissionResultDto,
} from '../dto/submit-assignment.dto';
import { AttachmentsService } from '../../attachments/services/attachments.service';
import { AttachmentType } from '../../attachments/entities/attachment.entity';
import { CoursesService } from '../../courses/services/courses.service';
import { SpacesService } from '../../courses/services/spaces.service';
import { TenantFilterUtils } from '../../../common/utils/tenant-filter.utils';
import { Express } from 'express';
import { v4 as uuidv4 } from 'uuid';
import {
  AssignmentSubmissionListResponseDto,
  AssignmentSubmissionItemDto,
} from '../dto/assignment-submission-list.dto';
import {
  LearnerAssignmentSubmissionListResponseDto,
  LearnerAssignmentSubmissionItemDto,
} from '../dto/learner-assignment-submission-list.dto';
import {
  AssignmentSubmissionDetailResponseDto,
  LearnerInfoDto,
  AssignmentInfoDto,
  SubmissionInfoDto,
  RequirementDetailDto,
} from '../dto/assignment-submission-detail.dto';
import {
  GradeAssignmentDto,
  GradeAssignmentResponseDto,
} from '../dto/grade-assignment.dto';

@Injectable()
export class AssignmentsService {
  private readonly logger = new Logger(AssignmentsService.name);

  constructor(
    @InjectRepository(AssignmentInstance)
    private assignmentInstanceRepository: Repository<AssignmentInstance>,
    private attachmentsService: AttachmentsService,
    private coursesService: CoursesService,
    private spacesService: SpacesService,
  ) {}

  async submitAssignment(
    courseId: string,
    assignmentPath: string,
    submitDto: SubmitAssignmentFormDataDto,
    files: { files?: Express.Multer.File[]; zipFiles?: Express.Multer.File[] },
    userId: string,
  ): Promise<AssignmentSubmissionResponseDto> {
    try {
      this.logger.log(
        `Starting assignment submission for user ${userId}, course ${courseId}, path ${assignmentPath}`,
      );
      // 1. Get assignment content from course
      const assignmentContent = await this.getAssignmentContent(
        courseId,
        assignmentPath,
      );

      // 2. Parse requirement submissions from JSON string
      const requirementSubmissions: RequirementSubmissionDto[] = JSON.parse(
        submitDto.requirementSubmissions,
      );
      const metadata = submitDto.metadata ? JSON.parse(submitDto.metadata) : {};

      // 3. Validate assignment settings (due date, attempts, etc.)
      await this.validateAssignmentSettings(
        assignmentContent,
        userId,
        courseId,
        assignmentPath,
      );

      // 4. Process each requirement submission
      const requirementResults: RequirementSubmissionResultDto[] = [];
      const processedSubmissions: any[] = [];

      for (const submission of requirementSubmissions) {
        this.logger.log(
          `Processing submission ${submission.requirementId} of type ${submission.type}`,
        );
        const result = await this.processRequirementSubmission(
          submission,
          files,
          assignmentContent.requirements.find(
            (req) => req.id === submission.requirementId,
          ),
          userId,
        );

        this.logger.log(
          `Result for ${submission.requirementId}: ${JSON.stringify(result)}`,
        );
        requirementResults.push(result);
        const processedSubmission = {
          ...submission,
          result: result.result,
          details: result.details,
        };

        this.logger.log(
          `Processed submission for ${submission.requirementId}: ${JSON.stringify(processedSubmission)}`,
        );
        processedSubmissions.push(processedSubmission);
      }

      // 5. Create or update assignment instance
      this.logger.log(
        `Creating/updating assignment instance with processedSubmissions: ${JSON.stringify(processedSubmissions)}`,
      );
      const assignmentInstance = await this.createOrUpdateAssignmentInstance(
        userId,
        courseId,
        assignmentPath,
        processedSubmissions,
        metadata,
      );
      this.logger.log(
        `Assignment instance saved with ID: ${assignmentInstance.instanceId}`,
      );

      // 6. Return response
      return this.buildSubmissionResponse(
        assignmentInstance,
        requirementResults,
        assignmentContent,
      );
    } catch (error) {
      this.logger.error(
        `Failed to submit assignment: ${error.message}`,
        error.stack,
      );
      this.logger.error(`Error details: ${JSON.stringify(error)}`);

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        `Failed to submit assignment: ${error.message}`,
      );
    }
  }

  private async getAssignmentContent(
    courseId: string,
    assignmentPath: string,
  ): Promise<any> {
    try {
      const filePath = `${assignmentPath}.json`;
      this.logger.log(
        `Getting assignment content from course ${courseId}, file path: ${filePath}`,
      );
      const fileContent = await this.coursesService.getFile(courseId, filePath);
      const assignmentData = JSON.parse(fileContent.content);

      // Handle nested content structure (some files have content.content)
      let assignmentContent = assignmentData.content;
      
      // If content.content exists and has type 'assignment', use that instead
      if (
        assignmentContent &&
        assignmentContent.content &&
        assignmentContent.content.type === 'assignment'
      ) {
        this.logger.log(
          `Detected nested content structure, unwrapping content.content`,
        );
        assignmentContent = assignmentContent.content;
      }

      if (!assignmentContent || assignmentContent.type !== 'assignment') {
        this.logger.error(
          `Invalid assignment content: ${JSON.stringify(assignmentData)}`,
        );
        throw new BadRequestException('Invalid assignment content');
      }

      this.logger.log(
        `Assignment content loaded successfully with ${assignmentContent.requirements?.length || 0} requirements`,
      );
      return assignmentContent;
    } catch (error) {
      this.logger.error(`Failed to get assignment content: ${error.message}`);
      throw new NotFoundException('Assignment not found');
    }
  }

  private async validateAssignmentSettings(
    assignmentContent: any,
    userId: string,
    courseId: string,
    assignmentPath: string,
  ): Promise<void> {
    const settings = assignmentContent.settings;

    // Check due date
    if (settings.dueDate) {
      const dueDate = new Date(settings.dueDate);
      const now = new Date();

      if (now > dueDate && !settings.allowLateSubmission) {
        throw new BadRequestException(
          'Assignment submission deadline has passed',
        );
      }
    }

    // Check max attempts
    if (settings.maxAttempts > 0) {
      const existingSubmissions = await this.assignmentInstanceRepository.count(
        {
          where: {
            userId,
            courseId,
            assignmentPath,
            submissionStatus: 'submitted',
          },
        },
      );

      if (existingSubmissions >= settings.maxAttempts) {
        throw new BadRequestException(
          `Maximum attempts (${settings.maxAttempts}) exceeded`,
        );
      }
    }
  }

  private async processRequirementSubmission(
    submission: RequirementSubmissionDto,
    files: { files?: Express.Multer.File[]; zipFiles?: Express.Multer.File[] },
    requirement: any,
    userId: string,
  ): Promise<RequirementSubmissionResultDto> {
    try {
      switch (submission.type) {
        case 'file':
          return await this.processFileSubmission(
            submission,
            files.files || [],
            requirement,
            userId,
          );

        case 'zip':
          return await this.processZipSubmission(
            submission,
            files.zipFiles || [],
            requirement,
            userId,
          );

        case 'link':
          return await this.processLinkSubmission(submission, requirement);

        case 'text':
          return await this.processTextSubmission(submission, requirement);

        case 'code':
          return await this.processCodeSubmission(
            submission,
            files.files || [],
            requirement,
            userId,
          );

        default:
          throw new BadRequestException(
            `Unsupported submission type: ${submission.type}`,
          );
      }
    } catch (error) {
      this.logger.error(
        `Failed to process requirement submission: ${error.message}`,
      );
      return {
        requirementId: submission.requirementId,
        type: submission.type,
        result: 'error',
        message: error.message,
        details: null,
      };
    }
  }

  private async processFileSubmission(
    submission: RequirementSubmissionDto,
    files: Express.Multer.File[],
    requirement: any,
    userId: string,
  ): Promise<RequirementSubmissionResultDto> {
    // Find the file for this requirement
    const file = files.find((f) => f.originalname === submission.fileName);

    if (!file) {
      throw new BadRequestException(`File not found: ${submission.fileName}`);
    }

    // Validate file type
    if (requirement.fileTypes && requirement.fileTypes.length > 0) {
      const fileExtension = file.originalname.split('.').pop()?.toLowerCase();
      const allowedExtensions = requirement.fileTypes.map((type: string) =>
        type.toLowerCase(),
      );

      if (!allowedExtensions.includes(fileExtension)) {
        throw new BadRequestException(
          `File type not allowed. Allowed types: ${requirement.fileTypes.join(', ')}`,
        );
      }
    }

    // Validate file size
    if (requirement.maxFileSize) {
      const maxSizeBytes = requirement.maxFileSize * 1024 * 1024; // Convert MB to bytes
      if (file.size > maxSizeBytes) {
        throw new BadRequestException(
          `File size exceeds limit of ${requirement.maxFileSize}MB`,
        );
      }
    }

    // Upload file using attachments service
    this.logger.log(
      `Uploading file for requirement ${submission.requirementId}, user ${userId}`,
    );
    try {
      const attachment = await this.attachmentsService.uploadAttachment({
        file,
        attachableType: 'assignment',
        attachableId: uuidv4(), // Generate a proper UUID for the attachment
        field: 'submission',
        uploadedById: userId,
        type: AttachmentType.OTHER,
      });

      this.logger.log(
        `File uploaded successfully. Attachment ID: ${attachment.attachmentId}, File Path: ${attachment.filePath}`,
      );

      const result = {
        requirementId: submission.requirementId,
        type: 'file',
        result: 'success',
        message: 'File uploaded successfully',
        details: {
          fileName: file.originalname,
          fileSize: file.size,
          uploadUrl: attachment.filePath,
          attachmentId: attachment.attachmentId,
        },
      };

      this.logger.log(`File upload result: ${JSON.stringify(result)}`);
      return result;
    } catch (error) {
      this.logger.error(
        `File upload failed for requirement ${submission.requirementId}: ${error.message}`,
        error.stack,
      );
      return {
        requirementId: submission.requirementId,
        type: 'file',
        result: 'error',
        message: `File upload failed: ${error.message}`,
        details: null,
      };
    }
  }

  private async processZipSubmission(
    submission: RequirementSubmissionDto,
    zipFiles: Express.Multer.File[],
    requirement: any,
    userId: string,
  ): Promise<RequirementSubmissionResultDto> {
    // Similar to file submission but for ZIP files
    const zipFile = zipFiles.find(
      (f) => f.originalname === submission.fileName,
    );

    if (!zipFile) {
      throw new BadRequestException(
        `ZIP file not found: ${submission.fileName}`,
      );
    }

    // Validate ZIP file
    if (
      !zipFile.mimetype.includes('zip') &&
      !zipFile.originalname.endsWith('.zip')
    ) {
      throw new BadRequestException('File must be a ZIP archive');
    }

    // Upload ZIP file
    const attachment = await this.attachmentsService.uploadAttachment({
      file: zipFile,
      attachableType: 'assignment',
      attachableId: submission.requirementId,
      field: 'submission',
      uploadedById: userId,
      type: AttachmentType.OTHER,
    });

    return {
      requirementId: submission.requirementId,
      type: 'zip',
      result: 'success',
      message: 'ZIP file uploaded successfully',
      details: {
        fileName: zipFile.originalname,
        fileSize: zipFile.size,
        uploadUrl: attachment.filePath,
        attachmentId: attachment.attachmentId,
        entryPoint: submission.entryPoint,
      },
    };
  }

  private async processLinkSubmission(
    submission: RequirementSubmissionDto,
    requirement: any,
  ): Promise<RequirementSubmissionResultDto> {
    if (!submission.url) {
      throw new BadRequestException('URL is required for link submission');
    }

    // Basic URL validation
    try {
      new URL(submission.url);
    } catch {
      throw new BadRequestException('Invalid URL format');
    }

    return {
      requirementId: submission.requirementId,
      type: 'link',
      result: 'success',
      message: 'Link submitted successfully',
      details: {
        url: submission.url,
        description: submission.description,
      },
    };
  }

  private async processTextSubmission(
    submission: RequirementSubmissionDto,
    requirement: any,
  ): Promise<RequirementSubmissionResultDto> {
    // Support both textContent and content fields
    const textContent = submission.textContent || submission.content;

    if (!textContent) {
      throw new BadRequestException(
        'Text content is required for text submission',
      );
    }

    return {
      requirementId: submission.requirementId,
      type: 'text',
      result: 'success',
      message: 'Text submitted successfully',
      details: {
        textContent: textContent,
        format: submission.description || 'plain',
        wordCount: textContent.split(' ').length,
      },
    };
  }

  private async processCodeSubmission(
    submission: RequirementSubmissionDto,
    files: Express.Multer.File[],
    requirement: any,
    userId: string,
  ): Promise<RequirementSubmissionResultDto> {
    // Check if this is a URL submission or ZIP file submission
    if (submission.url) {
      // Handle repository URL submission
      return await this.processCodeUrlSubmission(submission, requirement);
    } else if (files.length > 0) {
      // Handle ZIP file submission - look for uploaded ZIP file
      return await this.processCodeZipSubmission(
        submission,
        files,
        requirement,
        userId,
      );
    } else {
      // Neither URL nor file provided
      throw new BadRequestException(
        'Code submission requires either a repository URL or a ZIP file upload',
      );
    }
  }

  private async processCodeUrlSubmission(
    submission: RequirementSubmissionDto,
    requirement: any,
  ): Promise<RequirementSubmissionResultDto> {
    // Validate GitHub/GitLab URL
    if (
      !submission.url ||
      (!submission.url.includes('github.com') &&
        !submission.url.includes('gitlab.com'))
    ) {
      throw new BadRequestException(
        'Only GitHub and GitLab repositories are supported',
      );
    }

    return {
      requirementId: submission.requirementId,
      type: 'code',
      result: 'success',
      message: 'Code repository submitted successfully',
      details: {
        repositoryUrl: submission.url,
        description: submission.description,
        submissionType: 'url',
      },
    };
  }

  private async processCodeZipSubmission(
    submission: RequirementSubmissionDto,
    files: Express.Multer.File[],
    requirement: any,
    userId: string,
  ): Promise<RequirementSubmissionResultDto> {
    // Find the ZIP file for this requirement
    // Look for any ZIP file if no specific filename is provided
    let zipFile: Express.Multer.File | undefined;

    if (submission.fileName) {
      // If filename is specified, find that specific file
      zipFile = files.find((f) => f.originalname === submission.fileName);
      if (!zipFile) {
        throw new BadRequestException(
          `ZIP file not found: ${submission.fileName}`,
        );
      }
    } else {
      // If no filename specified, find any ZIP file in the upload
      zipFile = files.find(
        (f) => f.mimetype.includes('zip') || f.originalname.endsWith('.zip'),
      );
      if (!zipFile) {
        throw new BadRequestException(
          'No ZIP file found in upload for code submission',
        );
      }
    }

    // Validate ZIP file
    if (
      !zipFile.mimetype.includes('zip') &&
      !zipFile.originalname.endsWith('.zip')
    ) {
      throw new BadRequestException(
        'File must be a ZIP archive for code submission',
      );
    }

    // Upload ZIP file using attachments service
    try {
      const attachment = await this.attachmentsService.uploadAttachment({
        file: zipFile,
        attachableType: 'assignment',
        attachableId: uuidv4(), // Generate a proper UUID for the attachment
        field: 'submission',
        uploadedById: userId,
        type: AttachmentType.OTHER,
      });

      this.logger.log(
        `Code ZIP uploaded successfully. Attachment ID: ${attachment.attachmentId}, File Path: ${attachment.filePath}`,
      );

      return {
        requirementId: submission.requirementId,
        type: 'code',
        result: 'success',
        message: 'Code ZIP file uploaded successfully',
        details: {
          fileName: zipFile.originalname,
          fileSize: zipFile.size,
          uploadUrl: attachment.filePath,
          attachmentId: attachment.attachmentId,
          entryPoint: submission.entryPoint,
          description: submission.description,
          submissionType: 'zip',
          downloadUrl: `/api/attachments/${attachment.attachmentId}`,
        },
      };
    } catch (error) {
      this.logger.error(
        `Code ZIP upload failed for requirement ${submission.requirementId}: ${error.message}`,
        error.stack,
      );
      return {
        requirementId: submission.requirementId,
        type: 'code',
        result: 'error',
        message: `Code ZIP upload failed: ${error.message}`,
        details: null,
      };
    }
  }

  private async createOrUpdateAssignmentInstance(
    userId: string,
    courseId: string,
    assignmentPath: string,
    processedSubmissions: any[],
    metadata: any,
  ): Promise<AssignmentInstance> {
    // Check if assignment instance already exists
    let assignmentInstance = await this.assignmentInstanceRepository.findOne({
      where: {
        userId,
        courseId,
        assignmentPath,
      },
    });

    if (assignmentInstance) {
      // Update existing instance
      assignmentInstance.requirementSubmissions = processedSubmissions;
      assignmentInstance.submissionMetadata = metadata;
      assignmentInstance.submissionStatus = 'submitted';
      assignmentInstance.timestamp = new Date();
    } else {
      // Create new instance
      assignmentInstance = this.assignmentInstanceRepository.create({
        userId,
        courseId,
        assignmentPath,
        requirementSubmissions: processedSubmissions,
        submissionMetadata: metadata,
        submissionStatus: 'submitted',
        timestamp: new Date(),
      });
    }

    const savedInstance =
      await this.assignmentInstanceRepository.save(assignmentInstance);
    this.logger.log(
      `Assignment instance saved successfully. ID: ${savedInstance.instanceId}, requirementSubmissions: ${JSON.stringify(savedInstance.requirementSubmissions)}`,
    );
    return savedInstance;
  }

  async getUserSubmissions(
    userId: string,
    courseId: string,
    assignmentPath: string,
  ): Promise<AssignmentSubmissionResponseDto[]> {
    try {
      this.logger.log(
        `Getting submissions for user ${userId}, course ${courseId}, assignment ${assignmentPath}`,
      );

      const submissions = await this.assignmentInstanceRepository.find({
        where: {
          userId,
          courseId,
          assignmentPath,
        },
        order: {
          createdAt: 'DESC',
        },
      });

      this.logger.log(
        `Found ${submissions.length} submissions for user ${userId}`,
      );
      submissions.forEach((submission, index) => {
        this.logger.log(
          `Submission ${index + 1} requirementSubmissions: ${JSON.stringify(submission.requirementSubmissions)}`,
        );
      });

      if (submissions.length === 0) {
        return [];
      }

      // Get assignment content for context
      const assignmentContent = await this.getAssignmentContent(
        courseId,
        assignmentPath,
      );

      // Convert each submission to response format
      const submissionResponses: AssignmentSubmissionResponseDto[] = [];

      for (const submission of submissions) {
        const response = await this.buildSubmissionResponse(
          submission,
          [],
          assignmentContent,
        );
        submissionResponses.push(response);
      }

      return submissionResponses;
    } catch (error) {
      this.logger.error(
        `Failed to get user submissions: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to retrieve submissions');
    }
  }

  async getAssignmentDetails(
    courseId: string,
    assignmentPath: string,
    userId: string,
  ): Promise<any> {
    try {
      this.logger.log(
        `Getting assignment details for course ${courseId}, assignment ${assignmentPath}`,
      );

      // Get assignment content
      const assignmentContent = await this.getAssignmentContent(
        courseId,
        assignmentPath,
      );

      // Get user's submissions for this assignment
      const userSubmissions = await this.getUserSubmissions(
        userId,
        courseId,
        assignmentPath,
      );

      // Get submission statistics
      const submissionStats = await this.getSubmissionStats(
        userId,
        courseId,
        assignmentPath,
        assignmentContent,
      );

      return {
        assignment: assignmentContent,
        userSubmissions,
        submissionStats,
        courseId,
        assignmentPath,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get assignment details: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve assignment details',
      );
    }
  }

  private async getSubmissionStats(
    userId: string,
    courseId: string,
    assignmentPath: string,
    assignmentContent: any,
  ): Promise<any> {
    try {
      const totalSubmissions = await this.assignmentInstanceRepository.count({
        where: {
          userId,
          courseId,
          assignmentPath,
        },
      });

      const submittedCount = await this.assignmentInstanceRepository.count({
        where: {
          userId,
          courseId,
          assignmentPath,
          submissionStatus: 'submitted',
        },
      });

      const gradedCount = await this.assignmentInstanceRepository.count({
        where: {
          userId,
          courseId,
          assignmentPath,
          submissionStatus: 'graded',
        },
      });

      const settings = assignmentContent.settings || {};
      const maxAttempts = settings.maxAttempts || 1;
      const remainingAttempts = Math.max(0, maxAttempts - submittedCount);

      return {
        totalSubmissions,
        submittedCount,
        gradedCount,
        maxAttempts,
        remainingAttempts,
        canSubmit: remainingAttempts > 0,
        isLate: this.checkIfLate(settings.dueDate),
      };
    } catch (error) {
      this.logger.error(`Failed to get submission stats: ${error.message}`);
      return {
        totalSubmissions: 0,
        submittedCount: 0,
        gradedCount: 0,
        maxAttempts: 1,
        remainingAttempts: 1,
        canSubmit: true,
        isLate: false,
      };
    }
  }

  private checkIfLate(dueDate: string): boolean {
    if (!dueDate) return false;
    const due = new Date(dueDate);
    const now = new Date();
    return now > due;
  }

  private async buildSubmissionResponse(
    assignmentInstance: AssignmentInstance,
    requirementResults: RequirementSubmissionResultDto[],
    assignmentContent: any,
  ): Promise<AssignmentSubmissionResponseDto> {
    const settings = assignmentContent.settings;
    const dueDate = settings.dueDate ? new Date(settings.dueDate) : null;
    const isLate = dueDate ? new Date() > dueDate : false;

    // If requirementResults is empty (for existing submissions), build from stored data
    let finalRequirementResults = requirementResults;
    if (
      requirementResults.length === 0 &&
      assignmentInstance.requirementSubmissions
    ) {
      finalRequirementResults =
        await this.buildRequirementResultsFromStoredData(
          assignmentInstance.requirementSubmissions,
          assignmentContent.requirements,
          assignmentInstance.courseId,
          assignmentInstance.assignmentPath,
          assignmentInstance.userId,
        );
    }

    return {
      assignmentInstanceId: assignmentInstance.instanceId,
      courseId: assignmentInstance.courseId,
      assignmentPath: assignmentInstance.assignmentPath,
      status: assignmentInstance.submissionStatus,
      submittedAt: assignmentInstance.timestamp,
      submissionContext: {
        attemptNumber: 1, // TODO: Calculate actual attempt number
        maxAttempts: settings.maxAttempts || 1,
        isLate,
        timeRemaining: dueDate
          ? Math.max(
              0,
              Math.floor((dueDate.getTime() - Date.now()) / (1000 * 60)),
            )
          : 0,
      },
      requirementResults: finalRequirementResults,
      grading: assignmentInstance.gradingInfo,
    };
  }

  private async buildRequirementResultsFromStoredData(
    storedSubmissions: any[],
    assignmentRequirements: any[],
    courseId: string,
    assignmentPath: string,
    userId: string,
  ): Promise<RequirementSubmissionResultDto[]> {
    this.logger.log(
      `Building requirement results from stored data: ${JSON.stringify(storedSubmissions)}`,
    );
    const results: RequirementSubmissionResultDto[] = [];

    for (const submission of storedSubmissions) {
      this.logger.log(
        `Processing stored submission: ${JSON.stringify(submission)}`,
      );
      const requirement = assignmentRequirements.find(
        (req) => req.id === submission.requirementId,
      );

      if (!requirement) {
        this.logger.warn(
          `Requirement not found for ${submission.requirementId}`,
        );
        continue;
      }

      let result: RequirementSubmissionResultDto;

      switch (submission.type) {
        case 'file':
          this.logger.log(
            `Building file result for ${submission.requirementId}, details: ${JSON.stringify(submission.details)}`,
          );

          // Check if this was a failed submission
          if (submission.result === 'error') {
            result = {
              requirementId: submission.requirementId,
              type: 'file',
              result: 'error',
              message: submission.message || 'File upload failed',
              details: {
                fileName: submission.fileName,
                fileSize: null,
                uploadUrl: null,
                attachmentId: null,
                downloadUrl: null,
              },
            };
          } else {
            // Try to get attachmentId from stored data or query attachments
            let attachmentId = submission.details?.attachmentId;
            if (!attachmentId) {
              // Fallback: try to find attachment by user and assignment type
              try {
                const attachments =
                  await this.attachmentsService.getAttachments(
                    'assignment',
                    userId,
                  );
                if (attachments.length > 0) {
                  // Find the most recent assignment attachment for this user
                  const recentAttachment = attachments
                    .filter((att) => att.type === AttachmentType.OTHER)
                    .sort(
                      (a, b) =>
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime(),
                    )[0];

                  if (recentAttachment) {
                    attachmentId = recentAttachment.attachmentId;
                    this.logger.log(
                      `Found attachmentId via fallback: ${attachmentId}`,
                    );
                  }
                }
              } catch (error) {
                this.logger.warn(
                  `Failed to get attachment via fallback: ${error.message}`,
                );
              }
            }

            result = {
              requirementId: submission.requirementId,
              type: 'file',
              result: 'success',
              message: 'File uploaded successfully',
              details: {
                fileName: submission.fileName,
                fileSize: submission.details?.fileSize,
                uploadUrl: submission.details?.uploadUrl,
                attachmentId: attachmentId,
                downloadUrl: attachmentId
                  ? `/api/attachments/${attachmentId}`
                  : null,
              },
            };
          }
          this.logger.log(`Built file result: ${JSON.stringify(result)}`);
          break;

        case 'zip':
          result = {
            requirementId: submission.requirementId,
            type: 'zip',
            result: 'success',
            message: 'ZIP file uploaded successfully',
            details: {
              fileName: submission.fileName,
              fileSize: submission.details?.fileSize,
              uploadUrl: submission.details?.uploadUrl,
              attachmentId: submission.details?.attachmentId,
              entryPoint: submission.entryPoint,
              downloadUrl: submission.details?.attachmentId
                ? `/api/attachments/${submission.details.attachmentId}`
                : null,
            },
          };
          break;

        case 'link':
          result = {
            requirementId: submission.requirementId,
            type: 'link',
            result: 'success',
            message: 'Link submitted successfully',
            details: {
              url: submission.url,
              description: submission.description,
            },
          };
          break;

        case 'text':
          const textContent = submission.textContent || submission.content;
          result = {
            requirementId: submission.requirementId,
            type: 'text',
            result: 'success',
            message: 'Text submitted successfully',
            details: {
              textContent: textContent,
              format: submission.description || 'plain',
              wordCount: textContent?.split(' ').length,
            },
          };
          break;

        case 'code':
          // Check if this was a failed submission
          if (submission.result === 'error') {
            result = {
              requirementId: submission.requirementId,
              type: 'code',
              result: 'error',
              message: submission.message || 'Code submission failed',
              details: {
                fileName: submission.fileName || null,
                repositoryUrl: submission.url || null,
                submissionType: submission.url ? 'url' : 'zip',
                downloadUrl: null,
              },
            };
          } else {
            // Handle successful code submission
            let attachmentId = submission.details?.attachmentId;
            if (!attachmentId && submission.details?.submissionType === 'zip') {
              // Fallback: try to find attachment by user and assignment type
              try {
                const attachments =
                  await this.attachmentsService.getAttachments(
                    'assignment',
                    userId,
                  );
                if (attachments.length > 0) {
                  // Find the most recent assignment ZIP attachment for this user
                  const recentAttachment = attachments
                    .filter((att) => att.type === AttachmentType.OTHER)
                    .sort(
                      (a, b) =>
                        new Date(b.createdAt).getTime() -
                        new Date(a.createdAt).getTime(),
                    )[0];

                  if (recentAttachment) {
                    attachmentId = recentAttachment.attachmentId;
                    this.logger.log(
                      `Found code ZIP attachmentId via fallback: ${attachmentId}`,
                    );
                  }
                }
              } catch (error) {
                this.logger.warn(
                  `Failed to get code ZIP attachment via fallback: ${error.message}`,
                );
              }
            }

            result = {
              requirementId: submission.requirementId,
              type: 'code',
              result: 'success',
              message: submission.message || 'Code submitted successfully',
              details: {
                fileName: submission.fileName,
                repositoryUrl: submission.url,
                entryPoint: submission.details?.entryPoint,
                description: submission.description,
                submissionType:
                  submission.details?.submissionType ||
                  (submission.url ? 'url' : 'zip'),
                fileSize: submission.details?.fileSize,
                uploadUrl: submission.details?.uploadUrl,
                attachmentId: attachmentId,
                downloadUrl: attachmentId
                  ? `/api/attachments/${attachmentId}`
                  : null,
              },
            };
          }
          break;

        default:
          result = {
            requirementId: submission.requirementId,
            type: submission.type,
            result: 'success',
            message: 'Submission completed',
            details: submission.details || {},
          };
      }

      results.push(result);
    }

    return results;
  }

  /**
   * Get all assignment submissions with filtering and pagination
   * Instructors see submissions from their courses, admins see all
   */
  async findAllSubmissions(
    params: {
      page?: number;
      limit?: number;
      learnerId?: string;
      courseId?: string;
      status?: string;
      search?: string;
    },
    currentUser?: any,
  ): Promise<AssignmentSubmissionListResponseDto> {
    const {
      page = 1,
      limit = 10,
      learnerId,
      courseId,
      status,
      search,
    } = params;

    const queryBuilder = this.assignmentInstanceRepository
      .createQueryBuilder('instance')
      .leftJoinAndSelect('instance.user', 'user')
      .leftJoinAndSelect('instance.course', 'course')
      .where('instance.submissionStatus IN (:...statuses)', {
        statuses: ['submitted', 'graded'],
      });

    // Apply permission-based filtering
    const isSuperadmin = currentUser
      ? TenantFilterUtils.isSuperadmin(currentUser)
      : false;

    if (currentUser && !isSuperadmin) {
      const isOrgAdmin =
        currentUser?.userOrganizations?.some(
          (uo: any) => uo.isAdmin === true || uo.role === 'admin',
        ) || false;

      if (isOrgAdmin) {
        // Org admins see all submissions in their organization
        const organizationIds = TenantFilterUtils.getUserOrganizationIds(currentUser);
        if (organizationIds.length > 0) {
          queryBuilder.andWhere(
            'course.organizationId IN (:...organizationIds)',
            { organizationIds },
          );
        } else {
          // No org access, return empty
          return {
            items: [],
            total: 0,
            page,
            limit,
            totalPages: 0,
          };
        }
      } else {
        // Instructors see submissions from courses where they are assigned as instructor
        queryBuilder.andWhere(
          '(course.instructor_id = :instructorId OR course.created_by = :instructorId)',
          { instructorId: currentUser.userId },
        );
      }
    }

    // Apply filters
    if (learnerId) {
      queryBuilder.andWhere('instance.userId = :learnerId', { learnerId });
    }

    if (courseId) {
      queryBuilder.andWhere('instance.courseId = :courseId', { courseId });
    }

    if (status) {
      if (status.toLowerCase() === 'graded') {
        queryBuilder.andWhere('instance.submissionStatus = :gradedStatus', {
          gradedStatus: 'graded',
        });
      } else if (status.toLowerCase() === 'pending') {
        queryBuilder.andWhere('instance.submissionStatus = :submittedStatus', {
          submittedStatus: 'submitted',
        });
      }
    }

    if (search) {
      queryBuilder.andWhere(
        '(user.firstName ILIKE :search OR user.lastName ILIKE :search OR CONCAT(user.firstName, \' \', user.lastName) ILIKE :search OR course.title ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Order by submission date (newest first)
    queryBuilder.orderBy('instance.createdAt', 'DESC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    const instances = await queryBuilder.getMany();

    // Map to response DTOs
    const items: AssignmentSubmissionItemDto[] = [];

    for (const instance of instances) {
      // Get assignment content to get title and totalMarks
      let assignmentTitle = instance.assignmentPath;
      let totalMarks = 0;

      try {
        const assignmentContent = await this.getAssignmentContent(
          instance.courseId,
          instance.assignmentPath,
        );
        assignmentTitle = assignmentContent.title || instance.assignmentPath;
        totalMarks = assignmentContent.totalMarks || 0;
      } catch (error) {
        this.logger.warn(
          `Could not load assignment content for ${instance.assignmentPath}: ${error.message}`,
        );
      }

      const learnerName = `${instance.user?.firstName || ''} ${instance.user?.lastName || ''}`.trim() ||
        instance.user?.email ||
        'Unknown';

      // Determine status
      const isGraded = instance.submissionStatus === 'graded';
      const displayStatus: 'Graded' | 'Pending' = isGraded ? 'Graded' : 'Pending';

      // Format grade
      let grade: string | null = null;
      if (isGraded && instance.gradingInfo) {
        const score = instance.score || instance.gradingInfo.score || 0;
        const percentage = instance.gradingInfo.percentage;
        if (percentage !== undefined) {
          grade = `${score}/${totalMarks} (${percentage.toFixed(1)}%)`;
        } else if (totalMarks > 0) {
          const calculatedPercentage = (score / totalMarks) * 100;
          grade = `${score}/${totalMarks} (${calculatedPercentage.toFixed(1)}%)`;
        } else {
          grade = `${score}`;
        }
      }

      items.push({
        instanceId: instance.instanceId,
        learnerName,
        learnerId: instance.userId,
        courseName: instance.course?.title || 'Unknown Course',
        courseId: instance.courseId,
        assignmentPath: instance.assignmentPath,
        assignmentTitle,
        submittedAt: instance.createdAt,
        grade,
        status: displayStatus,
        totalMarks,
      });
    }

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get detailed submission view with download URLs for files
   */
  async getSubmissionDetail(
    instanceId: string,
    currentUser?: any,
  ): Promise<AssignmentSubmissionDetailResponseDto> {
    const instance = await this.assignmentInstanceRepository.findOne({
      where: { instanceId },
      relations: ['user', 'course', 'course.instructor'],
    });

    if (!instance) {
      throw new NotFoundException('Assignment submission not found');
    }

    // Check permissions
    if (currentUser) {
      const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);
      const isOrgAdmin =
        currentUser?.userOrganizations?.some(
          (uo: any) => uo.isAdmin === true || uo.role === 'admin',
        ) || false;

      if (!isSuperadmin && !isOrgAdmin) {
        // Instructors can view submissions from courses where they are assigned as instructor
        const isCourseInstructor = instance.course?.instructor?.userId === currentUser.userId;
        const isCourseCreator = instance.course?.createdBy === currentUser.userId;
        
        if (!isCourseInstructor && !isCourseCreator) {
          throw new ForbiddenException(
            'You do not have permission to view this submission',
          );
        }
      }
    }

    // Get assignment content
    const assignmentContent = await this.getAssignmentContent(
      instance.courseId,
      instance.assignmentPath,
    );

    // Build learner info
    const learner: LearnerInfoDto = {
      userId: instance.user.userId,
      fullName: `${instance.user.firstName || ''} ${instance.user.lastName || ''}`.trim() ||
        instance.user.email ||
        'Unknown',
      email: instance.user.email,
    };

    // Build assignment info
    const assignment: AssignmentInfoDto = {
      assignmentPath: instance.assignmentPath,
      title: assignmentContent.title || instance.assignmentPath,
      description: assignmentContent.description || null,
      totalMarks: assignmentContent.totalMarks || 0,
      dueDate: assignmentContent.settings?.dueDate
        ? new Date(assignmentContent.settings.dueDate)
        : null,
      maxAttempts: assignmentContent.settings?.maxAttempts || -1,
    };

    // Build submission info
    const submission: SubmissionInfoDto = {
      attemptNumber: 1, // TODO: Track attempt numbers if needed
      submittedAt: instance.createdAt,
      gradedAt: instance.gradingInfo?.gradedAt
        ? new Date(instance.gradingInfo.gradedAt)
        : null,
      score: instance.score || instance.gradingInfo?.score || null,
      percentage: instance.gradingInfo?.percentage || null,
      status: instance.submissionStatus,
      metadata: instance.submissionMetadata || null,
    };

    // Build requirements with submissions
    const requirements: RequirementDetailDto[] = [];
    const requirementSubmissions = instance.requirementSubmissions || [];

    for (const req of assignmentContent.requirements || []) {
      const reqSubmission = requirementSubmissions.find(
        (s: any) => s.requirementId === req.id,
      );

      let userSubmission: RequirementDetailDto['userSubmission'] = null;
      let downloadUrl: string | undefined = undefined;

      if (reqSubmission) {
        if (req.type === 'text') {
          userSubmission = {
            type: 'text',
            textContent: reqSubmission.content || reqSubmission.textContent,
          };
        } else if (req.type === 'file') {
          // Get download URL for file
          // Check attachmentId in multiple possible locations
          const attachmentId =
            reqSubmission.attachmentId ||
            reqSubmission.details?.attachmentId ||
            reqSubmission.details?.attachment?.attachmentId;

          if (attachmentId) {
            // Use the attachment download endpoint
            downloadUrl = `/attachments/${attachmentId}/download`;
          } else if (reqSubmission.downloadUrl) {
            // Use existing downloadUrl if available
            downloadUrl = reqSubmission.downloadUrl;
          } else if (reqSubmission.uploadUrl) {
            // Fallback to uploadUrl if no download URL
            downloadUrl = reqSubmission.uploadUrl;
          } else if (reqSubmission.details?.uploadUrl) {
            // Check in details object
            downloadUrl = reqSubmission.details.uploadUrl;
          }

          userSubmission = {
            type: 'file',
            fileName: reqSubmission.fileName || reqSubmission.details?.fileName,
            fileSize: reqSubmission.fileSize || reqSubmission.details?.fileSize,
            downloadUrl,
          };
        } else if (req.type === 'link') {
          userSubmission = {
            type: 'link',
            url: reqSubmission.url,
            description: reqSubmission.description,
          };
        } else if (req.type === 'code') {
          // Check if code submission has a file attachment (ZIP file)
          const attachmentId =
            reqSubmission.attachmentId ||
            reqSubmission.details?.attachmentId ||
            reqSubmission.details?.attachment?.attachmentId;

          if (attachmentId) {
            // Code submission with file attachment
            downloadUrl = `/attachments/${attachmentId}/download`;
            userSubmission = {
              type: 'code',
              fileName: reqSubmission.fileName || reqSubmission.details?.fileName,
              fileSize: reqSubmission.fileSize || reqSubmission.details?.fileSize,
              downloadUrl,
              codeContent: reqSubmission.codeContent || reqSubmission.content || null,
            };
          } else {
            // Code submission with text content only
            userSubmission = {
              type: 'code',
              codeContent: reqSubmission.codeContent || reqSubmission.content,
            };
          }
        }
      }

      // Get grading info for this requirement
      const gradingInfo = instance.gradingInfo?.requirementGrades || [];
      const reqGrade = gradingInfo.find(
        (g: any) => g.requirementId === req.id,
      );

      requirements.push({
        id: req.id,
        type: req.type,
        title: req.title || req.description || `Requirement ${req.id}`,
        description: req.description || null,
        maxMarks: req.marks || 0,
        awardedMarks: reqGrade?.awardedMarks || null,
        required: req.required !== false,
        userSubmission,
        feedback: reqGrade?.feedback || null,
      });
    }

    return {
      instanceId: instance.instanceId,
      learner,
      assignment,
      submission,
      requirements,
      overallFeedback: instance.gradingInfo?.overallFeedback || null,
      gradedBy: instance.gradingInfo?.gradedBy || null,
    };
  }

  /**
   * Grade an assignment submission
   */
  async gradeSubmission(
    instanceId: string,
    gradeDto: GradeAssignmentDto,
    currentUser?: any,
  ): Promise<GradeAssignmentResponseDto> {
    const instance = await this.assignmentInstanceRepository.findOne({
      where: { instanceId },
      relations: ['course', 'course.instructor'],
    });

    if (!instance) {
      throw new NotFoundException('Assignment submission not found');
    }

    // Check permissions
    if (currentUser) {
      const isSuperadmin = TenantFilterUtils.isSuperadmin(currentUser);
      const isOrgAdmin =
        currentUser?.userOrganizations?.some(
          (uo: any) => uo.isAdmin === true || uo.role === 'admin',
        ) || false;

      if (!isSuperadmin && !isOrgAdmin) {
        // Instructors can grade submissions from courses where they are assigned as instructor
        const isCourseInstructor = instance.course?.instructor?.userId === currentUser.userId;
        const isCourseCreator = instance.course?.createdBy === currentUser.userId;
        
        if (!isCourseInstructor && !isCourseCreator) {
          throw new ForbiddenException(
            'You do not have permission to grade this submission',
          );
        }
      }
    }

    // Validate submission status
    if (
      instance.submissionStatus !== 'submitted' &&
      instance.submissionStatus !== 'graded'
    ) {
      throw new BadRequestException(
        'Can only grade submitted or already graded submissions',
      );
    }

    // Get assignment content
    const assignmentContent = await this.getAssignmentContent(
      instance.courseId,
      instance.assignmentPath,
    );

    // Build requirement map
    const requirementMap = new Map();
    for (const req of assignmentContent.requirements || []) {
      requirementMap.set(req.id, req);
    }

    // Validate all required requirements have grades
    const requiredRequirements = Array.from(requirementMap.values()).filter(
      (req: any) => req.required !== false,
    );
    const gradedRequirementIds = new Set(
      gradeDto.requirementGrades.map((g) => g.requirementId),
    );

    for (const reqReq of requiredRequirements) {
      if (!gradedRequirementIds.has(reqReq.id)) {
        throw new BadRequestException(
          `Required requirement ${reqReq.id} must have marks assigned`,
        );
      }
    }

    // Validate marks and calculate total
    let totalScore = 0;
    const requirementGrades: Array<{
      requirementId: string;
      maxMarks: number;
      awardedMarks: number;
      feedback: string | null;
    }> = [];

    for (const requirementGrade of gradeDto.requirementGrades) {
      const requirement = requirementMap.get(requirementGrade.requirementId);
      if (!requirement) {
        throw new BadRequestException(
          `Requirement ${requirementGrade.requirementId} not found in assignment`,
        );
      }

      const maxMarks = requirement.marks || 0;

      if (
        requirementGrade.awardedMarks < 0 ||
        requirementGrade.awardedMarks > maxMarks
      ) {
        throw new BadRequestException(
          `Awarded marks for requirement ${requirementGrade.requirementId} must be between 0 and ${maxMarks}`,
        );
      }

      totalScore += requirementGrade.awardedMarks;

      requirementGrades.push({
        requirementId: requirementGrade.requirementId,
        maxMarks,
        awardedMarks: requirementGrade.awardedMarks,
        feedback: requirementGrade.feedback || null,
      });
    }

    // Calculate percentage
    const totalMarks = assignmentContent.totalMarks || 0;
    const percentage = totalMarks > 0 ? (totalScore / totalMarks) * 100 : 0;

    // Update instance
    instance.score = totalScore;
    instance.submissionStatus = 'graded';
    instance.gradingInfo = {
      score: totalScore,
      percentage,
      requirementGrades,
      overallFeedback: gradeDto.overallFeedback || null,
      gradedAt: new Date().toISOString(),
      gradedBy: currentUser?.userId || null,
    };

    await this.assignmentInstanceRepository.save(instance);

    return {
      instanceId: instance.instanceId,
      score: totalScore,
      percentage,
      status: 'graded',
      gradedAt: new Date(instance.gradingInfo.gradedAt),
      overallFeedback: instance.gradingInfo.overallFeedback,
      requirementGrades,
    };
  }

  /**
   * Get learner's own assignment submissions with filtering and pagination
   */
  async getMySubmissions(
    userId: string,
    params: {
      page?: number;
      limit?: number;
      courseId?: string;
      status?: string;
    },
  ): Promise<LearnerAssignmentSubmissionListResponseDto> {
    const {
      page = 1,
      limit = 10,
      courseId,
      status,
    } = params;

    const queryBuilder = this.assignmentInstanceRepository
      .createQueryBuilder('instance')
      .leftJoinAndSelect('instance.course', 'course')
      .where('instance.userId = :userId', { userId })
      .andWhere('instance.submissionStatus IN (:...statuses)', {
        statuses: ['submitted', 'graded'],
      });

    if (courseId) {
      queryBuilder.andWhere('instance.courseId = :courseId', { courseId });
    }

    if (status) {
      if (status.toLowerCase() === 'graded') {
        queryBuilder.andWhere('instance.submissionStatus = :gradedStatus', {
          gradedStatus: 'graded',
        });
      } else if (status.toLowerCase() === 'pending') {
        queryBuilder.andWhere('instance.submissionStatus = :submittedStatus', {
          submittedStatus: 'submitted',
        });
      }
    }

    // Order by submission date (newest first)
    queryBuilder.orderBy('instance.createdAt', 'DESC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip((page - 1) * limit).take(limit);

    const instances = await queryBuilder.getMany();

    // Map to response DTOs
    const items: LearnerAssignmentSubmissionItemDto[] = [];

    for (const instance of instances) {
      // Get assignment content to get title and totalMarks
      let assignmentTitle = instance.assignmentPath;
      let totalMarks = 0;

      try {
        const assignmentContent = await this.getAssignmentContent(
          instance.courseId,
          instance.assignmentPath,
        );
        assignmentTitle = assignmentContent.title || instance.assignmentPath;
        totalMarks = assignmentContent.totalMarks || 0;
      } catch (error) {
        this.logger.warn(
          `Could not load assignment content for ${instance.assignmentPath}: ${error.message}`,
        );
      }

      // Determine status
      const isGraded = instance.submissionStatus === 'graded';
      const displayStatus: 'Graded' | 'Pending' = isGraded ? 'Graded' : 'Pending';

      // Format grade
      let grade: string | null = null;
      if (isGraded && instance.gradingInfo) {
        const score = instance.score || instance.gradingInfo.score || 0;
        const percentage = instance.gradingInfo.percentage;
        if (percentage !== undefined) {
          grade = `${score}/${totalMarks} (${percentage.toFixed(1)}%)`;
        } else if (totalMarks > 0) {
          const calculatedPercentage = (score / totalMarks) * 100;
          grade = `${score}/${totalMarks} (${calculatedPercentage.toFixed(1)}%)`;
        } else {
          grade = `${score}`;
        }
      }

      items.push({
        instanceId: instance.instanceId,
        courseName: instance.course?.title || 'Unknown Course',
        courseId: instance.courseId,
        assignmentPath: instance.assignmentPath,
        assignmentTitle,
        submittedAt: instance.createdAt,
        grade,
        status: displayStatus,
        totalMarks,
      });
    }

    const totalPages = Math.ceil(total / limit);

    return {
      items,
      total,
      page,
      limit,
      totalPages,
    };
  }

  /**
   * Get learner's own assignment submission detail
   */
  async getMySubmissionDetail(
    instanceId: string,
    userId: string,
  ): Promise<AssignmentSubmissionDetailResponseDto> {
    const instance = await this.assignmentInstanceRepository.findOne({
      where: { instanceId },
      relations: ['user', 'course', 'course.instructor'],
    });

    if (!instance) {
      throw new NotFoundException('Assignment submission not found');
    }

    // Verify ownership
    if (instance.userId !== userId) {
      throw new ForbiddenException(
        'You do not have permission to view this submission',
      );
    }

    // Get assignment content
    const assignmentContent = await this.getAssignmentContent(
      instance.courseId,
      instance.assignmentPath,
    );

    // Build learner info
    const learner: LearnerInfoDto = {
      userId: instance.user.userId,
      fullName: `${instance.user.firstName || ''} ${instance.user.lastName || ''}`.trim() ||
        instance.user.email ||
        'Unknown',
      email: instance.user.email,
    };

    // Build assignment info
    const assignment: AssignmentInfoDto = {
      assignmentPath: instance.assignmentPath,
      title: assignmentContent.title || instance.assignmentPath,
      description: assignmentContent.description || null,
      totalMarks: assignmentContent.totalMarks || 0,
      dueDate: assignmentContent.settings?.dueDate
        ? new Date(assignmentContent.settings.dueDate)
        : null,
      maxAttempts: assignmentContent.settings?.maxAttempts || -1,
    };

    // Build submission info
    const isGraded = instance.submissionStatus === 'graded';
    const score = instance.score || (instance.gradingInfo?.score ?? null);
    const percentage = instance.gradingInfo?.percentage ?? null;

    const submission: SubmissionInfoDto = {
      attemptNumber: 1, // TODO: Calculate attempt number if needed
      submittedAt: instance.createdAt,
      gradedAt: instance.gradingInfo?.gradedAt
        ? new Date(instance.gradingInfo.gradedAt)
        : null,
      score: score !== null ? Number(score) : null,
      percentage: percentage !== null ? Number(percentage) : null,
      status: instance.submissionStatus,
      metadata: instance.submissionMetadata || null,
    };

    // Build requirements with submissions and grading
    const requirements: RequirementDetailDto[] = [];
    const requirementSubmissions = instance.requirementSubmissions || [];

    for (const requirement of assignmentContent.requirements || []) {
      const reqSubmission = requirementSubmissions.find(
        (rs: any) => rs.requirementId === requirement.id,
      );

      let userSubmission: any = null;
      let awardedMarks: number | null = null;
      let feedback: string | null = null;

      if (reqSubmission) {
        // Extract attachmentId from various possible locations
        let attachmentId: string | null = null;
        if (reqSubmission.attachmentId) {
          attachmentId = reqSubmission.attachmentId;
        } else if (reqSubmission.details?.attachmentId) {
          attachmentId = reqSubmission.details.attachmentId;
        } else if (reqSubmission.details?.attachment?.attachmentId) {
          attachmentId = reqSubmission.details.attachment.attachmentId;
        }

        if (requirement.type === 'text') {
          userSubmission = {
            type: 'text',
            textContent: reqSubmission.content || reqSubmission.textContent || '',
          };
        } else if (requirement.type === 'file') {
          if (attachmentId) {
            try {
              const attachment = await this.attachmentsService.getAttachment(
                attachmentId,
              );
              userSubmission = {
                type: 'file',
                fileName: attachment.fileName || 'Unknown',
                fileSize: attachment.fileSize || 0,
                downloadUrl: `/attachments/${attachmentId}/download`,
              };
            } catch (error) {
              this.logger.warn(
                `Could not load attachment ${attachmentId}: ${error.message}`,
              );
              userSubmission = {
                type: 'file',
                fileName: reqSubmission.fileName || 'Unknown',
                fileSize: reqSubmission.fileSize || 0,
                downloadUrl: null,
              };
            }
          } else {
            userSubmission = {
              type: 'file',
              fileName: reqSubmission.fileName || 'Unknown',
              fileSize: reqSubmission.fileSize || 0,
              downloadUrl: null,
            };
          }
        } else if (requirement.type === 'link') {
          userSubmission = {
            type: 'link',
            url: reqSubmission.url || '',
            description: reqSubmission.description || null,
          };
        } else if (requirement.type === 'code') {
          // Check if code submission has a file attachment (ZIP file)
          // Try fallback if attachmentId not found but submissionType is 'zip'
          if (!attachmentId && reqSubmission.details?.submissionType === 'zip') {
            try {
              const attachments =
                await this.attachmentsService.getAttachments(
                  'assignment',
                  instance.userId,
                );
              if (attachments.length > 0) {
                // Find the most recent assignment ZIP attachment for this user
                const recentAttachment = attachments
                  .filter((att) => att.type === AttachmentType.OTHER)
                  .sort(
                    (a, b) =>
                      new Date(b.createdAt).getTime() -
                      new Date(a.createdAt).getTime(),
                  )[0];

                if (recentAttachment) {
                  attachmentId = recentAttachment.attachmentId;
                  this.logger.log(
                    `Found code ZIP attachmentId via fallback: ${attachmentId}`,
                  );
                }
              }
            } catch (error) {
              this.logger.warn(
                `Failed to get code ZIP attachment via fallback: ${error.message}`,
              );
            }
          }

          if (attachmentId) {
            try {
              const attachment = await this.attachmentsService.getAttachment(
                attachmentId,
              );
              userSubmission = {
                type: 'code',
                fileName: attachment.fileName || reqSubmission.fileName || reqSubmission.details?.fileName || 'Unknown',
                fileSize: attachment.fileSize || reqSubmission.fileSize || reqSubmission.details?.fileSize || 0,
                downloadUrl: `/attachments/${attachmentId}/download`,
                codeContent: reqSubmission.codeContent || reqSubmission.content || null,
              };
            } catch (error) {
              this.logger.warn(
                `Could not load attachment ${attachmentId}: ${error.message}`,
              );
              userSubmission = {
                type: 'code',
                fileName: reqSubmission.fileName || reqSubmission.details?.fileName || 'Unknown',
                fileSize: reqSubmission.fileSize || reqSubmission.details?.fileSize || 0,
                downloadUrl: null,
                codeContent: reqSubmission.codeContent || reqSubmission.content || null,
              };
            }
          } else {
            // Code submission with text content only (or no file found)
            userSubmission = {
              type: 'code',
              codeContent: reqSubmission.codeContent || reqSubmission.content || '',
            };
          }
        }

        // Get grading info if graded
        if (isGraded && instance.gradingInfo?.requirementGrades) {
          const reqGrade = instance.gradingInfo.requirementGrades.find(
            (rg: any) => rg.requirementId === requirement.id,
          );
          if (reqGrade) {
            awardedMarks = reqGrade.awardedMarks ?? null;
            feedback = reqGrade.feedback || null;
          }
        }
      }

      requirements.push({
        id: requirement.id,
        type: requirement.type,
        title: requirement.title || '',
        description: requirement.description || null,
        maxMarks: requirement.marks || 0,
        awardedMarks,
        required: requirement.required !== false,
        userSubmission,
        feedback,
      });
    }

    return {
      instanceId: instance.instanceId,
      learner,
      assignment,
      submission,
      requirements,
      overallFeedback: instance.gradingInfo?.overallFeedback || null,
      gradedBy: instance.gradingInfo?.gradedBy || null,
    };
  }
}
