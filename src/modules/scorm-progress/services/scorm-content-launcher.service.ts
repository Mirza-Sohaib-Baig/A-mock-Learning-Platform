import {
  Injectable,
  NotFoundException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import {
  ScormSession,
  ScormSessionStatus,
  ScormCompletionStatus,
  ScormSuccessStatus,
} from '../entities/scorm-session.entity';
import { User } from '../../users/entities/user.entity';

export interface ScormLaunchRequest {
  courseId: string;
  scoId: string;
  userId: string;
  lessonSlug?: string;
  moduleSlug?: string;
}

export interface ScormLaunchResponse {
  launchUrl: string;
  sessionId: string;
  apiUrl: string;
  courseTitle: string;
  scoTitle: string;
  parameters: {
    userId: string;
    courseId: string;
    scoId: string;
    sessionId: string;
    apiUrl: string;
  };
}

@Injectable()
export class ScormContentLauncherService {
  private readonly logger = new Logger(ScormContentLauncherService.name);

  constructor(
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(ScormSession)
    private readonly scormSessionRepository: Repository<ScormSession>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Launch SCORM content for a user
   */
  async launchScormContent(
    launchRequest: ScormLaunchRequest,
  ): Promise<ScormLaunchResponse> {
    this.logger.log(
      `Launching SCORM content for user ${launchRequest.userId}, course ${launchRequest.courseId}, SCO ${launchRequest.scoId}`,
    );

    // Validate course exists
    const course = await this.courseRepository.findOne({
      where: { courseId: launchRequest.courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Validate user exists
    const user = await this.userRepository.findOne({
      where: { userId: launchRequest.userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if course has SCORM content
    if (!course.bucketUrl) {
      throw new BadRequestException('Course does not have SCORM content');
    }

    // Extract SCO information from course manifest
    const scoInfo = this.extractScoInfo(course.manifest, launchRequest.scoId);
    if (!scoInfo) {
      throw new NotFoundException('SCO not found in course manifest');
    }

    // Create or get existing SCORM session
    const session = await this.getOrCreateScormSession(launchRequest);

    // Generate launch URL
    const launchUrl = this.generateLaunchUrl(course.bucketUrl, scoInfo);

    // Generate API URL
    const apiUrl = this.generateApiUrl();

    this.logger.log(
      `SCORM content launched successfully: ${launchUrl} for session ${session.sessionId}`,
    );

    return {
      launchUrl,
      sessionId: session.sessionId,
      apiUrl,
      courseTitle: course.title || 'Untitled Course',
      scoTitle: scoInfo.title || launchRequest.scoId,
      parameters: {
        userId: launchRequest.userId,
        courseId: launchRequest.courseId,
        scoId: launchRequest.scoId,
        sessionId: session.sessionId,
        apiUrl,
      },
    };
  }

  /**
   * Get SCORM content information
   */
  async getScormContentInfo(courseId: string): Promise<any> {
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    if (!course.manifest) {
      throw new BadRequestException('Course does not have SCORM manifest');
    }

    return {
      courseId: course.courseId,
      title: course.title,
      description: course.description,
      bucketUrl: course.bucketUrl,
      manifest: course.manifest,
      scos: this.extractAllScos(course.manifest),
      totalScos: this.countScos(course.manifest),
    };
  }

  /**
   * Validate SCORM content accessibility
   */
  async validateScormContentAccess(
    courseId: string,
    userId: string,
  ): Promise<boolean> {
    try {
      const course = await this.courseRepository.findOne({
        where: { courseId },
      });

      if (!course) {
        return false;
      }

      const user = await this.userRepository.findOne({
        where: { userId },
      });

      if (!user) {
        return false;
      }

      // Check if course has bucket URL (required for SCORM content)
      if (!course.bucketUrl) {
        return false;
      }

      return true;
    } catch (error) {
      this.logger.error(
        `Error validating SCORM content access: ${error.message}`,
      );
      return false;
    }
  }

  /**
   * Private helper methods
   */

  private async getOrCreateScormSession(
    launchRequest: ScormLaunchRequest,
  ): Promise<ScormSession> {
    // Check for existing active session
    let session = await this.scormSessionRepository.findOne({
      where: {
        userId: launchRequest.userId,
        courseId: launchRequest.courseId,
        scoId: launchRequest.scoId,
        sessionStatus: ScormSessionStatus.ACTIVE,
      },
    });

    if (session) {
      // Update existing session
      session.lastAccessed = new Date();
      session.entry = 'resume';
      return await this.scormSessionRepository.save(session);
    }

    // Create new session
    const sessionId = this.generateSessionId();
    session = this.scormSessionRepository.create({
      sessionId,
      courseId: launchRequest.courseId,
      userId: launchRequest.userId,
      scoId: launchRequest.scoId,
      lessonSlug: launchRequest.lessonSlug,
      moduleSlug: launchRequest.moduleSlug,
      sessionStatus: ScormSessionStatus.ACTIVE,
      completionStatus: ScormCompletionStatus.NOT_ATTEMPTED,
      successStatus: ScormSuccessStatus.UNKNOWN,
      progressMeasure: 0,
      lessonMode: 'normal',
      credit: 'credit',
      entry: 'ab-initio',
      lastAccessed: new Date(),
      metadata: {
        launchedAt: new Date().toISOString(),
        userAgent: 'SCORM Launcher',
      },
    });

    return await this.scormSessionRepository.save(session);
  }

  private extractScoInfo(manifest: any, scoId: string): any {
    if (!manifest?.modules) {
      return null;
    }

    for (const module of manifest.modules) {
      if (module.lessons) {
        for (const lesson of module.lessons) {
          if (lesson.files) {
            for (const file of lesson.files) {
              if (file.scorm?.sco_id === scoId) {
                return {
                  title: file.title,
                  path: file.path,
                  type: file.type,
                  scorm: file.scorm,
                  moduleSlug: module.slug,
                  lessonSlug: lesson.slug,
                };
              }
            }
          }
        }
      }
    }

    return null;
  }

  private extractAllScos(manifest: any): any[] {
    const scos: any[] = [];

    if (!manifest?.modules) {
      return scos;
    }

    for (const module of manifest.modules) {
      if (module.lessons) {
        for (const lesson of module.lessons) {
          if (lesson.files) {
            for (const file of lesson.files) {
              if (file.scorm?.sco_id) {
                scos.push({
                  scoId: file.scorm.sco_id,
                  title: file.title,
                  path: file.path,
                  type: file.type,
                  moduleSlug: module.slug,
                  lessonSlug: lesson.slug,
                  scorm: file.scorm,
                });
              }
            }
          }
        }
      }
    }

    return scos;
  }

  private countScos(manifest: any): number {
    return this.extractAllScos(manifest).length;
  }

  private generateLaunchUrl(bucketUrl: string, scoInfo: any): string {
    // Construct the launch URL based on the SCO path
    const baseUrl = bucketUrl.replace(/\/$/, ''); // Remove trailing slash

    // Use the actual launch file from the manifest if available
    if (scoInfo.scorm?.launch_file) {
      return `${baseUrl}/${scoInfo.scorm.launch_file}`;
    }

    // Use the path from the manifest if available
    if (scoInfo.path) {
      return `${baseUrl}/${scoInfo.path}`;
    }

    // Fallback to default structure
    const scoPath = `lessons/${scoInfo.lessonSlug}/content`;
    const launchFile = this.determineLaunchFile(scoPath);

    return `${baseUrl}/${scoPath}/${launchFile}`;
  }

  private determineLaunchFile(scoPath: string): string {
    // Common SCORM launch file names
    const commonLaunchFiles = [
      'index.html',
      'launch.html',
      'start.html',
      'main.html',
      'content.html',
    ];

    // For now, default to index.html
    // In a real implementation, you would check the manifest for the actual launch file
    return 'index.html';
  }

  private generateApiUrl(): string {
    // Generate the SCORM API URL
    // In production, this should be the actual domain
    const baseUrl = process.env.API_BASE_URL || 'http://localhost:3000';
    return `${baseUrl}/api/scorm-api`;
  }

  private generateSessionId(): string {
    // Generate a unique session ID
    return `scorm_session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
