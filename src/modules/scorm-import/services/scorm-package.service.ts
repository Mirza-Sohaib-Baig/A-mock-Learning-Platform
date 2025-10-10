import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as AdmZip from 'adm-zip';
import * as xml2js from 'xml2js';
import { v4 as uuidv4 } from 'uuid';
import {
  ScormImport,
  ScormImportStatus,
  ScormVersion,
} from '../entities/scorm-import.entity';
import {
  ScormImportLog,
  ScormLogLevel,
} from '../entities/scorm-import-log.entity';
import {
  ScormValidationResultDto,
  ImportPreviewDto,
} from '../dto/scorm-import.dto';
import { CoursesService } from '../../courses/services/courses.service';
import { CreateCourseDto } from '../../courses/dto/create-course.dto';
import { UploadFileDto, FileType } from '../../courses/dto/upload-file.dto';

@Injectable()
export class ScormPackageService {
  private readonly logger = new Logger(ScormPackageService.name);
  private readonly MAX_FILE_SIZE = 120 * 1024 * 1024; // 120 MB

  constructor(
    @InjectRepository(ScormImport)
    private scormImportRepository: Repository<ScormImport>,
    @InjectRepository(ScormImportLog)
    private scormImportLogRepository: Repository<ScormImportLog>,
    private coursesService: CoursesService,
  ) {}

  /**
   * Validate SCORM package file
   */
  async validateScormPackage(
    file: Express.Multer.File,
    scormImport: ScormImport,
  ): Promise<ScormValidationResultDto> {
    await this.logImport(
      scormImport,
      ScormLogLevel.INFO,
      'Starting SCORM package validation',
    );

    const errors: string[] = [];
    let scormVersion: ScormVersion | null = null;
    let preview: ImportPreviewDto | null = null;

    try {
      // Validate file size
      if (file.size > this.MAX_FILE_SIZE) {
        errors.push(
          `File size exceeds maximum limit of ${this.MAX_FILE_SIZE / (1024 * 1024)} MB`,
        );
      }

      // Validate file format
      if (!file.originalname.toLowerCase().endsWith('.zip')) {
        errors.push('File must be a ZIP archive');
      }

      if (errors.length > 0) {
        await this.logImport(
          scormImport,
          ScormLogLevel.ERROR,
          'File validation failed',
          { errors },
        );
        return {
          isValid: false,
          scormVersion: '',
          errors,
          preview: {
            title: '',
            totalModules: 0,
            totalLessons: 0,
          },
        };
      }

      // Extract and analyze ZIP contents
      const zip = new AdmZip(file.buffer);
      const zipEntries = zip.getEntries();

      // Check for imsmanifest.xml
      const manifestEntry = zipEntries.find(
        (entry) => entry.entryName.toLowerCase() === 'imsmanifest.xml',
      );

      if (!manifestEntry) {
        errors.push('SCORM manifest (imsmanifest.xml) not found');
        await this.logImport(
          scormImport,
          ScormLogLevel.ERROR,
          'SCORM manifest not found',
        );
        return {
          isValid: false,
          scormVersion: '',
          errors,
          preview: {
            title: '',
            totalModules: 0,
            totalLessons: 0,
          },
        };
      }

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'SCORM manifest found, parsing...',
      );

      // Parse manifest
      const manifestContent = zip.readAsText(manifestEntry);
      const parsedManifest = await this.parseManifest(manifestContent);

      // Determine SCORM version
      scormVersion = this.detectScormVersion(parsedManifest);
      if (!scormVersion) {
        errors.push('Unable to determine SCORM version');
      }

      // Extract course information
      preview = this.extractCoursePreview(parsedManifest);

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'SCORM package validation completed',
        {
          scormVersion,
          preview,
        },
      );

      return {
        isValid: errors.length === 0,
        scormVersion: scormVersion || '',
        errors,
        preview,
      };
    } catch (error) {
      const errorMessage = `SCORM package validation failed: ${error.message}`;
      await this.logImport(scormImport, ScormLogLevel.ERROR, errorMessage, {
        error: error.stack,
      });

      return {
        isValid: false,
        scormVersion: '',
        errors: [errorMessage],
        preview: {
          title: '',
          totalModules: 0,
          totalLessons: 0,
        },
      };
    }
  }

  /**
   * Parse SCORM manifest XML
   */
  private async parseManifest(manifestContent: string): Promise<any> {
    const parser = new xml2js.Parser({
      explicitArray: false,
      mergeAttrs: true,
    });

    try {
      const result = await parser.parseStringPromise(manifestContent);
      return result;
    } catch (error) {
      throw new Error(`Failed to parse SCORM manifest: ${error.message}`);
    }
  }

  /**
   * Detect SCORM version from manifest
   */
  private detectScormVersion(manifest: any): ScormVersion | null {
    try {
      const manifestElement =
        manifest.manifest || manifest['imsmanifest:manifest'];
      if (!manifestElement) {
        return null;
      }

      const version = manifestElement.version || manifestElement['@_version'];

      if (version === '1.2' || version === '1.2.0') {
        return ScormVersion.SCORM_1_2;
      } else if (
        version === '2004' ||
        version === '2004.1' ||
        version === '2004.2' ||
        version === '2004.3'
      ) {
        return ScormVersion.SCORM_2004;
      }

      // Check for SCORM 2004 namespace
      const namespaces = manifestElement['@_xmlns'] || {};
      if (namespaces['adlcp'] && namespaces['adlcp'].includes('2004')) {
        return ScormVersion.SCORM_2004;
      }

      return null;
    } catch (error) {
      this.logger.warn(`Failed to detect SCORM version: ${error.message}`);
      return null;
    }
  }

  /**
   * Extract course preview information from manifest
   */
  private extractCoursePreview(manifest: any): ImportPreviewDto {
    try {
      const manifestElement =
        manifest.manifest || manifest['imsmanifest:manifest'];
      if (!manifestElement) {
        return {
          title: 'Untitled Course',
          totalModules: 0,
          totalLessons: 0,
        };
      }

      // Extract title
      let title = 'Untitled Course';
      const metadata =
        manifestElement.metadata || manifestElement['imsmanifest:metadata'];
      if (metadata) {
        const lom = metadata.lom || metadata['lom:lom'];
        if (lom) {
          const general = lom.general || lom['lom:general'];
          if (general) {
            const titleElement = general.title || general['lom:title'];
            if (titleElement) {
              const stringElement =
                titleElement.string || titleElement['lom:string'];
              if (stringElement) {
                title = stringElement['#text'] || stringElement || title;
              }
            }
          }
        }
      }

      // Count organizations and items
      let totalModules = 0;
      let totalLessons = 0;

      const organizations =
        manifestElement.organizations ||
        manifestElement['imsmanifest:organizations'];
      if (organizations) {
        const organization =
          organizations.organization ||
          organizations['imsmanifest:organization'];
        if (organization) {
          const items = organization.item || organization['imsmanifest:item'];
          if (items) {
            const itemsArray = Array.isArray(items) ? items : [items];
            totalModules = itemsArray.length;

            // Count lessons (items within modules)
            itemsArray.forEach((item) => {
              const subItems = item.item || item['imsmanifest:item'];
              if (subItems) {
                const subItemsArray = Array.isArray(subItems)
                  ? subItems
                  : [subItems];
                totalLessons += subItemsArray.length;
              }
            });
          }
        }
      }

      return {
        title,
        totalModules,
        totalLessons,
        scormMetadata: manifestElement,
      };
    } catch (error) {
      this.logger.warn(`Failed to extract course preview: ${error.message}`);
      return {
        title: 'Untitled Course',
        totalModules: 0,
        totalLessons: 0,
      };
    }
  }

  /**
   * Process SCORM package and create course
   */
  async processScormPackage(
    scormImport: ScormImport,
    file: Express.Multer.File,
  ): Promise<{ courseId: string | null; bucketUrl: string }> {
    await this.logImport(
      scormImport,
      ScormLogLevel.INFO,
      'Starting SCORM package processing',
    );

    try {
      // Update import status to processing (25% progress)
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        25,
      );

      // Extract ZIP contents
      const zip = new AdmZip(file.buffer);
      const zipEntries = zip.getEntries();

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        `Extracted ${zipEntries.length} files from SCORM package`,
      );

      // Update progress to 50% after extraction
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        50,
      );

      // Generate bucket name for course
      const bucketName = `scorm-course-${scormImport.importId.replace(/-/g, '')}`;
      const bucketUrl = `https://${bucketName}.nyc3.digitaloceanspaces.com`;

      // Create course record first to get courseId
      const courseId = await this.createCourseFromScorm(scormImport, bucketUrl);

      if (!courseId) {
        throw new Error('Failed to create course from SCORM package');
      }

      // Wait a moment for course bucket to be fully created
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Upload SCORM files to course bucket
      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        `Uploading SCORM files to course bucket: ${bucketName}`,
      );

      await this.uploadScormFilesToCourse(courseId, zipEntries, scormImport);

      // Update progress to 75% after file upload
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        75,
      );

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'SCORM package processing completed',
        {
          courseId,
          bucketUrl,
        },
      );

      return { courseId, bucketUrl };
    } catch (error) {
      const errorMessage = `SCORM package processing failed: ${error.message}`;
      await this.logImport(scormImport, ScormLogLevel.ERROR, errorMessage, {
        error: error.stack,
      });

      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.FAILED,
        0, // 0% progress when failed
        errorMessage,
      );
      throw new BadRequestException(errorMessage);
    }
  }

  /**
   * Create course record from SCORM import
   */
  private async createCourseFromScorm(
    scormImport: ScormImport,
    bucketUrl: string,
  ): Promise<string | null> {
    try {
      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'Creating course from SCORM package',
      );

      // Extract course structure from SCORM manifest
      const courseStructure = this.extractCourseStructure(
        scormImport.importPreview?.scormMetadata,
      );

      // Create course DTO
      const createCourseDto: CreateCourseDto = {
        title:
          this.extractTitle(scormImport.importPreview?.scormMetadata) ||
          'Untitled SCORM Course',
        description: this.extractDescription(
          scormImport.importPreview?.scormMetadata,
        ),
        deliveryMode:
          scormImport.importSettings?.courseType === 'self-paced'
            ? 'Online'
            : 'Blended',
        // Don't provide bucketUrl - let CoursesService create the bucket
        manifest: courseStructure,
        duration: this.calculateEstimatedDuration(courseStructure),
        level: this.determineCourseLevel(courseStructure),
        language: this.extractLanguage(
          scormImport.importPreview?.scormMetadata,
        ),
      };

      // Create the course
      this.logger.log(
        `Creating course with DTO: ${JSON.stringify(createCourseDto, null, 2)}`,
      );

      const course = await this.coursesService.create(
        createCourseDto,
        scormImport.importedBy,
      );

      this.logger.log(`Course created successfully: ${course.courseId}`);

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'Course created successfully from SCORM package',
        {
          courseId: course.courseId,
          title: course.title,
          totalModules: courseStructure.modules?.length || 0,
          totalQuizzes: this.countQuizzes(courseStructure),
        },
      );

      return course.courseId;
    } catch (error) {
      this.logger.error(
        `Course creation failed: ${error.message}`,
        error.stack,
      );
      await this.logImport(
        scormImport,
        ScormLogLevel.ERROR,
        `Failed to create course: ${error.message}`,
        { error: error.stack },
      );
      throw error;
    }
  }

  /**
   * Extract course structure from SCORM manifest
   */
  private extractCourseStructure(scormMetadata: any): any {
    if (!scormMetadata) {
      return {
        course_id: uuidv4(),
        title: 'Untitled Course',
        modules: [],
        scorm_version: '1.2',
        source: 'scorm_import',
        metadata: {
          course_type: 'Imported (SCORM)',
          import_source: 'scorm_package',
          scorm_version: '1.2',
          imported_at: new Date().toISOString(),
        },
      };
    }

    // Check if scormMetadata is the manifest itself or contains a manifest
    const manifestElement =
      scormMetadata.manifest ||
      scormMetadata['imsmanifest:manifest'] ||
      scormMetadata;

    if (!manifestElement) {
      return {
        course_id: uuidv4(),
        title: 'Untitled Course',
        modules: [],
        scorm_version: '1.2',
        source: 'scorm_import',
        metadata: {
          course_type: 'Imported (SCORM)',
          import_source: 'scorm_package',
          scorm_version: '1.2',
          imported_at: new Date().toISOString(),
        },
      };
    }

    this.logger.log(
      `Using manifest element: ${JSON.stringify(manifestElement, null, 2)}`,
    );

    const courseId = uuidv4();
    const modules = this.extractModules(manifestElement, courseId);

    return {
      course_id: courseId,
      title: this.extractTitle(manifestElement),
      description: this.extractDescription(manifestElement),
      modules: modules,
      scorm_version: manifestElement.version || '1.2',
      source: 'scorm_import',
      total_modules: modules.length,
      total_lessons: modules.reduce(
        (total, module) => total + (module.lessons?.length || 0),
        0,
      ),
      total_quizzes: this.countQuizzesFromModules(modules),
      metadata: {
        course_type: 'Imported (SCORM)',
        import_source: 'scorm_package',
        scorm_version: manifestElement.version || '1.2',
        imported_at: new Date().toISOString(),
      },
    };
  }

  /**
   * Extract modules from SCORM manifest
   */
  private extractModules(manifestElement: any, courseId: string): any[] {
    const modules: any[] = [];

    try {
      this.logger.log(
        `Extracting modules from manifest: ${JSON.stringify(manifestElement, null, 2)}`,
      );

      const organizations =
        manifestElement.organizations ||
        manifestElement['imsmanifest:organizations'];
      if (!organizations) {
        this.logger.warn('No organizations found in manifest');
        return modules;
      }

      this.logger.log(
        `Found organizations: ${JSON.stringify(organizations, null, 2)}`,
      );

      const organization =
        organizations.organization || organizations['imsmanifest:organization'];
      if (!organization) {
        this.logger.warn('No organization found in organizations');
        return modules;
      }

      this.logger.log(
        `Found organization: ${JSON.stringify(organization, null, 2)}`,
      );

      const items = organization.item || organization['imsmanifest:item'];
      if (!items) {
        this.logger.warn('No items found in organization');
        return modules;
      }

      this.logger.log(`Found items: ${JSON.stringify(items, null, 2)}`);

      // Handle both single item and array of items
      const itemsArray = Array.isArray(items) ? items : [items];

      itemsArray.forEach((item, moduleIndex) => {
        const moduleId = item.identifier || `module-${moduleIndex + 1}`;
        const moduleTitle = item.title || `Module ${moduleIndex + 1}`;

        this.logger.log(
          `Processing item ${moduleIndex}: ${JSON.stringify(item, null, 2)}`,
        );

        const lessons = this.extractLessons(item, moduleId, moduleIndex);

        const module = {
          order: moduleIndex + 1,
          title: moduleTitle,
          slug: this.createSlug(moduleTitle),
          module_id: moduleId,
          lessons: lessons,
          total_lessons: lessons.length,
          total_quizzes: lessons.filter((lesson) =>
            lesson.files?.some((file) => file.type === 'quiz'),
          ).length,
        };

        this.logger.log(`Created module: ${JSON.stringify(module, null, 2)}`);
        modules.push(module);
      });
    } catch (error) {
      this.logger.warn(`Failed to extract modules: ${error.message}`);
    }

    return modules;
  }

  /**
   * Extract lessons from module item
   */
  private extractLessons(
    moduleItem: any,
    moduleId: string,
    moduleIndex: number,
  ): any[] {
    const lessons: any[] = [];

    try {
      const subItems = moduleItem.item || moduleItem['imsmanifest:item'];
      if (!subItems) {
        // If no sub-items, treat the module itself as a lesson
        const lessonId =
          moduleItem.identifierref || `lesson-${moduleIndex + 1}`;
        const files = this.extractFilesFromResource(moduleItem, lessonId);

        lessons.push({
          order: 1,
          title: moduleItem.title || `Lesson ${moduleIndex + 1}`,
          slug: this.createSlug(
            moduleItem.title || `lesson-${moduleIndex + 1}`,
          ),
          lesson_id: lessonId,
          files: files,
          total_files: files.length,
          has_quiz: files.some((file) => file.type === 'quiz'),
        });
        return lessons;
      }

      const subItemsArray = Array.isArray(subItems) ? subItems : [subItems];

      subItemsArray.forEach((subItem, lessonIndex) => {
        const lessonId =
          subItem.identifierref ||
          `lesson-${moduleIndex + 1}-${lessonIndex + 1}`;
        const files = this.extractFilesFromResource(subItem, lessonId);

        lessons.push({
          order: lessonIndex + 1,
          title: subItem.title || `Lesson ${lessonIndex + 1}`,
          slug: this.createSlug(subItem.title || `lesson-${lessonIndex + 1}`),
          lesson_id: lessonId,
          files: files,
          total_files: files.length,
          has_quiz: files.some((file) => file.type === 'quiz'),
        });
      });
    } catch (error) {
      this.logger.warn(`Failed to extract lessons: ${error.message}`);
    }

    return lessons;
  }

  /**
   * Extract files from resource reference
   */
  private extractFilesFromResource(item: any, lessonId: string): any[] {
    const files: any[] = [];

    try {
      // Get the resource reference
      const resourceRef = item.identifierref;
      if (!resourceRef) return files;

      // For now, create a basic file structure
      // In a real implementation, you would parse the resources section
      // to get actual file paths and types

      // Check if this looks like a quiz/assessment based on naming patterns
      const title = item.title || '';
      const isQuiz = this.isQuizItem(title, resourceRef);

      if (isQuiz) {
        files.push({
          order: 1,
          title: title || 'Quiz',
          type: 'quiz',
          path: `lessons/${lessonId}/quiz`,
          scorm: {
            completion_threshold: 0.8,
            sco_id: resourceRef,
            mastery_score: 80,
            max_time_allowed: 'PT30M', // 30 minutes
          },
          meta: {
            scorm_type: 'assessment',
            passing_score: 80,
            max_attempts: 3,
          },
        });
      } else {
        // Regular content file
        files.push({
          order: 1,
          title: title || 'Content',
          type: 'content',
          path: `lessons/${lessonId}/content`,
          scorm: {
            completion_threshold: 1.0,
            sco_id: resourceRef,
          },
          meta: {
            scorm_type: 'sco',
            content_type: 'html',
          },
        });
      }
    } catch (error) {
      this.logger.warn(`Failed to extract files: ${error.message}`);
    }

    return files;
  }

  /**
   * Detect if an item is a quiz/assessment based on naming patterns
   */
  private isQuizItem(title: string, resourceRef: string): boolean {
    const quizKeywords = [
      'quiz',
      'test',
      'exam',
      'assessment',
      'evaluation',
      'check',
      'question',
      'q&a',
      'qa',
      'practice',
      'exercise',
      'challenge',
    ];

    const titleLower = title.toLowerCase();
    const refLower = resourceRef.toLowerCase();

    return quizKeywords.some(
      (keyword) => titleLower.includes(keyword) || refLower.includes(keyword),
    );
  }

  /**
   * Extract title from manifest
   */
  private extractTitle(manifestElement: any): string {
    try {
      const metadata =
        manifestElement.metadata || manifestElement['imsmanifest:metadata'];
      if (metadata) {
        const lom =
          metadata.lom || metadata['lom:lom'] || metadata['imsmd:lom'];
        if (lom) {
          const general =
            lom.general || lom['lom:general'] || lom['imsmd:general'];
          if (general) {
            const titleElement =
              general.title || general['lom:title'] || general['imsmd:title'];
            if (titleElement) {
              const stringElement =
                titleElement.string ||
                titleElement['lom:string'] ||
                titleElement['imsmd:langstring'];
              if (stringElement) {
                return (
                  stringElement['#text'] ||
                  stringElement._ ||
                  stringElement ||
                  'Untitled Course'
                );
              }
            }
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Failed to extract title: ${error.message}`);
    }

    return 'Untitled Course';
  }

  /**
   * Extract description from manifest
   */
  private extractDescription(manifestElement: any): string {
    try {
      const metadata =
        manifestElement.metadata || manifestElement['imsmanifest:metadata'];
      if (metadata) {
        const lom =
          metadata.lom || metadata['lom:lom'] || metadata['imsmd:lom'];
        if (lom) {
          const general =
            lom.general || lom['lom:general'] || lom['imsmd:general'];
          if (general) {
            const descriptionElement =
              general.description ||
              general['lom:description'] ||
              general['imsmd:description'];
            if (descriptionElement) {
              const stringElement =
                descriptionElement.string ||
                descriptionElement['lom:string'] ||
                descriptionElement['imsmd:langstring'];
              if (stringElement) {
                return (
                  stringElement['#text'] ||
                  stringElement._ ||
                  stringElement ||
                  ''
                );
              }
            }
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Failed to extract description: ${error.message}`);
    }

    return '';
  }

  /**
   * Extract language from manifest
   */
  private extractLanguage(manifestElement: any): string {
    try {
      const metadata =
        manifestElement.metadata || manifestElement['imsmanifest:metadata'];
      if (metadata) {
        const lom =
          metadata.lom || metadata['lom:lom'] || metadata['imsmd:lom'];
        if (lom) {
          const general =
            lom.general || lom['lom:general'] || lom['imsmd:general'];
          if (general) {
            const languageElement =
              general.language ||
              general['lom:language'] ||
              general['imsmd:language'];
            if (languageElement) {
              const stringElement =
                languageElement.string ||
                languageElement['lom:string'] ||
                languageElement['imsmd:langstring'];
              if (stringElement) {
                return (
                  stringElement['#text'] ||
                  stringElement._ ||
                  stringElement ||
                  'en'
                );
              }
            }
          }
        }
      }
    } catch (error) {
      this.logger.warn(`Failed to extract language: ${error.message}`);
    }

    return 'en';
  }

  /**
   * Calculate estimated duration based on course structure
   */
  private calculateEstimatedDuration(courseStructure: any): number {
    // Estimate 15 minutes per lesson + 10 minutes per quiz
    const totalLessons = courseStructure.total_lessons || 0;
    const totalQuizzes = courseStructure.total_quizzes || 0;

    return totalLessons * 15 + totalQuizzes * 10;
  }

  /**
   * Determine course level based on content
   */
  private determineCourseLevel(courseStructure: any): string {
    // Simple heuristic based on content complexity
    const totalModules = courseStructure.total_modules || 0;

    if (totalModules <= 2) return 'Beginner';
    if (totalModules <= 5) return 'Intermediate';
    return 'Advanced';
  }

  /**
   * Count quizzes in course structure
   */
  private countQuizzes(courseStructure: any): number {
    if (!courseStructure.modules) return 0;

    return courseStructure.modules.reduce((total, module) => {
      if (!module.lessons) return total;
      return (
        total +
        module.lessons.reduce((lessonTotal, lesson) => {
          if (!lesson.files) return lessonTotal;
          return (
            lessonTotal +
            lesson.files.filter((file) => file.type === 'quiz').length
          );
        }, 0)
      );
    }, 0);
  }

  /**
   * Count quizzes from modules
   */
  private countQuizzesFromModules(modules: any[]): number {
    return modules.reduce((total, module) => {
      if (!module.lessons) return total;
      return (
        total +
        module.lessons.reduce((lessonTotal, lesson) => {
          if (!lesson.files) return lessonTotal;
          return (
            lessonTotal +
            lesson.files.filter((file) => file.type === 'quiz').length
          );
        }, 0)
      );
    }, 0);
  }

  /**
   * Create URL-friendly slug from title
   */
  private createSlug(title: string): string {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-')
      .trim();
  }

  /**
   * Update import status
   */
  async updateImportStatus(
    scormImport: ScormImport,
    status: ScormImportStatus,
    progressPercentage: number = 0,
    errorMessage?: string,
  ): Promise<void> {
    const updateData: any = {
      importStatus: status,
      progressPercentage: progressPercentage,
    };

    if (
      status === ScormImportStatus.COMPLETED ||
      status === ScormImportStatus.FAILED
    ) {
      updateData.completedAt = new Date();
      updateData.progressPercentage = 100; // Always 100% when completed
    }

    if (errorMessage) {
      updateData.errorMessage = errorMessage;
    }

    // Only update specific fields to avoid foreign key constraint issues
    await this.scormImportRepository.update(
      { importId: scormImport.importId },
      updateData,
    );
  }

  /**
   * Upload SCORM files to course bucket using the files API
   */
  private async uploadScormFilesToCourse(
    courseId: string,
    zipEntries: AdmZip.IZipEntry[],
    scormImport: ScormImport,
  ): Promise<void> {
    try {
      // Verify course exists and has bucket
      const course = await this.coursesService.findOne(courseId);
      if (!course || !course.bucketUrl) {
        throw new Error(
          `Course ${courseId} not found or bucket not configured`,
        );
      }

      let uploadedCount = 0;
      const totalFiles = zipEntries.length;

      for (const entry of zipEntries) {
        // Skip directories
        if (entry.isDirectory) {
          continue;
        }

        // Skip manifest files as they're already processed
        if (entry.entryName.toLowerCase().includes('imsmanifest.xml')) {
          continue;
        }

        try {
          // Extract file content
          const fileContent = entry.getData();
          const fileName = entry.entryName;
          const fileExtension = fileName.split('.').pop()?.toLowerCase() || '';

          // Determine content type
          const contentType = this.getContentType(fileExtension);

          // Determine file type based on extension and content
          const fileType = this.getFileType(fileExtension, fileName);

          // Create file path based on SCORM structure
          const filePath = this.createScormFilePath(fileName, scormImport);

          // Convert content to base64 if it's binary
          const isBinary = this.isBinaryContentType(contentType);
          const content = isBinary
            ? fileContent.toString('base64')
            : fileContent.toString('utf8');

          // Create upload DTO
          const uploadFileDto: UploadFileDto = {
            path: filePath,
            content: content,
            contentType: contentType,
            fileType: fileType,
            fileTitle: this.extractFileName(fileName),
            makePublic: true, // Make SCORM files publicly accessible
          };

          // Upload file using courses service
          this.logger.log(`Uploading file: ${fileName} to course: ${courseId}`);
          const uploadResult = await this.coursesService.uploadFile(
            courseId,
            uploadFileDto,
          );
          this.logger.log(`File uploaded successfully: ${uploadResult.url}`);

          uploadedCount++;

          await this.logImport(
            scormImport,
            ScormLogLevel.INFO,
            `Uploaded file: ${fileName}`,
            {
              fileName,
              filePath,
              contentType,
              fileType,
              size: fileContent.length,
              url: uploadResult.url,
            },
          );
        } catch (fileError) {
          this.logger.warn(
            `Failed to upload file ${entry.entryName}: ${fileError.message}`,
          );
          await this.logImport(
            scormImport,
            ScormLogLevel.WARN,
            `Failed to upload file: ${entry.entryName}`,
            { error: fileError.message },
          );
        }
      }

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        `File upload completed: ${uploadedCount}/${totalFiles} files uploaded`,
        {
          uploadedCount,
          totalFiles,
        },
      );
    } catch (error) {
      this.logger.error(`Failed to upload SCORM files: ${error.message}`);
      await this.logImport(
        scormImport,
        ScormLogLevel.ERROR,
        `Failed to upload SCORM files: ${error.message}`,
        { error: error.stack },
      );
      throw error;
    }
  }

  /**
   * Get content type based on file extension
   */
  private getContentType(extension: string): string {
    const contentTypes: { [key: string]: string } = {
      html: 'text/html',
      htm: 'text/html',
      css: 'text/css',
      js: 'application/javascript',
      json: 'application/json',
      xml: 'application/xml',
      txt: 'text/plain',
      pdf: 'application/pdf',
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      gif: 'image/gif',
      svg: 'image/svg+xml',
      mp4: 'video/mp4',
      avi: 'video/x-msvideo',
      mov: 'video/quicktime',
      wmv: 'video/x-ms-wmv',
      mp3: 'audio/mpeg',
      wav: 'audio/wav',
      ogg: 'audio/ogg',
    };

    return contentTypes[extension] || 'application/octet-stream';
  }

  /**
   * Get file type based on extension and filename
   */
  private getFileType(extension: string, fileName: string): FileType {
    const fileNameLower = fileName.toLowerCase();

    // Check for quiz/assessment files
    if (this.isQuizItem(fileName, fileName)) {
      return FileType.QUIZ;
    }

    // Check for video files
    if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(extension)) {
      return FileType.VIDEO;
    }

    // Check for project files (common project extensions)
    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)) {
      return FileType.PROJECT;
    }

    // Default to lecture for most content files
    return FileType.LECTURE;
  }

  /**
   * Create file path for SCORM files
   */
  private createScormFilePath(
    fileName: string,
    scormImport: ScormImport,
  ): string {
    // Get the course structure to find the first module and lesson
    const courseStructure = this.extractCourseStructure(
      scormImport.importPreview?.scormMetadata,
    );

    if (courseStructure.modules && courseStructure.modules.length > 0) {
      const firstModule = courseStructure.modules[0];

      if (firstModule.lessons && firstModule.lessons.length > 0) {
        const firstLesson = firstModule.lessons[0];
        return `${firstModule.slug}/${firstLesson.slug}/${fileName}`;
      } else {
        // If no lessons, create a default lesson
        return `${firstModule.slug}/lesson-1/${fileName}`;
      }
    } else {
      // If no modules, create default structure
      return `module-1/lesson-1/${fileName}`;
    }
  }

  /**
   * Extract clean filename from path
   */
  private extractFileName(filePath: string): string {
    const fileName = filePath.split('/').pop() || filePath;
    return fileName.split('.')[0]; // Remove extension
  }

  /**
   * Check if content type is binary
   */
  private isBinaryContentType(contentType: string): boolean {
    const binaryTypes = [
      'image/',
      'video/',
      'audio/',
      'application/pdf',
      'application/zip',
      'application/x-rar-compressed',
    ];

    return binaryTypes.some((type) => contentType.startsWith(type));
  }

  /**
   * Log import activity
   */
  async logImport(
    scormImport: ScormImport,
    level: ScormLogLevel,
    message: string,
    data?: any,
  ): Promise<void> {
    const log = this.scormImportLogRepository.create({
      importId: scormImport.importId,
      logLevel: level,
      logMessage: message,
      logData: data,
    });

    await this.scormImportLogRepository.save(log);
  }
}
