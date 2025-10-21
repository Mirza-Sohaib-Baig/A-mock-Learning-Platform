import {
    Column,
    CreateDateColumn,
    Entity,
    Index,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    Unique,
    UpdateDateColumn,
} from 'typeorm';
import { Course } from '../../courses/entities/course.entity';
import { User } from '../../users/entities/user.entity';

export enum UnifiedCompletionStatus {
  NOT_STARTED = 'not_started',
  IN_PROGRESS = 'in_progress',
  COMPLETED = 'completed',
  FAILED = 'failed',
}

export enum UnifiedSuccessStatus {
  PASSED = 'passed',
  FAILED = 'failed',
  UNKNOWN = 'unknown',
}

export enum ProgressCalculationMethod {
  EQUAL_WEIGHTING = 'equal_weighting',
  TIME_BASED = 'time_based',
  CONTENT_TYPE_WEIGHTED = 'content_type_weighted',
  CUSTOM = 'custom',
}

export interface LessonProgressData {
  [lessonSlug: string]: {
    completionStatus: UnifiedCompletionStatus;
    progressPercentage: number;
    timeSpent: number;
    firstAccessed?: Date;
    lastAccessed?: Date;
    completedAt?: Date;
    score?: number;
    passingScore?: number;
    passed?: boolean;
    attemptsCount?: number;
    bookmark?: string;
    contentProgress?: {
      [contentPath: string]: {
        type:
          | 'video'
          | 'quiz'
          | 'lecture'
          | 'document'
          | 'assignment'
          | 'interactive'
          | 'other';
        completed: boolean;
        progressPercentage: number;
        timeSpent: number;
        lastAccessed: Date;
        metadata?: any;
      };
    };
    scormData?: {
      completionStatus?: string;
      successStatus?: string;
      progressMeasure?: number;
      suspendData?: string;
      lessonLocation?: string;
      sessionTime?: number;
      totalTime?: number;
    };
    metadata?: any;
  };
}

export interface ContentTypeProgress {
  video?: {
    completed: number;
    total: number;
    timeSpent: number;
    averageWatchTime?: number;
    completionRate?: number;
  };
  quiz?: {
    completed: number;
    total: number;
    averageScore: number;
    attemptsCount?: number;
    passRate?: number;
  };
  lecture?: {
    completed: number;
    total: number;
    timeSpent: number;
  };
  document?: {
    completed: number;
    total: number;
    timeSpent: number;
  };
  assignment?: {
    completed: number;
    total: number;
    averageScore: number;
  };
  interactive?: {
    completed: number;
    total: number;
    timeSpent: number;
  };
}

export interface ScormSessionData {
  [sessionId: string]: {
    sessionId: string;
    scoId: string;
    lessonSlug?: string;
    moduleSlug?: string;
    sessionStatus: 'active' | 'terminated';
    completionStatus: string;
    successStatus: string;
    progressMeasure?: number;
    scoreScaled?: number;
    scoreRaw?: number;
    sessionTime?: number;
    totalTime?: number;
    lessonLocation?: string;
    suspendData?: string;
    interactions?: any;
    objectives?: any;
    metadata?: any;
    createdAt: Date;
    lastAccessed: Date;
  };
}

@Entity('course_progress_unified')
@Index(['userId'])
@Index(['courseId'])
@Index(['overallCompletionStatus'])
@Index(['userId', 'courseId'])
@Unique(['userId', 'courseId'])
export class UnifiedCourseProgress {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'uuid', name: 'user_id' })
  userId: string;

  @Column({ type: 'uuid', name: 'course_id' })
  courseId: string;

  // Course-level progress
  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    default: 0,
    name: 'overall_progress_percentage',
    comment: 'Overall course completion percentage (0-100)',
  })
  overallProgressPercentage: number;

  @Column({
    type: 'enum',
    enum: UnifiedCompletionStatus,
    default: UnifiedCompletionStatus.NOT_STARTED,
    name: 'overall_completion_status',
  })
  overallCompletionStatus: UnifiedCompletionStatus;

  @Column({
    type: 'enum',
    enum: UnifiedSuccessStatus,
    default: UnifiedSuccessStatus.UNKNOWN,
    name: 'overall_success_status',
  })
  overallSuccessStatus: UnifiedSuccessStatus;

  @Column({
    type: 'int',
    default: 0,
    name: 'total_lessons',
  })
  totalLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'completed_lessons',
  })
  completedLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'in_progress_lessons',
  })
  inProgressLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'not_started_lessons',
  })
  notStartedLessons: number;

  @Column({
    type: 'int',
    default: 0,
    name: 'total_time_spent',
    comment: 'Total time spent in seconds',
  })
  totalTimeSpent: number;

  @Column({
    type: 'int',
    nullable: true,
    name: 'estimated_total_time',
    comment: 'Estimated total course time in seconds',
  })
  estimatedTotalTime: number;

  // Scores and assessment
  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'overall_score',
    comment: 'Overall course score',
  })
  overallScore: number;

  @Column({
    type: 'decimal',
    precision: 5,
    scale: 2,
    nullable: true,
    name: 'passing_score',
    comment: 'Minimum score required to pass',
  })
  passingScore: number;

  @Column({
    type: 'boolean',
    nullable: true,
    name: 'passed',
  })
  passed: boolean;

  // SCORM compliance
  @Column({
    type: 'decimal',
    precision: 5,
    scale: 4,
    nullable: true,
    name: 'scorm_progress_measure',
    comment: 'SCORM progress measure (0-1)',
  })
  scormProgressMeasure: number;

  @Column({
    type: 'enum',
    enum: ProgressCalculationMethod,
    default: ProgressCalculationMethod.EQUAL_WEIGHTING,
    name: 'calculation_method',
  })
  calculationMethod: ProgressCalculationMethod;

  // Lesson-level progress (JSONB for flexibility)
  @Column({
    type: 'jsonb',
    default: {},
    name: 'lesson_progress',
    comment: 'Detailed lesson progress data',
  })
  lessonProgress: LessonProgressData;

  // Content-level progress (JSONB for flexibility)
  @Column({
    type: 'jsonb',
    default: {},
    name: 'content_progress',
    comment: 'Progress breakdown by content type',
  })
  contentProgress: ContentTypeProgress;

  // SCORM session data (JSONB for flexibility)
  @Column({
    type: 'jsonb',
    default: {},
    name: 'scorm_sessions',
    comment: 'SCORM session tracking data',
  })
  scormSessions: ScormSessionData;

  // Current state
  @Column({
    type: 'text',
    nullable: true,
    name: 'current_lesson_slug',
    comment: 'Current lesson being accessed',
  })
  currentLessonSlug: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'current_module_slug',
    comment: 'Current module being accessed',
  })
  currentModuleSlug: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'suspend_data',
    comment: 'SCORM suspend data for resume functionality',
  })
  suspendData: string;

  @Column({
    type: 'text',
    nullable: true,
    name: 'bookmark',
    comment: 'Current bookmark position',
  })
  bookmark: string;

  // Timestamps
  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'first_accessed',
  })
  firstAccessed: Date | null;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'last_accessed',
  })
  lastAccessed: Date | null;

  @Column({
    type: 'timestamp',
    nullable: true,
    name: 'completed_at',
  })
  completedAt: Date | null;

  // Metadata
  @Column({
    type: 'jsonb',
    default: {},
    name: 'metadata',
  })
  metadata: any;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  // Relations
  @ManyToOne(() => Course, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'course_id' })
  course: Course;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  // Helper methods
  getLessonProgress(lessonSlug: string, moduleSlug?: string) {
    // Use moduleSlug + lessonSlug as key if moduleSlug is provided
    const key = moduleSlug ? `${moduleSlug}:${lessonSlug}` : lessonSlug;
    return this.lessonProgress[key] || null;
  }

  updateLessonProgress(
    lessonSlug: string,
    progressData: Partial<LessonProgressData[string]>,
    moduleSlug?: string,
  ) {
    // Use moduleSlug + lessonSlug as key if moduleSlug is provided
    const key = moduleSlug ? `${moduleSlug}:${lessonSlug}` : lessonSlug;
    
    if (!this.lessonProgress[key]) {
      this.lessonProgress[key] = {
        completionStatus: UnifiedCompletionStatus.NOT_STARTED,
        progressPercentage: 0,
        timeSpent: 0,
        contentProgress: {},
        scormData: {},
        metadata: {},
      };
    }
    this.lessonProgress[key] = {
      ...this.lessonProgress[key],
      ...progressData,
    };
  }

  getContentProgress(contentType: keyof ContentTypeProgress) {
    return this.contentProgress[contentType] || null;
  }

  updateContentProgress(
    contentType: keyof ContentTypeProgress,
    progressData: Partial<ContentTypeProgress[keyof ContentTypeProgress]>,
  ) {
    if (!this.contentProgress[contentType]) {
      this.contentProgress[contentType] = {
        completed: 0,
        total: 0,
        timeSpent: 0,
      } as any;
    }
    this.contentProgress[contentType] = {
      ...this.contentProgress[contentType],
      ...progressData,
    } as any;
  }

  getActiveSessions() {
    return Object.values(this.scormSessions).filter(
      (session) => session.sessionStatus === 'active',
    );
  }

  addScormSession(sessionData: ScormSessionData[string]) {
    this.scormSessions[sessionData.sessionId] = sessionData;
  }

  updateScormSession(
    sessionId: string,
    updates: Partial<ScormSessionData[string]>,
  ) {
    if (this.scormSessions[sessionId]) {
      this.scormSessions[sessionId] = {
        ...this.scormSessions[sessionId],
        ...updates,
      };
    }
  }

  removeScormSession(sessionId: string) {
    delete this.scormSessions[sessionId];
  }

  calculateOverallProgress() {
    const lessons = Object.values(this.lessonProgress);
    if (lessons.length === 0) return 0;

    // Calculate progress based on completed lessons vs total lessons in course
    const completedLessons = lessons.filter(
      (l) => l.completionStatus === UnifiedCompletionStatus.COMPLETED,
    ).length;

    // Use totalLessons from course manifest, not just started lessons
    const totalLessons = this.totalLessons || lessons.length;
    
    const progress = Math.round((completedLessons / totalLessons) * 100);
    // Ensure we never return NaN
    return isNaN(progress) ? 0 : progress;
  }

  updateOverallProgress() {
    this.overallProgressPercentage = this.calculateOverallProgress();

    const lessons = Object.values(this.lessonProgress);
    
    // Don't update totalLessons here - it should come from course manifest
    // this.totalLessons = lessons.length; // REMOVED - this was the bug!
    
    this.completedLessons = lessons.filter(
      (l) => l.completionStatus === UnifiedCompletionStatus.COMPLETED,
    ).length;
    this.inProgressLessons = lessons.filter(
      (l) => l.completionStatus === UnifiedCompletionStatus.IN_PROGRESS,
    ).length;
    
    // Calculate not started lessons as total - completed - in progress
    // Ensure notStartedLessons never goes negative (database constraint)
    this.notStartedLessons = Math.max(0, this.totalLessons - this.completedLessons - this.inProgressLessons);

    this.totalTimeSpent = lessons.reduce(
      (sum, lesson) => sum + (lesson.timeSpent || 0),
      0,
    );

    // Update completion status
    if (this.completedLessons === this.totalLessons && this.totalLessons > 0) {
      this.overallCompletionStatus = UnifiedCompletionStatus.COMPLETED;
      this.overallSuccessStatus = UnifiedSuccessStatus.PASSED;
      // Set course completedAt only when ALL lessons are completed
      if (!this.completedAt) {
        this.completedAt = new Date();
      }
    } else if (this.inProgressLessons > 0 || this.completedLessons > 0) {
      this.overallCompletionStatus = UnifiedCompletionStatus.IN_PROGRESS;
    } else {
      this.overallCompletionStatus = UnifiedCompletionStatus.NOT_STARTED;
    }

    // Ensure scormProgressMeasure is never NaN
    const progressPercentage = this.overallProgressPercentage || 0;
    this.scormProgressMeasure = Math.max(
      0,
      Math.min(1, progressPercentage / 100),
    );
  }
}
