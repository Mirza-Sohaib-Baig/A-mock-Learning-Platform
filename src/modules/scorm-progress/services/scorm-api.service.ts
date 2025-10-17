import {
  Injectable,
  Logger,
  BadRequestException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ScormSession,
  ScormCompletionStatus,
  ScormSuccessStatus,
  ScormSessionStatus,
} from '../entities/scorm-session.entity';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';
import {
  ScormApiRequestDto,
  ScormApiResponseDto,
  ScormErrorCode,
  ScormErrorMessages,
  ScormCmiDataDto,
} from '../dto/scorm-api.dto';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ScormApiService {
  private readonly logger = new Logger(ScormApiService.name);
  private readonly activeSessions = new Map<string, ScormSession>();

  constructor(
    @InjectRepository(ScormSession)
    private readonly scormSessionRepository: Repository<ScormSession>,
    @InjectRepository(Course)
    private readonly courseRepository: Repository<Course>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Process SCORM API request
   */
  async processScormApiRequest(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    this.logger.log(
      `Processing SCORM API request: ${request.method} for user ${userId}`,
    );

    try {
      switch (request.method) {
        // SCORM 1.2 methods
        case 'LMSInitialize':
          return await this.lmsInitialize(userId, request);
        case 'LMSFinish':
          return await this.lmsFinish(userId, request);
        case 'LMSGetValue':
          return await this.lmsGetValue(userId, request);
        case 'LMSSetValue':
          return await this.lmsSetValue(userId, request);
        case 'LMSCommit':
          return await this.lmsCommit(userId, request);
        case 'LMSGetLastError':
          return await this.lmsGetLastError(userId, request);
        case 'LMSGetErrorString':
          return await this.lmsGetErrorString(userId, request);
        case 'LMSGetDiagnostic':
          return await this.lmsGetDiagnostic(userId, request);

        // SCORM 2004 methods (mapped to same handlers)
        case 'Initialize':
          return await this.lmsInitialize(userId, request);
        case 'Terminate':
          return await this.lmsFinish(userId, request);
        case 'GetValue':
          return await this.lmsGetValue(userId, request);
        case 'SetValue':
          return await this.lmsSetValue(userId, request);
        case 'Commit':
          return await this.lmsCommit(userId, request);
        case 'GetLastError':
          return await this.lmsGetLastError(userId, request);
        case 'GetErrorString':
          return await this.lmsGetErrorString(userId, request);
        case 'GetDiagnostic':
          return await this.lmsGetDiagnostic(userId, request);

        default:
          return this.createErrorResponse(
            ScormErrorCode.NOT_IMPLEMENTED,
            `Method ${request.method} not implemented`,
          );
      }
    } catch (error) {
      this.logger.error(
        `SCORM API error for method ${request.method}: ${error.message}`,
        error.stack,
      );
      return this.createErrorResponse(
        ScormErrorCode.GENERAL_EXCEPTION,
        error.message,
      );
    }
  }

  /**
   * LMSInitialize - Initialize a SCORM session
   */
  private async lmsInitialize(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    if (!request.courseId || !request.scoId) {
      return this.createErrorResponse(
        ScormErrorCode.INVALID_ARGUMENT_ERROR,
        'Course ID and SCO ID are required for initialization',
      );
    }

    // Check if user exists
    const user = await this.userRepository.findOne({
      where: { userId },
    });

    if (!user) {
      return this.createErrorResponse(
        ScormErrorCode.GENERAL_EXCEPTION,
        'User not found',
      );
    }

    // Check if course exists
    const course = await this.courseRepository.findOne({
      where: { courseId: request.courseId },
    });

    if (!course) {
      return this.createErrorResponse(
        ScormErrorCode.GENERAL_EXCEPTION,
        'Course not found',
      );
    }

    // Check for existing active session
    let session = await this.scormSessionRepository.findOne({
      where: {
        userId,
        courseId: request.courseId,
        scoId: request.scoId,
        sessionStatus: ScormSessionStatus.ACTIVE,
      },
    });

    if (session) {
      // Update existing session
      session.lastAccessed = new Date();
      session.entry = 'resume';
      session = await this.scormSessionRepository.save(session);
    } else {
      // Create new session
      const sessionId = uuidv4();
      session = this.scormSessionRepository.create({
        sessionId,
        courseId: request.courseId,
        userId,
        scoId: request.scoId,
        lessonSlug: request.lessonSlug,
        moduleSlug: request.moduleSlug,
        sessionStatus: ScormSessionStatus.ACTIVE,
        completionStatus: ScormCompletionStatus.NOT_ATTEMPTED,
        successStatus: ScormSuccessStatus.UNKNOWN,
        progressMeasure: 0,
        lessonMode: 'normal',
        credit: 'credit',
        entry: 'ab-initio',
        lastAccessed: new Date(),
        metadata: {
          userAgent: request.metadata?.userAgent,
          ipAddress: request.metadata?.ipAddress,
          initializedAt: new Date().toISOString(),
        },
      });

      session = await this.scormSessionRepository.save(session);
    }

    // Store session in memory for quick access
    this.activeSessions.set(session.sessionId, session);

    this.logger.log(
      `SCORM session initialized: ${session.sessionId} for user ${userId}`,
    );

    return {
      result: 'true',
      sessionInfo: {
        sessionId: session.sessionId,
        courseId: session.courseId,
        scoId: session.scoId,
        lessonSlug: session.lessonSlug,
        moduleSlug: session.moduleSlug,
      },
    };
  }

  /**
   * LMSFinish - Terminate a SCORM session
   */
  private async lmsFinish(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    const session = await this.getActiveSession(userId, request.sessionId);
    if (!session) {
      return this.createErrorResponse(
        ScormErrorCode.NOT_INITIALIZED,
        'No active session found',
      );
    }

    // Update session status
    session.sessionStatus = ScormSessionStatus.TERMINATED;
    session.exit = 'normal';
    session.lastAccessed = new Date();

    await this.scormSessionRepository.save(session);

    // Remove from active sessions
    this.activeSessions.delete(session.sessionId);

    this.logger.log(
      `SCORM session finished: ${session.sessionId} for user ${userId}`,
    );

    return {
      result: 'true',
    };
  }

  /**
   * LMSGetValue - Get a value from the CMI data model
   */
  private async lmsGetValue(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    if (!request.parameter) {
      return this.createErrorResponse(
        ScormErrorCode.INVALID_ARGUMENT_ERROR,
        'Parameter is required for GetValue',
      );
    }

    const session = await this.getActiveSession(userId, request.sessionId);
    if (!session) {
      return this.createErrorResponse(
        ScormErrorCode.NOT_INITIALIZED,
        'No active session found',
      );
    }

    const value = this.getCmiValue(session, request.parameter);

    return {
      result: 'true',
      value: value || '',
    };
  }

  /**
   * LMSSetValue - Set a value in the CMI data model
   */
  private async lmsSetValue(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    if (!request.parameter || request.value === undefined) {
      return this.createErrorResponse(
        ScormErrorCode.INVALID_ARGUMENT_ERROR,
        'Parameter and value are required for SetValue',
      );
    }

    const session = await this.getActiveSession(userId, request.sessionId);
    if (!session) {
      return this.createErrorResponse(
        ScormErrorCode.NOT_INITIALIZED,
        'No active session found',
      );
    }

    // Validate and set the value
    const validationResult = this.validateCmiValue(
      request.parameter,
      request.value,
    );
    if (!validationResult.valid) {
      return this.createErrorResponse(
        validationResult.errorCode || ScormErrorCode.GENERAL_EXCEPTION,
        validationResult.errorMessage || 'Validation failed',
      );
    }

    // Update session with new value
    await this.setCmiValue(session, request.parameter, request.value);

    return {
      result: 'true',
    };
  }

  /**
   * LMSCommit - Commit current session data
   */
  private async lmsCommit(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    const session = await this.getActiveSession(userId, request.sessionId);
    if (!session) {
      return this.createErrorResponse(
        ScormErrorCode.NOT_INITIALIZED,
        'No active session found',
      );
    }

    // Update last accessed time
    session.lastAccessed = new Date();
    await this.scormSessionRepository.save(session);

    this.logger.log(
      `SCORM session committed: ${session.sessionId} for user ${userId}`,
    );

    return {
      result: 'true',
    };
  }

  /**
   * LMSGetLastError - Get the last error code
   */
  private async lmsGetLastError(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    // For now, return no error
    return {
      result: '0',
    };
  }

  /**
   * LMSGetErrorString - Get error string for error code
   */
  private async lmsGetErrorString(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    const errorCode = request.parameter || '0';
    const errorString = ScormErrorMessages[errorCode as ScormErrorCode] || '';

    return {
      result: errorString,
    };
  }

  /**
   * LMSGetDiagnostic - Get diagnostic information
   */
  private async lmsGetDiagnostic(
    userId: string,
    request: ScormApiRequestDto,
  ): Promise<ScormApiResponseDto> {
    const errorCode = request.parameter || '0';
    const diagnostic = ScormErrorMessages[errorCode as ScormErrorCode] || '';

    return {
      result: diagnostic,
    };
  }

  /**
   * Helper methods
   */

  private async getActiveSession(
    userId: string,
    sessionId?: string,
  ): Promise<ScormSession | null> {
    if (sessionId) {
      // Try memory first
      const memorySession = this.activeSessions.get(sessionId);
      if (memorySession && memorySession.userId === userId) {
        return memorySession;
      }

      // Fallback to database
      const session = await this.scormSessionRepository.findOne({
        where: {
          sessionId,
          userId,
          sessionStatus: ScormSessionStatus.ACTIVE,
        },
      });

      if (session) {
        this.activeSessions.set(session.sessionId, session);
        return session;
      }
    }

    return null;
  }

  private getCmiValue(session: ScormSession, parameter: string): string | null {
    const parts = parameter.split('.');
    if (parts.length < 2) return null;

    const category = parts[1]; // Skip 'cmi' prefix

    switch (category) {
      case 'core':
        return this.getCoreValue(session, parts[2]);
      case 'student_data':
        return this.getStudentDataValue(session, parts[2]);
      case 'student_preference':
        return this.getStudentPreferenceValue(session, parts[2]);
      case 'interactions':
        return this.getInteractionsValue(session, parts);
      case 'objectives':
        return this.getObjectivesValue(session, parts);
      default:
        return null;
    }
  }

  private getCoreValue(session: ScormSession, field: string): string | null {
    switch (field) {
      case 'student_id':
        return session.userId;
      case 'student_name':
        return session.metadata?.studentName || '';
      case 'lesson_location':
        return session.lessonLocation || '';
      case 'credit':
        return session.credit || 'credit';
      case 'lesson_status':
        return this.mapCompletionStatus(session.completionStatus);
      case 'entry':
        return session.entry || 'ab-initio';
      case 'score_raw':
        return session.scoreRaw?.toString() || '';
      case 'score_max':
        return session.scoreMax?.toString() || '';
      case 'score_min':
        return session.scoreMin?.toString() || '';
      case 'total_time':
        return this.formatScormTime(session.totalTime || 0);
      case 'lesson_mode':
        return session.lessonMode || 'normal';
      case 'exit':
        return session.exit || '';
      case 'session_time':
        return this.formatScormTime(session.sessionTime || 0);
      case 'suspend_data':
        return session.suspendData || '';
      case 'launch_data':
        return session.metadata?.launchData || '';
      case 'comments':
        return session.commentsFromLearner?.toString() || '';
      case 'comments_from_lms':
        return session.commentsFromLms?.toString() || '';
      default:
        return null;
    }
  }

  private getStudentDataValue(
    session: ScormSession,
    field: string,
  ): string | null {
    switch (field) {
      case 'mastery_score':
        return session.metadata?.masteryScore?.toString() || '';
      case 'max_time_allowed':
        return session.metadata?.maxTimeAllowed || '';
      case 'time_limit_action':
        return session.metadata?.timeLimitAction || '';
      default:
        return null;
    }
  }

  private getStudentPreferenceValue(
    session: ScormSession,
    field: string,
  ): string | null {
    const preferences = session.metadata?.studentPreferences || {};
    switch (field) {
      case 'audio':
        return preferences.audio?.toString() || '';
      case 'language':
        return preferences.language || '';
      case 'delivery_speed':
        return preferences.deliverySpeed?.toString() || '';
      case 'audio_captioning':
        return preferences.audioCaptioning || '';
      default:
        return null;
    }
  }

  private getInteractionsValue(
    session: ScormSession,
    parts: string[],
  ): string | null {
    if (parts.length === 2) {
      // Return count
      const interactions = session.interactions || [];
      return interactions.length.toString();
    }

    if (parts.length >= 3) {
      const index = parseInt(parts[2]);
      const field = parts[3];
      const interactions = session.interactions || [];

      if (interactions[index]) {
        return interactions[index][field] || '';
      }
    }

    return null;
  }

  private getObjectivesValue(
    session: ScormSession,
    parts: string[],
  ): string | null {
    if (parts.length === 2) {
      // Return count
      const objectives = session.objectives || [];
      return objectives.length.toString();
    }

    if (parts.length >= 3) {
      const index = parseInt(parts[2]);
      const field = parts[3];
      const objectives = session.objectives || [];

      if (objectives[index]) {
        return objectives[index][field] || '';
      }
    }

    return null;
  }

  private async setCmiValue(
    session: ScormSession,
    parameter: string,
    value: string,
  ): Promise<void> {
    const parts = parameter.split('.');
    if (parts.length < 2) return;

    const category = parts[1]; // Skip 'cmi' prefix

    switch (category) {
      case 'core':
        await this.setCoreValue(session, parts[2], value);
        break;
      case 'student_data':
        await this.setStudentDataValue(session, parts[2], value);
        break;
      case 'student_preference':
        await this.setStudentPreferenceValue(session, parts[2], value);
        break;
      case 'interactions':
        await this.setInteractionsValue(session, parts, value);
        break;
      case 'objectives':
        await this.setObjectivesValue(session, parts, value);
        break;
    }

    // Save session
    await this.scormSessionRepository.save(session);
  }

  private async setCoreValue(
    session: ScormSession,
    field: string,
    value: string,
  ): Promise<void> {
    switch (field) {
      case 'lesson_location':
        session.lessonLocation = value;
        break;
      case 'lesson_status':
        session.completionStatus = this.mapToCompletionStatus(value);
        break;
      case 'score_raw':
        session.scoreRaw = parseFloat(value) || 0;
        break;
      case 'score_max':
        session.scoreMax = parseFloat(value) || 0;
        break;
      case 'score_min':
        session.scoreMin = parseFloat(value) || 0;
        break;
      case 'session_time':
        session.sessionTime = this.parseScormTime(value);
        break;
      case 'suspend_data':
        session.suspendData = value;
        break;
      case 'comments':
        session.commentsFromLearner = value;
        break;
      case 'comments_from_lms':
        session.commentsFromLms = value;
        break;
    }
  }

  private async setStudentDataValue(
    session: ScormSession,
    field: string,
    value: string,
  ): Promise<void> {
    if (!session.metadata) {
      session.metadata = {};
    }

    switch (field) {
      case 'mastery_score':
        session.metadata.masteryScore = parseFloat(value) || 0;
        break;
      case 'max_time_allowed':
        session.metadata.maxTimeAllowed = value;
        break;
      case 'time_limit_action':
        session.metadata.timeLimitAction = value;
        break;
    }
  }

  private async setStudentPreferenceValue(
    session: ScormSession,
    field: string,
    value: string,
  ): Promise<void> {
    if (!session.metadata) {
      session.metadata = {};
    }

    if (!session.metadata.studentPreferences) {
      session.metadata.studentPreferences = {};
    }

    switch (field) {
      case 'audio':
        session.metadata.studentPreferences.audio = parseFloat(value) || 0;
        break;
      case 'language':
        session.metadata.studentPreferences.language = value;
        break;
      case 'delivery_speed':
        session.metadata.studentPreferences.deliverySpeed =
          parseFloat(value) || 0;
        break;
      case 'audio_captioning':
        session.metadata.studentPreferences.audioCaptioning = value;
        break;
    }
  }

  private async setInteractionsValue(
    session: ScormSession,
    parts: string[],
    value: string,
  ): Promise<void> {
    if (parts.length >= 3) {
      const index = parseInt(parts[2]);
      const field = parts[3];

      if (!session.interactions) {
        session.interactions = [];
      }

      if (!session.interactions[index]) {
        session.interactions[index] = {};
      }

      session.interactions[index][field] = value;
    }
  }

  private async setObjectivesValue(
    session: ScormSession,
    parts: string[],
    value: string,
  ): Promise<void> {
    if (parts.length >= 3) {
      const index = parseInt(parts[2]);
      const field = parts[3];

      if (!session.objectives) {
        session.objectives = [];
      }

      if (!session.objectives[index]) {
        session.objectives[index] = {};
      }

      session.objectives[index][field] = value;
    }
  }

  private validateCmiValue(
    parameter: string,
    value: string,
  ): {
    valid: boolean;
    errorCode?: ScormErrorCode;
    errorMessage?: string;
  } {
    // Basic validation rules
    if (
      parameter.includes('score_raw') ||
      parameter.includes('score_max') ||
      parameter.includes('score_min')
    ) {
      const numValue = parseFloat(value);
      if (isNaN(numValue)) {
        return {
          valid: false,
          errorCode: ScormErrorCode.INCORRECT_DATA_TYPE,
          errorMessage: 'Score values must be numeric',
        };
      }
    }

    if (parameter.includes('lesson_status')) {
      const validStatuses = [
        'passed',
        'completed',
        'failed',
        'incomplete',
        'browsed',
        'not attempted',
      ];
      if (!validStatuses.includes(value)) {
        return {
          valid: false,
          errorCode: ScormErrorCode.INVALID_ARGUMENT_ERROR,
          errorMessage: 'Invalid lesson status',
        };
      }
    }

    return { valid: true };
  }

  private mapCompletionStatus(status: ScormCompletionStatus): string {
    switch (status) {
      case ScormCompletionStatus.COMPLETED:
        return 'completed';
      case ScormCompletionStatus.INCOMPLETE:
        return 'incomplete';
      case ScormCompletionStatus.NOT_ATTEMPTED:
        return 'not attempted';
      case ScormCompletionStatus.BROWSED:
        return 'browsed';
      default:
        return 'not attempted';
    }
  }

  private mapToCompletionStatus(status: string): ScormCompletionStatus {
    switch (status) {
      case 'completed':
        return ScormCompletionStatus.COMPLETED;
      case 'incomplete':
        return ScormCompletionStatus.INCOMPLETE;
      case 'not attempted':
        return ScormCompletionStatus.NOT_ATTEMPTED;
      case 'browsed':
        return ScormCompletionStatus.BROWSED;
      default:
        return ScormCompletionStatus.NOT_ATTEMPTED;
    }
  }

  private formatScormTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    return `PT${hours}H${minutes}M${secs}S`;
  }

  private parseScormTime(timeString: string): number {
    // Parse SCORM time format (PT1H30M45S)
    const match = timeString.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
    if (!match) return 0;

    const hours = parseInt(match[1] || '0');
    const minutes = parseInt(match[2] || '0');
    const seconds = parseInt(match[3] || '0');

    return hours * 3600 + minutes * 60 + seconds;
  }

  private createErrorResponse(
    errorCode: ScormErrorCode,
    errorMessage: string,
  ): ScormApiResponseDto {
    return {
      result: 'false',
      errorCode,
      errorString: ScormErrorMessages[errorCode],
      diagnostic: errorMessage,
    };
  }
}
