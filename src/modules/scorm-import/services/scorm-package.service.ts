import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import AdmZip, { IZipEntry } from 'adm-zip';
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
import { SpacesService } from '../../courses/services/spaces.service';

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
    private spacesService: SpacesService,
  ) {}

  /**
   * Validate SCORM package file IN-MEMORY (no DB records or logs)
   * Used for validation-only workflow
   */
  async validateScormPackageInMemory(
    file: Express.Multer.File,
  ): Promise<ScormValidationResultDto> {
    this.logger.log('Starting in-memory SCORM package validation (no DB)');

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

      this.logger.log('SCORM manifest found, parsing...');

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

      this.logger.log('In-memory SCORM package validation completed', {
        scormVersion,
        isValid: errors.length === 0,
      });

      return {
        isValid: errors.length === 0,
        scormVersion: scormVersion || '',
        errors,
        preview,
      };
    } catch (error) {
      const errorMessage = `SCORM package validation failed: ${error.message}`;
      this.logger.error(errorMessage, error.stack);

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
   * Validate SCORM package file (WITH DB records and logs)
   * Used for backwards compatibility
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

      // Check version attribute first
      const version = manifestElement.version || manifestElement['@_version'];

      if (version === '1.2' || version === '1.2.0') {
        return ScormVersion.SCORM_1_2;
      } else if (
        version === '2004' ||
        version === '2004.1' ||
        version === '2004.2' ||
        version === '2004.3' ||
        version === '2004 3rd Edition' ||
        version === '2004 4th Edition' ||
        version?.includes('2004')
      ) {
        return ScormVersion.SCORM_2004;
      }

      // Check for SCORM 2004 namespace
      const namespaces = manifestElement['@_xmlns'] || {};
      if (namespaces['adlcp'] && namespaces['adlcp'].includes('2004')) {
        return ScormVersion.SCORM_2004;
      }

      // Check metadata schema version as fallback
      const metadata =
        manifestElement.metadata || manifestElement['imsmanifest:metadata'];
      if (metadata) {
        const schemaVersion =
          metadata.schemaversion || metadata['@_schemaversion'];
        if (schemaVersion) {
          if (schemaVersion.includes('1.2')) {
            return ScormVersion.SCORM_1_2;
          } else if (schemaVersion.includes('2004')) {
            return ScormVersion.SCORM_2004;
          }
        }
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

      // First try to get title from metadata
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

      // If no title found in metadata, try organization title as fallback
      if (title === 'Untitled Course' && organizations) {
        const organization =
          organizations.organization ||
          organizations['imsmanifest:organization'];
        if (organization && organization.title) {
          title = organization.title;
        }
      }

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
    instructorId?: string,
  ): Promise<{ courseId: string | null; bucketUrl: string }> {
    await this.logImport(
      scormImport,
      ScormLogLevel.INFO,
      'Starting SCORM package processing',
    );

    try {
      // Update import status to processing (15% progress)
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        15,
      );
      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'Extracting SCORM package...',
      );

      // Extract ZIP contents
      const zip = new AdmZip(file.buffer);
      const zipEntries = zip.getEntries();

      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        `Extracted ${zipEntries.length} files from SCORM package`,
      );

      // Update progress to 30% after extraction
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        30,
      );
      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        'Creating course structure...',
      );

      // Generate container name for course (Azure-compliant)
      const bucketName = `scorm-course-${scormImport.importId.replace(/-/g, '').toLowerCase().substring(0, 50)}`;
      const bucketUrl = this.spacesService.generateContainerUrl(bucketName);

      // Create course record first to get courseId
      const courseId = await this.createCourseFromScorm(
        scormImport,
        bucketUrl,
        instructorId,
      );

      if (!courseId) {
        throw new Error('Failed to create course from SCORM package');
      }

      // Update progress to 50% after course creation
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        50,
      );

      // Wait a moment for course bucket to be fully created
      await new Promise((resolve) => setTimeout(resolve, 1000));

      // Upload SCORM files to course bucket
      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        `Uploading SCORM files to course bucket: ${bucketName}`,
      );

      // This will update progress from 50% to 90% as files are uploaded
      await this.uploadScormFilesToCourse(courseId, zipEntries, scormImport);

      // Update progress to 95% - finalizing
      await this.updateImportStatus(
        scormImport,
        ScormImportStatus.PROCESSING,
        95,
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
    instructorId?: string,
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
        // Use the title already extracted during validation instead of re-extracting
        title:
          scormImport.importPreview?.title ||
          this.extractTitle(scormImport.importPreview?.scormMetadata) ||
          'Untitled SCORM Course',
        // Use the description already extracted during validation
        description:
          scormImport.importPreview?.description ||
          this.extractDescription(scormImport.importPreview?.scormMetadata) ||
          '',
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
        // Add instructorId if provided (when user is an instructor)
        ...(instructorId && { instructorId }),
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
   * Note: Title and description should be taken from importPreview, not re-extracted here
   */
  private extractCourseStructure(scormMetadata: any): any {
    if (!scormMetadata) {
      return {
        course_id: uuidv4(),
        title: null, // Don't set default title here - use importPreview.title instead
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
        title: null, // Don't set default title here - use importPreview.title instead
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

        const lessons = this.extractLessons(
          item,
          moduleId,
          moduleIndex,
          manifestElement,
        );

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
    manifestElement?: any,
  ): any[] {
    const lessons: any[] = [];

    try {
      const subItems = moduleItem.item || moduleItem['imsmanifest:item'];
      if (!subItems) {
        // If no sub-items, treat the module itself as a lesson
        const lessonId =
          moduleItem.identifierref || `lesson-${moduleIndex + 1}`;
        const files = this.extractFilesFromResource(
          moduleItem,
          lessonId,
          manifestElement,
        );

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
        const files = this.extractFilesFromResource(
          subItem,
          lessonId,
          manifestElement,
        );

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
  private extractFilesFromResource(
    item: any,
    lessonId: string,
    manifestElement?: any,
  ): any[] {
    const files: any[] = [];

    try {
      // Get the resource reference
      const resourceRef = item.identifierref;
      if (!resourceRef) return files;

      // Parse the resources section to get actual file information
      const resourceInfo = this.parseResourceFromManifest(
        resourceRef,
        manifestElement,
      );

      if (resourceInfo) {
        // Extract files from the resource
        const resourceFiles = this.extractFilesFromResourceInfo(
          resourceInfo,
          lessonId,
          item.title || '',
        );
        files.push(...resourceFiles);
      } else {
        // Fallback to basic file structure if resource not found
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
              max_time_allowed: 'PT30M',
            },
            meta: {
              scorm_type: 'assessment',
              passing_score: 80,
              max_attempts: 3,
            },
          });
        } else {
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
      }
    } catch (error) {
      this.logger.warn(`Failed to extract files: ${error.message}`);
    }

    return files;
  }

  /**
   * Parse resource information from SCORM manifest
   */
  private parseResourceFromManifest(
    resourceRef: string,
    manifestElement: any,
  ): any | null {
    try {
      if (!manifestElement) return null;

      const resources =
        manifestElement.resources || manifestElement['imsmanifest:resources'];
      if (!resources) return null;

      const resourceList =
        resources.resource || resources['imsmanifest:resource'];
      if (!resourceList) return null;

      // Handle both single resource and array of resources
      const resourcesArray = Array.isArray(resourceList)
        ? resourceList
        : [resourceList];

      // Find the resource with matching identifier
      const resource = resourcesArray.find(
        (r) =>
          r.identifier === resourceRef || r['@_identifier'] === resourceRef,
      );

      return resource || null;
    } catch (error) {
      this.logger.warn(
        `Failed to parse resource from manifest: ${error.message}`,
      );
      return null;
    }
  }

  /**
   * Extract files from resource information
   */
  private extractFilesFromResourceInfo(
    resourceInfo: any,
    lessonId: string,
    title: string,
  ): any[] {
    const files: any[] = [];

    try {
      // Get the href (launch file) from the resource
      const href = resourceInfo.href || resourceInfo['@_href'];
      const basePath = href ? this.extractBasePath(href) : '';

      // Get file dependencies
      const dependencies = this.extractDependencies(resourceInfo);

      // Determine resource type
      const resourceType = this.determineResourceType(resourceInfo, title);

      // Extract SCORM type for metadata
      const extractedScormType = this.extractScormType(resourceInfo);

      // Create main launch file
      if (href) {
        // CRITICAL FIX: If scorm_type is 'sco', always set type to 'scorm'
        // This ensures SCORM content is properly identified regardless of title
        const finalType = extractedScormType === 'sco' ? 'scorm' : resourceType;

        const launchFile = {
          order: 1,
          title: title || this.extractFileName(href),
          type: finalType, // Use finalType instead of resourceType
          path: href,
          scorm: {
            completion_threshold: this.extractCompletionThreshold(resourceInfo),
            sco_id: resourceInfo.identifier || resourceInfo['@_identifier'],
            mastery_score: this.extractMasteryScore(resourceInfo),
            max_time_allowed: this.extractMaxTimeAllowed(resourceInfo),
            launch_file: href,
          },
          meta: {
            scorm_type: extractedScormType,
            content_type: this.extractContentType(href),
            dependencies: dependencies,
            base_path: basePath,
          },
        };

        files.push(launchFile);
      }

      // Add dependency files
      // IMPORTANT: Skip the launch file itself to avoid duplicates
      // The launch file (href) is already added as the main file above
      dependencies.forEach((dep, index) => {
        // Skip if this dependency is the launch file itself
        if (dep === href) {
          this.logger.log(
            `Skipping dependency ${dep} as it's the launch file itself`,
          );
          return; // Skip this iteration
        }

        // Skip supporting files (CSS, JS, fonts, images) from appearing as content items
        // These files should be uploaded but not shown in the course manifest
        const extension = dep.split('.').pop()?.toLowerCase() || '';
        const supportingFileExtensions = [
          'css',
          'js',
          'json',
          'woff',
          'woff2',
          'ttf',
          'otf',
          'eot',
          'svg',
          'png',
          'jpg',
          'jpeg',
          'gif',
          'ico',
          'xml',
        ];

        if (supportingFileExtensions.includes(extension)) {
          this.logger.log(
            `Skipping supporting file ${dep} from course manifest`,
          );
          return; // Skip this iteration
        }

        // Only add HTML files that are NOT the launch file as separate content items
        // (In case there are multiple HTML files like sections or pages)
        if (extension === 'html' || extension === 'htm') {
          files.push({
            order: index + 2,
            title: this.extractFileName(dep),
            type: 'content',
            path: dep,
            scorm: {
              dependency: true,
              dependency_of: href,
            },
            meta: {
              scorm_type: 'asset',
              content_type: this.extractContentType(dep),
              file_size: 0,
            },
          });
        }
      });
    } catch (error) {
      this.logger.warn(
        `Failed to extract files from resource info: ${error.message}`,
      );
    }

    return files;
  }

  /**
   * Extract dependencies from resource
   */
  private extractDependencies(resourceInfo: any): string[] {
    const dependencies: string[] = [];

    try {
      const fileList = resourceInfo.file || resourceInfo['imsmanifest:file'];
      if (!fileList) return dependencies;

      const filesArray = Array.isArray(fileList) ? fileList : [fileList];

      filesArray.forEach((file) => {
        const href = file.href || file['@_href'];
        if (href) {
          dependencies.push(href);
        }
      });
    } catch (error) {
      this.logger.warn(`Failed to extract dependencies: ${error.message}`);
    }

    return dependencies;
  }

  /**
   * Determine resource type based on resource info and title
   */
  private determineResourceType(resourceInfo: any, title: string): string {
    // PRIORITY 1: Check for SCORM-specific attributes (case-insensitive, all variations)
    const scormType =
      resourceInfo['adlcp:scormtype'] ||
      resourceInfo['@_adlcp:scormtype'] ||
      resourceInfo['adlcp:scormType'] ||
      resourceInfo['@_adlcp:scormType'] ||
      resourceInfo.scormtype ||
      resourceInfo.scormType;

    // If SCORM type is explicitly defined, ALWAYS use it (highest priority)
    if (scormType) {
      const scormTypeLower = String(scormType).toLowerCase();
      // Return 'scorm' for SCOs regardless of title/identifier
      return scormTypeLower === 'sco' ? 'scorm' : 'content';
    }

    // PRIORITY 2: If no explicit SCORM type but has resource identifier, check if it's from SCORM
    // For SCORM imports, if there's no scormType attribute but the resource has an href (launch file),
    // it's likely a SCORM content item
    const href = resourceInfo.href || resourceInfo['@_href'];
    const type = resourceInfo.type || resourceInfo['@_type'];

    // If type is 'webcontent' and has an href, it's likely SCORM content
    if (type === 'webcontent' && href) {
      return 'scorm';
    }

    // PRIORITY 3: Check title and identifier for quiz patterns (lowest priority)
    const identifier =
      resourceInfo.identifier || resourceInfo['@_identifier'] || '';
    if (this.isQuizItem(title, identifier)) {
      return 'quiz';
    }

    // Default to content
    return 'content';
  }

  /**
   * Determine file type based on file extension
   */
  private determineFileType(filePath: string): string {
    const extension = filePath.split('.').pop()?.toLowerCase() || '';

    if (['mp4', 'avi', 'mov', 'wmv', 'flv', 'webm'].includes(extension)) {
      return 'video';
    }

    if (['mp3', 'wav', 'ogg', 'aac'].includes(extension)) {
      return 'audio';
    }

    if (['jpg', 'jpeg', 'png', 'gif', 'svg', 'bmp'].includes(extension)) {
      return 'image';
    }

    if (['pdf', 'doc', 'docx', 'txt', 'rtf'].includes(extension)) {
      return 'document';
    }

    if (['zip', 'rar', '7z', 'tar', 'gz'].includes(extension)) {
      return 'project';
    }

    if (['html', 'htm'].includes(extension)) {
      return 'content';
    }

    return 'other';
  }

  /**
   * Extract completion threshold from resource
   */
  private extractCompletionThreshold(resourceInfo: any): number {
    const threshold =
      resourceInfo['adlcp:completionthreshold'] ||
      resourceInfo['@_adlcp:completionthreshold'];
    return threshold ? parseFloat(threshold) : 1.0;
  }

  /**
   * Extract mastery score from resource
   */
  private extractMasteryScore(resourceInfo: any): number {
    const score =
      resourceInfo['adlcp:masteryscore'] ||
      resourceInfo['@_adlcp:masteryscore'];
    return score ? parseFloat(score) : 80;
  }

  /**
   * Extract max time allowed from resource
   */
  private extractMaxTimeAllowed(resourceInfo: any): string {
    return (
      resourceInfo['adlcp:maxtimeallowed'] ||
      resourceInfo['@_adlcp:maxtimeallowed'] ||
      'PT30M'
    );
  }

  /**
   * Extract SCORM type from resource
   */
  private extractScormType(resourceInfo: any): string {
    return (
      resourceInfo['adlcp:scormtype'] ||
      resourceInfo['@_adlcp:scormtype'] ||
      'sco'
    );
  }

  /**
   * Extract content type from file path
   */
  private extractContentType(filePath: string): string {
    const extension = filePath.split('.').pop()?.toLowerCase() || '';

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
   * Extract base path from file path
   */
  private extractBasePath(filePath: string): string {
    const parts = filePath.split('/');
    parts.pop(); // Remove filename
    return parts.join('/');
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
    zipEntries: IZipEntry[],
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
      let processableFiles = 0;

      // Count processable files (exclude directories and manifest)
      for (const entry of zipEntries) {
        if (
          !entry.isDirectory &&
          !entry.entryName.toLowerCase().includes('imsmanifest.xml')
        ) {
          processableFiles++;
        }
      }

      const totalFiles = zipEntries.length;
      this.logger.log(
        `Starting upload of ${processableFiles} files (${totalFiles} total entries)`,
      );

      // Set total files count in database for frontend progress tracking
      this.logger.log(
        `Setting totalFiles=${processableFiles} in DB for importId=${scormImport.importId}`,
      );

      const initResult = await this.scormImportRepository.update(
        { importId: scormImport.importId },
        {
          totalFiles: processableFiles,
          currentFileNumber: 0,
        },
      );

      this.logger.log(
        `Initial DB Update result: affected=${initResult.affected}`,
      );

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
          let content = isBinary
            ? fileContent.toString('base64')
            : fileContent.toString('utf8');

          // SCORM PATH FIX: Inject <base> tag into HTML files to fix relative path resolution
          if (
            !isBinary &&
            (fileExtension === 'html' || fileExtension === 'htm')
          ) {
            content = this.injectBaseTagIntoHtml(content, fileName);
            this.logger.log(`Injected base tag into HTML file: ${fileName}`);
          }

          // Create upload DTO
          const uploadFileDto: UploadFileDto = {
            path: filePath,
            content: content,
            contentType: contentType,
            fileType: fileType,
            fileTitle: this.extractFileName(fileName),
            makePublic: true, // Make SCORM files publicly accessible
          };

          // Upload file directly to Spaces (bypass manifest validation for SCORM files)
          this.logger.log(
            `Uploading file ${uploadedCount + 1}/${processableFiles}: ${fileName} to course: ${courseId}`,
          );
          const uploadResult = await this.uploadScormFileDirectly(
            courseId,
            filePath,
            content,
            contentType,
            scormImport,
          );
          this.logger.log(`File uploaded successfully: ${uploadResult.url}`);

          uploadedCount++;

          // Calculate progress: 50% base + (40% * upload progress)
          // This gives us 50-90% range for file uploads
          const uploadProgress = (uploadedCount / processableFiles) * 40;
          const currentProgress = Math.round(50 + uploadProgress);

          // Update progress and current file info in real-time for every file
          this.logger.debug(
            `Updating DB: importId=${scormImport.importId}, progress=${currentProgress}, file=${uploadedCount}/${processableFiles}, name=${fileName}`,
          );

          const updateResult = await this.scormImportRepository.update(
            { importId: scormImport.importId },
            {
              importStatus: ScormImportStatus.PROCESSING,
              progressPercentage: currentProgress,
              currentFileNumber: uploadedCount,
              currentFileName: fileName,
            },
          );

          this.logger.debug(
            `DB Update result: affected=${updateResult.affected}, raw=${JSON.stringify(updateResult.raw)}`,
          );

          await this.logImport(
            scormImport,
            ScormLogLevel.INFO,
            `Uploaded file ${uploadedCount}/${processableFiles}: ${fileName}`,
            {
              fileName,
              filePath,
              contentType,
              fileType,
              size: fileContent.length,
              url: uploadResult.url,
              progress: currentProgress,
              uploadedCount,
              totalFiles: processableFiles,
            },
          );
        } catch (fileError) {
          const errorMessage = `Failed to upload file ${entry.entryName}: ${fileError.message}`;
          this.logger.error(errorMessage);

          await this.logImport(
            scormImport,
            ScormLogLevel.ERROR,
            `Failed to upload file: ${entry.entryName}`,
            {
              error: fileError.message,
              stack: fileError.stack,
              fileName: entry.entryName,
            },
          );

          // Stop processing immediately on first failure
          throw new Error(
            `SCORM file upload failed. Failed to upload file: ${entry.entryName}. Error: ${fileError.message}. Upload stopped after ${uploadedCount} successful uploads.`,
          );
        }
      }

      // If we reach here, all files uploaded successfully
      await this.logImport(
        scormImport,
        ScormLogLevel.INFO,
        `File upload completed successfully: ${uploadedCount}/${totalFiles} files uploaded`,
        {
          uploadedCount,
          totalFiles,
          success: true,
        },
      );
    } catch (error) {
      this.logger.error(`Failed to upload SCORM files: ${error.message}`);
      await this.logImport(
        scormImport,
        ScormLogLevel.ERROR,
        `SCORM file upload failed: ${error.message}`,
        {
          error: error.stack,
          uploadFailed: true,
          errorType: 'file_upload_failure',
        },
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
      // Font files
      woff: 'font/woff',
      woff2: 'font/woff2',
      ttf: 'font/ttf',
      otf: 'font/otf',
      eot: 'application/vnd.ms-fontobject',
      // Archive files
      zip: 'application/zip',
      rar: 'application/x-rar-compressed',
      '7z': 'application/x-7z-compressed',
      tar: 'application/x-tar',
      gz: 'application/gzip',
      // SWF files (common in SCORM)
      swf: 'application/x-shockwave-flash',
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
   * Upload SCORM file directly to Spaces (bypass manifest validation)
   */
  private async uploadScormFileDirectly(
    courseId: string,
    filePath: string,
    content: string,
    contentType: string,
    scormImport: ScormImport,
  ): Promise<{ url: string; size: number }> {
    try {
      // Get course to extract bucket info
      const course = await this.coursesService.findOne(courseId);

      if (!course.bucketUrl) {
        throw new Error('Course bucket not configured');
      }

      const bucketName = this.extractBucketNameFromUrl(course.bucketUrl);
      if (!bucketName) {
        throw new Error('Invalid course bucket URL format');
      }

      // Upload directly to Spaces
      const result = await this.spacesService.uploadFile(
        bucketName,
        filePath,
        content,
        contentType,
        true, // Make SCORM files public
      );

      return result;
    } catch (error) {
      this.logger.error(
        `Failed to upload SCORM file directly: ${error.message}`,
      );
      throw error;
    }
  }

  /**
   * Extract bucket name from URL
   */
  private extractBucketNameFromUrl(bucketUrl: string): string | null {
    try {
      const url = new URL(bucketUrl);
      return url.hostname.split('.')[0]; // Extract bucket name from hostname
    } catch (error) {
      this.logger.error(
        `Failed to extract bucket name from URL: ${bucketUrl}`,
        error,
      );
      return null;
    }
  }

  /**
   * Create file path for SCORM files
   * Preserves the original directory structure from the SCORM package
   */
  private createScormFilePath(
    fileName: string,
    scormImport: ScormImport,
  ): string {
    // CRITICAL: Preserve the exact directory structure from the SCORM package
    // The fileName parameter already contains the full path from entry.entryName
    // Example: "lessons/lesson1/index.html" stays as "lessons/lesson1/index.html"
    // This ensures relative paths in SCORM content (like <script src="../common/api.js">) work correctly

    // Normalize path separators (handle both forward and back slashes)
    const normalizedPath = fileName.replace(/\\/g, '/');

    // Remove any leading slashes to prevent double slashes in final URL
    const cleanPath = normalizedPath.replace(/^\/+/, '');

    // Return the path as-is to preserve structure
    // Files will be uploaded directly to the course bucket maintaining their hierarchy
    return cleanPath;
  }

  /**
   * Find file path in course structure
   */
  private findFilePathInStructure(
    fileName: string,
    courseStructure: any,
  ): string | null {
    if (!courseStructure.modules) return null;

    for (const module of courseStructure.modules) {
      if (module.lessons) {
        for (const lesson of module.lessons) {
          if (lesson.files) {
            for (const file of lesson.files) {
              if (file.path && file.path.includes(fileName)) {
                return file.path;
              }
              if (file.meta?.dependencies) {
                for (const dep of file.meta.dependencies) {
                  if (dep.includes(fileName)) {
                    return dep;
                  }
                }
              }
            }
          }
        }
      }
    }

    return null;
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
      'font/',
      'application/pdf',
      'application/zip',
      'application/x-rar-compressed',
      'application/x-7z-compressed',
      'application/x-tar',
      'application/gzip',
      'application/octet-stream',
      'application/vnd.ms-fontobject',
      'application/x-shockwave-flash',
    ];

    return binaryTypes.some((type) => contentType.startsWith(type));
  }

  /**
   * Inject <base> tag into HTML content to fix relative path resolution
   * This is critical for SCORM packages that use relative paths
   */
  private injectBaseTagIntoHtml(htmlContent: string, fileName: string): string {
    try {
      // Check if base tag already exists
      if (/<base\s+href/i.test(htmlContent)) {
        this.logger.log(
          `Base tag already exists in ${fileName}, skipping injection`,
        );
        return htmlContent;
      }

      // Try to find <head> tag (case insensitive)
      const headMatch = htmlContent.match(/<head[^>]*>/i);

      if (headMatch) {
        const headTag = headMatch[0];
        const headIndex = htmlContent.indexOf(headTag);

        // Insert base tag right after <head>
        // Using "./" makes all relative paths resolve relative to the current HTML file's location
        const baseTag = '\n  <base href="./" />';

        const modifiedHtml =
          htmlContent.substring(0, headIndex + headTag.length) +
          baseTag +
          htmlContent.substring(headIndex + headTag.length);

        this.logger.log(`Successfully injected base tag into ${fileName}`);
        return modifiedHtml;
      } else {
        // No <head> tag found, try to inject after <html> or at the beginning
        const htmlMatch = htmlContent.match(/<html[^>]*>/i);

        if (htmlMatch) {
          const htmlTag = htmlMatch[0];
          const htmlIndex = htmlContent.indexOf(htmlTag);

          const baseTag = '\n<head>\n  <base href="./" />\n</head>';

          const modifiedHtml =
            htmlContent.substring(0, htmlIndex + htmlTag.length) +
            baseTag +
            htmlContent.substring(htmlIndex + htmlTag.length);

          this.logger.log(`Created <head> with base tag in ${fileName}`);
          return modifiedHtml;
        } else {
          // Last resort: prepend to the entire content
          this.logger.warn(
            `Could not find <html> or <head> tag in ${fileName}, prepending base tag`,
          );
          return `<!DOCTYPE html>\n<html>\n<head>\n  <base href="./" />\n</head>\n<body>\n${htmlContent}\n</body>\n</html>`;
        }
      }
    } catch (error) {
      this.logger.error(`Failed to inject base tag into ${fileName}:`, error);
      // Return original content if injection fails
      return htmlContent;
    }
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
