import {
  IsString,
  IsOptional,
  IsUUID,
  IsArray,
  IsObject,
  IsEnum,
} from 'class-validator';

export enum ModificationType {
  ADD_SECTION = 'add_section',
  REMOVE_SECTION = 'remove_section',
  MODIFY_SECTION = 'modify_section',
  CHANGE_DIFFICULTY = 'change_difficulty',
  UPDATE_OBJECTIVES = 'update_objectives',
}

export enum DifficultyLevel {
  BEGINNER = 'beginner',
  INTERMEDIATE = 'intermediate',
  ADVANCED = 'advanced',
}

export interface CourseOutline {
  section: string;
  topics: string[];
  description: string;
}

export interface GeneratedContent {
  outline: CourseOutline[];
  learningObjectives: string[];
  prerequisites: string[];
  estimatedDuration: string;
  difficultyLevel: DifficultyLevel;
}

export interface ContentChange {
  type: string;
  description: string;
  section?: string;
}

// Request DTOs
export class GenerateCourseContentDto {
  @IsUUID()
  courseId: string;

  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsString()
  userPrompt: string;

  @IsOptional()
  @IsString()
  context?: string;
}

export class ModifyCourseContentDto {
  @IsUUID()
  courseId: string;

  @IsString()
  conversationId: string;

  @IsString()
  userPrompt: string;

  @IsObject()
  currentContent: GeneratedContent;

  @IsEnum(ModificationType)
  modificationType: ModificationType;
}

export class SaveCourseContentDto {
  @IsObject()
  content: GeneratedContent;

  @IsString()
  conversationId: string;
}

// Response DTOs
export class GenerateCourseContentResponseDto {
  success: boolean;
  data: {
    generatedContent: GeneratedContent;
    conversationId: string;
    message: string;
  };
}

export class ModifyCourseContentResponseDto {
  success: boolean;
  data: {
    modifiedContent: GeneratedContent;
    changes: ContentChange[];
    message: string;
  };
}

export class ConversationResponseDto {
  success: boolean;
  data: {
    conversationId: string;
    courseId: string;
    messages: ConversationMessageDto[];
    currentContent: GeneratedContent;
  };
}

export class ConversationMessageDto {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  contentSnapshot?: any;
}

export class SaveCourseContentResponseDto {
  success: boolean;
  data: {
    courseId: string;
    message: string;
    savedAt: string;
  };
}

export class UserCourseConversationsResponseDto {
  success: boolean;
  data: {
    courseId: string;
    conversations: Array<{
      conversationId: string;
      isActive: boolean;
      createdAt: string;
      updatedAt: string;
      messageCount: number;
      lastMessage?: {
        role: string;
        content: string;
        timestamp: string;
      };
      messages: Array<{
        role: string;
        content: string;
        timestamp: string;
        contentSnapshot?: any;
      }>;
    }>;
    totalConversations: number;
  };
}
